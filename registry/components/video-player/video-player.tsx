"use client";

import React, { useCallback, useEffect, useId, useImperativeHandle, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Captions, Check, Loader2, Maximize, Minimize, Pause, PictureInPicture2, Play, RotateCcw, Volume1, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/*  Small pure helpers, kept apart so they can be tested on their own. */
/* ------------------------------------------------------------------ */
// ---- video logic start ----

export interface VideoChapter {
  /** Where the chapter starts, in seconds. */
  time: number;
  title: string;
}

export const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** 83.4 becomes "1:23", 3725 becomes "1:02:05". */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) seconds = 0;
  const s = Math.floor(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

/** The chapter playing at `time`: the last one that has started. */
export function chapterAt(chapters: VideoChapter[] | undefined, time: number): VideoChapter | undefined {
  let found: VideoChapter | undefined;
  for (const c of chapters ?? []) if (c.time <= time && (!found || c.time >= found.time)) found = c;
  return found;
}

/** How far through a track a pointer is, 0 to 1. */
export const fractionOf = (clientX: number, left: number, width: number) => (width <= 0 ? 0 : clamp((clientX - left) / width, 0, 1));

/** Cue text from a caption file can carry tags like <b> and a few entities; this keeps just the words. */
export function cueText(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

/** The next speed up (dir 1) or down (dir -1) in a list sorted from slowest to fastest. Stays at the ends. */
export const nextRate = (rates: number[], current: number, dir: 1 | -1): number => {
  const i = rates.findIndex((r) => Math.abs(r - current) < 0.001);
  if (i !== -1) return rates[clamp(i + dir, 0, rates.length - 1)];
  const above = rates.filter((r) => r > current);
  const below = rates.filter((r) => r < current);
  return dir === 1 ? (above[0] ?? rates[rates.length - 1]) : (below[below.length - 1] ?? rates[0]);
};

// ---- video logic end ----

export interface VideoCaption {
  /** A WebVTT file. */
  src: string;
  /** What the menu calls it, such as "English". */
  label: string;
  /** Language code such as "en". */
  srcLang: string;
  /** Show this track from the start. */
  default?: boolean;
}

/** What `ref` gives you, to drive the player from your own buttons. */
export interface VideoPlayerHandle {
  play: () => void;
  pause: () => void;
  /** Jump to a time in seconds. */
  seek: (seconds: number) => void;
  /** The underlying <video> element. */
  element: HTMLVideoElement | null;
}

export interface VideoPlayerProps {
  /** Gives you play, pause and seek. */
  ref?: React.Ref<VideoPlayerHandle>;
  /** The video file. */
  src: string;
  /** Its MIME type, such as "video/mp4". Optional. */
  type?: string;
  /** An image shown before play. */
  poster?: string;
  /** Names the player for screen readers. */
  title?: string;
  /** Caption tracks (WebVTT). Cues are drawn by the player, so they sit above the controls and follow the design. */
  captions?: VideoCaption[];
  /** Chapters: marked on the timeline, named in its tooltip. */
  chapters?: VideoChapter[];
  /** Start playing as soon as it can. Browsers only allow this when the video is muted, so it is muted for you. */
  autoPlay?: boolean;
  loop?: boolean;
  /** Start muted. */
  muted?: boolean;
  /** Speeds offered in the speed menu. */
  playbackRates?: number[];
  /** CSS aspect ratio of the frame. Default "16 / 9". */
  aspectRatio?: string;
  /** Set to "anonymous" when the video or its captions come from another origin that allows it. */
  crossOrigin?: "anonymous" | "use-credentials";
  onPlay?: () => void;
  onPause?: () => void;
  onEnded?: () => void;
  /** Called a few times a second while playing. */
  onTimeUpdate?: (seconds: number) => void;
  className?: string;
}

type MenuName = "speed" | "captions" | null;

const NO_CAPTIONS: VideoCaption[] = [];

const btn =
  "flex size-9 shrink-0 items-center justify-center rounded-lg text-white/90 outline-none transition-colors hover:bg-white/15 hover:text-white focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:pointer-events-none disabled:opacity-40";

/* A slider that works with the pointer and the keyboard. Used for the timeline and the volume. */
function Slider({
  value,
  max,
  label,
  valueText,
  keyStep,
  buffered,
  marks,
  onChange,
  onStart,
  onEnd,
  onHover,
  className,
  trackClass,
  tooltip,
}: {
  value: number;
  max: number;
  label: string;
  valueText?: string;
  keyStep: number;
  buffered?: number;
  marks?: number[];
  onChange: (v: number) => void;
  onStart?: () => void;
  onEnd?: () => void;
  onHover?: (fraction: number | null) => void;
  className?: string;
  trackClass?: string;
  tooltip?: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState(false);
  const at = (e: React.PointerEvent) => {
    const r = ref.current?.getBoundingClientRect();
    return r ? fractionOf(e.clientX, r.left, r.width) * max : 0;
  };
  const pct = max > 0 ? clamp(value / max, 0, 1) * 100 : 0;
  return (
    <div
      ref={ref}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value * 100) / 100}
      aria-valuetext={valueText}
      data-dragging={drag || undefined}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        setDrag(true);
        onStart?.();
        onChange(at(e));
      }}
      onPointerMove={(e) => {
        const r = ref.current?.getBoundingClientRect();
        if (drag) onChange(at(e));
        if (r) onHover?.(fractionOf(e.clientX, r.left, r.width));
      }}
      onPointerUp={(e) => {
        if (!drag) return;
        setDrag(false);
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
        onEnd?.();
      }}
      onPointerCancel={() => {
        setDrag(false);
        onEnd?.();
      }}
      onPointerLeave={() => !drag && onHover?.(null)}
      onKeyDown={(e) => {
        const big = keyStep * 5;
        const d: Record<string, number> = {
          ArrowLeft: -keyStep,
          ArrowDown: -keyStep,
          ArrowRight: keyStep,
          ArrowUp: keyStep,
          PageDown: -big,
          PageUp: big,
        };
        if (e.key in d) onChange(clamp(value + d[e.key], 0, max));
        else if (e.key === "Home") onChange(0);
        else if (e.key === "End") onChange(max);
        else return;
        e.preventDefault();
        e.stopPropagation(); // the player's own arrow-key shortcuts must not also fire
      }}
      className={cn("group/slider relative flex h-5 cursor-pointer touch-none items-center outline-none", className)}
    >
      <div
        className={cn(
          "relative h-1 w-full rounded-full bg-white/25 transition-[height] group-hover/slider:h-1.5 group-focus-visible/slider:h-1.5 group-data-[dragging]/slider:h-1.5",
          trackClass,
        )}
      >
        {buffered !== undefined && (
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-white/30"
            style={{ width: `${max > 0 ? clamp(buffered / max, 0, 1) * 100 : 0}%` }}
          />
        )}
        <div className="absolute inset-y-0 left-0 rounded-full bg-white" style={{ width: `${pct}%` }} />
        {marks?.map((m) => (
          <span
            key={m}
            aria-hidden
            className="absolute inset-y-0 w-[2px] -translate-x-1/2 bg-black/60"
            style={{ left: `${max > 0 ? (m / max) * 100 : 0}%` }}
          />
        ))}
        <span
          aria-hidden
          className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 scale-0 rounded-full bg-white shadow transition-transform group-hover/slider:scale-100 group-focus-visible/slider:scale-100 group-data-[dragging]/slider:scale-100"
          style={{ left: `${pct}%` }}
        />
      </div>
      {tooltip}
    </div>
  );
}

function Menu({
  label,
  items,
  onPick,
  onClose,
}: {
  label: string;
  items: { id: string; label: string; checked: boolean }[];
  onPick: (id: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const els = ref.current?.querySelectorAll<HTMLElement>("[role=menuitemradio]");
    (Array.from(els ?? []).find((e) => e.getAttribute("aria-checked") === "true") ?? els?.[0])?.focus();
  }, []);
  useEffect(() => {
    const away = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node) && !(e.target as HTMLElement).closest("[data-menu-trigger]")) onClose();
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [onClose]);
  return (
    <div
      ref={ref}
      role="menu"
      aria-label={label}
      onKeyDown={(e) => {
        const els = Array.from(ref.current?.querySelectorAll<HTMLElement>("[role=menuitemradio]") ?? []);
        const i = els.indexOf(document.activeElement as HTMLElement);
        if (e.key === "ArrowDown") els[(i + 1) % els.length]?.focus();
        else if (e.key === "ArrowUp") els[(i - 1 + els.length) % els.length]?.focus();
        else if (e.key === "Home") els[0]?.focus();
        else if (e.key === "End") els[els.length - 1]?.focus();
        else if (e.key === "Tab")
          return onClose(); // let focus move on
        else if (e.key === "Escape") onClose();
        else return;
        e.preventDefault();
        e.stopPropagation();
      }}
      className="absolute bottom-full right-0 z-20 mb-2 min-w-[140px] rounded-xl bg-zinc-900/95 p-1 text-[13px] shadow-xl ring-1 ring-white/10 backdrop-blur"
    >
      {items.map((it) => (
        <button
          key={it.id}
          type="button"
          role="menuitemradio"
          aria-checked={it.checked}
          onClick={() => onPick(it.id)}
          className="flex w-full items-center justify-between gap-4 rounded-lg px-2.5 py-1.5 text-left text-white/90 outline-none transition-colors hover:bg-white/10 focus-visible:bg-white/10"
        >
          {it.label}
          {it.checked && <Check className="size-3.5 text-indigo-300" />}
        </button>
      ))}
    </div>
  );
}

export function VideoPlayer({
  ref,
  src,
  type,
  poster,
  title,
  captions = NO_CAPTIONS,
  chapters,
  autoPlay = false,
  loop = false,
  muted: mutedProp = false,
  playbackRates = [0.5, 0.75, 1, 1.25, 1.5, 2],
  aspectRatio = "16 / 9",
  crossOrigin,
  onPlay,
  onPause,
  onEnded,
  onTimeUpdate,
  className,
}: VideoPlayerProps) {
  const uid = useId();
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(mutedProp || autoPlay);
  const [rate, setRate] = useState(1);
  const [waiting, setWaiting] = useState(false);
  const [failed, setFailed] = useState(false);
  const [full, setFull] = useState(false);
  const [pip, setPip] = useState(false);
  const [canPip, setCanPip] = useState(false);
  const [capIndex, setCapIndex] = useState(() => captions.findIndex((c) => c.default));
  const [cue, setCue] = useState("");
  const [menu, setMenu] = useState<MenuName>(null);
  const [awake, setAwake] = useState(true);
  const [flash, setFlash] = useState<{ n: number; kind: "play" | "pause" | "skip"; by?: number } | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [scrubbing, setScrubbing] = useState(false);
  const sleep = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flashN = useRef(0);

  const ranges = useMemo(() => (chapters ?? []).filter((c) => c.time > 0 && c.time < duration).map((c) => c.time), [chapters, duration]);

  // ---- keep React in step with the video element ----
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    // the video may have loaded before React took over, so read what is already true
    if (v.readyState >= 1) setDuration(v.duration);
    setPlaying(!v.paused);
    setStarted(!v.paused || v.currentTime > 0);
    setVolume(v.volume);
    setMuted(v.muted);
    setCanPip(typeof document !== "undefined" && !!document.pictureInPictureEnabled);
    if (mutedProp || autoPlay) v.muted = true;
  }, [mutedProp, autoPlay]);

  const syncBuffered = useCallback(() => {
    const v = video.current;
    if (!v) return;
    let end = 0;
    for (let i = 0; i < v.buffered.length; i++) if (v.buffered.start(i) <= v.currentTime + 0.25) end = Math.max(end, v.buffered.end(i));
    setBuffered(end);
  }, []);

  // a smooth timeline while playing: the timeupdate event only fires a few times a second
  useEffect(() => {
    if (!playing || scrubbing) return;
    let raf = 0;
    const tick = () => {
      const v = video.current;
      if (v) setTime(v.currentTime);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, scrubbing]);

  // ---- controls that go to sleep while a video plays ----
  const wake = useCallback(() => {
    setAwake(true);
    if (sleep.current) clearTimeout(sleep.current);
    sleep.current = setTimeout(() => setAwake(false), 2600);
  }, []);
  useEffect(() => () => void (sleep.current && clearTimeout(sleep.current)), []);
  const showControls = !playing || awake || menu !== null || scrubbing || failed;

  // ---- actions ----
  const play = useCallback(() => {
    const v = video.current;
    if (!v) return;
    if (v.ended) v.currentTime = 0;
    void v.play().catch(() => {});
  }, []);
  const toggle = useCallback(
    (visible = true) => {
      const v = video.current;
      if (!v) return;
      const willPlay = v.paused || v.ended;
      if (willPlay) play();
      else v.pause();
      if (visible) setFlash({ n: ++flashN.current, kind: willPlay ? "play" : "pause" });
    },
    [play],
  );
  const seek = useCallback((t: number) => {
    const v = video.current;
    if (!v) return;
    const to = clamp(t, 0, Number.isFinite(v.duration) ? v.duration : t);
    v.currentTime = to;
    setTime(to);
  }, []);
  const skip = useCallback(
    (by: number, show = true) => {
      seek((video.current?.currentTime ?? 0) + by);
      if (show) setFlash({ n: ++flashN.current, kind: "skip", by });
    },
    [seek],
  );
  const setVol = useCallback((n: number) => {
    const v = video.current;
    if (!v) return;
    v.volume = clamp(n, 0, 1);
    v.muted = n <= 0;
  }, []);
  const toggleMute = useCallback(() => {
    const v = video.current;
    if (!v) return;
    v.muted = !v.muted;
    if (!v.muted && v.volume === 0) v.volume = 0.5;
  }, []);
  const setSpeed = useCallback((r: number) => {
    if (video.current) video.current.playbackRate = r;
  }, []);
  const fullscreen = useCallback(async () => {
    const el = box.current as (HTMLDivElement & { webkitRequestFullscreen?: () => void }) | null;
    const v = video.current as (HTMLVideoElement & { webkitEnterFullscreen?: () => void }) | null;
    const doc = document as Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
    try {
      if (doc.fullscreenElement || doc.webkitFullscreenElement) await (doc.exitFullscreen?.() ?? doc.webkitExitFullscreen?.());
      else if (el?.requestFullscreen) await el.requestFullscreen();
      else if (el?.webkitRequestFullscreen) el.webkitRequestFullscreen();
      else v?.webkitEnterFullscreen?.(); // iPhone only fullscreens the video itself
    } catch {
      /* refused by the browser; nothing to do */
    }
  }, []);
  const togglePip = useCallback(async () => {
    const v = video.current;
    try {
      if (document.pictureInPictureElement) await document.exitPictureInPicture();
      else await v?.requestPictureInPicture();
    } catch {
      /* not allowed right now */
    }
  }, []);
  useImperativeHandle(
    ref,
    () => ({
      play,
      pause: () => video.current?.pause(),
      seek,
      get element() {
        return video.current;
      },
    }),
    [play, seek],
  );
  const toggleCaptions = useCallback(
    () =>
      setCapIndex((i) =>
        i === -1
          ? Math.max(
              0,
              captions.findIndex((c) => c.default),
            )
          : -1,
      ),
    [captions],
  );

  useEffect(() => {
    const change = () =>
      setFull(
        !!(document.fullscreenElement ?? (document as Document & { webkitFullscreenElement?: Element }).webkitFullscreenElement) &&
          box.current?.contains(document.fullscreenElement ?? null) === true,
      );
    document.addEventListener("fullscreenchange", change);
    document.addEventListener("webkitfullscreenchange", change);
    return () => {
      document.removeEventListener("fullscreenchange", change);
      document.removeEventListener("webkitfullscreenchange", change);
    };
  }, []);

  // picture-in-picture has no React prop, so listen on the element
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const on = () => setPip(true);
    const off = () => setPip(false);
    v.addEventListener("enterpictureinpicture", on);
    v.addEventListener("leavepictureinpicture", off);
    return () => {
      v.removeEventListener("enterpictureinpicture", on);
      v.removeEventListener("leavepictureinpicture", off);
    };
  }, []);

  // ---- captions: the browser loads the cues, the player draws them ----
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const tracks = Array.from(v.textTracks);
    tracks.forEach((t, i) => (t.mode = i === capIndex ? "hidden" : "disabled"));
    const t = capIndex >= 0 ? tracks[capIndex] : undefined;
    const update = () =>
      setCue(
        t
          ? Array.from(t.activeCues ?? [])
              .map((c) => cueText((c as VTTCue).text))
              .join("\n")
          : "",
      );
    update();
    t?.addEventListener("cuechange", update);
    return () => t?.removeEventListener("cuechange", update);
  }, [capIndex, captions]);

  // ---- keyboard ----
  const onKeyDown = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (t.closest("[role=menu]") || e.ctrlKey || e.metaKey || e.altKey) return;
    const onControl = t.tagName === "BUTTON" || t.getAttribute("role") === "slider";
    const k = e.key;
    const act = (fn: () => void) => {
      e.preventDefault();
      wake();
      fn();
    };
    if (k === " " || k === "Enter") {
      if (!onControl && k === " ") act(() => toggle());
      return;
    }
    if (k === "k" || k === "K") act(() => toggle());
    else if (k === "j" || k === "J") act(() => skip(-10));
    else if (k === "l" || k === "L") act(() => skip(10));
    else if (k === "ArrowLeft" && !onControl) act(() => skip(-5));
    else if (k === "ArrowRight" && !onControl) act(() => skip(5));
    else if (k === "ArrowUp" && !onControl) act(() => setVol((video.current?.muted ? 0 : (video.current?.volume ?? 1)) + 0.05));
    else if (k === "ArrowDown" && !onControl) act(() => setVol((video.current?.volume ?? 1) - 0.05));
    else if (k === "m" || k === "M") act(toggleMute);
    else if (k === "f" || k === "F") act(() => void fullscreen());
    else if ((k === "c" || k === "C") && captions.length) act(toggleCaptions);
    else if (k === "Home" && !onControl) act(() => seek(0));
    else if (k === "End" && !onControl) act(() => seek(duration));
    else if (/^[0-9]$/.test(k) && !onControl) act(() => seek((duration * Number(k)) / 10));
    else if (k === ">" || k === "<") act(() => setSpeed(nextRate(playbackRates, video.current?.playbackRate ?? 1, k === ">" ? 1 : -1)));
    else if (k === "Escape" && menu) act(() => setMenu(null));
  };

  const current = chapterAt(chapters, time);
  const tipChapter = hover !== null ? chapterAt(chapters, hover * duration) : undefined;
  const volIcon =
    muted || volume === 0 ? (
      <VolumeX className="size-[18px]" />
    ) : volume < 0.5 ? (
      <Volume1 className="size-[18px]" />
    ) : (
      <Volume2 className="size-[18px]" />
    );
  const dur = Number.isFinite(duration) ? duration : 0;
  const ease = [0.22, 1, 0.36, 1] as const;

  return (
    <div
      ref={box}
      data-video-player
      role="region"
      aria-label={title ?? "Video player"}
      aria-describedby={`${uid}-keys`}
      tabIndex={0}
      onKeyDown={onKeyDown}
      onPointerMove={wake}
      onPointerDown={wake}
      onFocus={wake}
      onPointerLeave={() => playing && setAwake(false)}
      style={{ aspectRatio }}
      className={cn(
        "group relative w-full select-none overflow-hidden rounded-2xl bg-black text-white outline-none focus-visible:ring-2 focus-visible:ring-indigo-400",
        full && "rounded-none",
        className,
      )}
    >
      <video
        ref={video}
        data-video
        src={src}
        poster={poster}
        loop={loop}
        autoPlay={autoPlay}
        muted={mutedProp || autoPlay}
        playsInline
        preload="metadata"
        crossOrigin={crossOrigin}
        aria-label={title}
        className="absolute inset-0 size-full bg-black object-contain"
        onClick={(e) => {
          if (menu) return setMenu(null);
          if ((e.nativeEvent as PointerEvent).pointerType === "touch" && !awake) return wake();
          toggle();
        }}
        onDoubleClick={() => void fullscreen()}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration);
          syncBuffered();
        }}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onTimeUpdate={(e) => {
          if (!scrubbing) setTime(e.currentTarget.currentTime);
          onTimeUpdate?.(e.currentTarget.currentTime);
        }}
        onProgress={syncBuffered}
        onPlay={() => {
          setPlaying(true);
          setStarted(true);
          setFailed(false);
          onPlay?.();
        }}
        onPause={() => {
          setPlaying(false);
          onPause?.();
        }}
        onEnded={() => {
          setPlaying(false);
          onEnded?.();
        }}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => setWaiting(false)}
        onCanPlay={() => setWaiting(false)}
        onSeeked={syncBuffered}
        onVolumeChange={(e) => {
          setVolume(e.currentTarget.volume);
          setMuted(e.currentTarget.muted);
        }}
        onRateChange={(e) => setRate(e.currentTarget.playbackRate)}
        onError={() => setFailed(true)}
      >
        {captions.map((c) => (
          <track key={c.src} kind="captions" src={c.src} label={c.label} srcLang={c.srcLang} />
        ))}
      </video>

      {/* captions drawn by the player, so they rise above the controls instead of hiding under them */}
      {cue && (
        <div
          aria-hidden
          data-cue
          className={cn(
            "pointer-events-none absolute inset-x-0 flex justify-center px-6 transition-[bottom] duration-200 motion-reduce:transition-none",
            showControls ? "bottom-[76px]" : "bottom-6",
          )}
        >
          <p className="max-w-[80%] whitespace-pre-line rounded-lg bg-black/75 px-3 py-1.5 text-center text-[15px] leading-snug text-white">{cue}</p>
        </div>
      )}

      {/* the big play button before the first play */}
      {!started && !failed && (
        <button
          type="button"
          aria-label={`Play${title ? ` ${title}` : ""}`}
          onClick={() => toggle(false)}
          className="absolute left-1/2 top-1/2 z-10 flex size-[72px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/95 text-zinc-900 shadow-2xl outline-none transition-transform hover:scale-105 focus-visible:ring-4 focus-visible:ring-indigo-400/70 active:scale-95"
        >
          <Play className="ml-1 size-8 fill-current" />
        </button>
      )}

      {/* a brief pulse when you toggle with the screen or the keyboard */}
      <AnimatePresence>
        {flash && (
          <motion.div
            key={flash.n}
            aria-hidden
            data-flash={flash.kind}
            initial={reduce ? { opacity: 0.9 } : { opacity: 0.9, scale: 0.7 }}
            animate={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.25 }}
            transition={{ duration: reduce ? 0.4 : 0.55, ease }}
            onAnimationComplete={() => setFlash((f) => (f?.n === flash.n ? null : f))}
            className="pointer-events-none absolute left-1/2 top-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-black/55"
          >
            {flash.kind === "play" ? (
              <Play className="ml-0.5 size-7 fill-current" />
            ) : flash.kind === "pause" ? (
              <Pause className="size-7 fill-current" />
            ) : (
              <span className="text-[13px] font-semibold tabular-nums">
                {(flash.by ?? 0) < 0 ? "−" : "+"}
                {Math.abs(flash.by ?? 0)} s
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {waiting && !failed && playing && (
        <div role="status" aria-label="Loading" className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
          <Loader2 className="size-10 animate-spin text-white/90 motion-reduce:animate-pulse" />
        </div>
      )}

      {failed && (
        <div role="alert" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/80 text-center">
          <p className="text-[14px] text-white/90">This video could not be played.</p>
          <button
            type="button"
            onClick={() => {
              setFailed(false);
              video.current?.load();
            }}
            className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-zinc-900 outline-none focus-visible:ring-4 focus-visible:ring-indigo-400/70"
          >
            <RotateCcw className="size-3.5" /> Try again
          </button>
        </div>
      )}

      <div
        data-controls
        data-visible={showControls || undefined}
        className={cn(
          "absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-3 pb-2.5 pt-14 transition-opacity duration-200 motion-reduce:transition-none",
          showControls ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        <Slider
          label="Seek"
          value={time}
          max={dur}
          buffered={buffered}
          marks={ranges}
          keyStep={5}
          valueText={`${formatTime(time)} of ${formatTime(dur)}${current ? `, ${current.title}` : ""}`}
          onStart={() => setScrubbing(true)}
          onChange={seek}
          onEnd={() => setScrubbing(false)}
          onHover={setHover}
          className="mx-1 w-[calc(100%-8px)]"
          tooltip={
            hover !== null && dur > 0 ? (
              <div
                data-tip
                className="pointer-events-none absolute bottom-full mb-2 -translate-x-1/2 whitespace-nowrap rounded-md bg-zinc-900/95 px-2 py-1 text-center text-[12px] ring-1 ring-white/10"
                style={{ left: `${clamp(hover, 0.04, 0.96) * 100}%` }}
              >
                {tipChapter && <div className="text-[11px] text-white/70">{tipChapter.title}</div>}
                <div className="tabular-nums">{formatTime(hover * dur)}</div>
              </div>
            ) : null
          }
        />

        <div className="mt-0.5 flex items-center gap-0.5">
          <button type="button" aria-label={playing ? "Pause" : "Play"} onClick={() => toggle()} className={btn}>
            {playing ? <Pause className="size-[18px] fill-current" /> : <Play className="ml-0.5 size-[18px] fill-current" />}
          </button>

          <div className="group/vol flex items-center">
            <button type="button" aria-label={muted || volume === 0 ? "Unmute" : "Mute"} onClick={toggleMute} className={btn}>
              {volIcon}
            </button>
            <div className="w-0 overflow-hidden opacity-0 transition-[width,opacity] duration-200 focus-within:w-[72px] focus-within:opacity-100 group-hover/vol:w-[72px] group-hover/vol:opacity-100 motion-reduce:transition-none">
              <Slider
                label="Volume"
                value={muted ? 0 : volume}
                max={1}
                keyStep={0.05}
                valueText={`${Math.round((muted ? 0 : volume) * 100)}%`}
                onChange={setVol}
                className="w-[64px]"
              />
            </div>
          </div>

          <p data-time className="ml-1.5 whitespace-nowrap text-[12.5px] tabular-nums text-white/85">
            {formatTime(time)} <span className="text-white/50">/ {formatTime(dur)}</span>
          </p>
          {current && (
            <p data-chapter className="ml-3 hidden truncate text-[12.5px] text-white/60 sm:block">
              {current.title}
            </p>
          )}

          <div className="ml-auto flex items-center gap-0.5">
            {captions.length > 0 && (
              <div className="relative">
                <button
                  type="button"
                  data-menu-trigger
                  aria-label="Captions"
                  aria-pressed={captions.length > 1 ? undefined : capIndex !== -1}
                  aria-haspopup={captions.length > 1 ? "menu" : undefined}
                  aria-expanded={captions.length > 1 ? menu === "captions" : undefined}
                  onClick={() => (captions.length > 1 ? setMenu((m) => (m === "captions" ? null : "captions")) : toggleCaptions())}
                  className={cn(btn, capIndex !== -1 && "text-indigo-300 hover:text-indigo-200")}
                >
                  <Captions className="size-5" />
                </button>
                {menu === "captions" && (
                  <Menu
                    label="Captions"
                    items={[
                      { id: "-1", label: "Off", checked: capIndex === -1 },
                      ...captions.map((c, i) => ({ id: String(i), label: c.label, checked: capIndex === i })),
                    ]}
                    onPick={(id) => {
                      setCapIndex(Number(id));
                      setMenu(null);
                    }}
                    onClose={() => setMenu(null)}
                  />
                )}
              </div>
            )}

            <div className="relative">
              <button
                type="button"
                data-menu-trigger
                aria-label={`Speed, ${rate}×`}
                aria-haspopup="menu"
                aria-expanded={menu === "speed"}
                onClick={() => setMenu((m) => (m === "speed" ? null : "speed"))}
                className={cn(btn, "w-auto px-2 text-[12.5px] font-semibold tabular-nums")}
              >
                {rate}×
              </button>
              {menu === "speed" && (
                <Menu
                  label="Playback speed"
                  items={playbackRates.map((r) => ({ id: String(r), label: r === 1 ? "Normal" : `${r}×`, checked: Math.abs(r - rate) < 0.001 }))}
                  onPick={(id) => {
                    setSpeed(Number(id));
                    setMenu(null);
                  }}
                  onClose={() => setMenu(null)}
                />
              )}
            </div>

            {canPip && (
              <button
                type="button"
                aria-label={pip ? "Leave picture in picture" : "Picture in picture"}
                aria-pressed={pip}
                onClick={() => void togglePip()}
                className={btn}
              >
                <PictureInPicture2 className="size-[18px]" />
              </button>
            )}
            <button type="button" aria-label={full ? "Exit fullscreen" : "Fullscreen"} onClick={() => void fullscreen()} className={btn}>
              {full ? <Minimize className="size-[18px]" /> : <Maximize className="size-[18px]" />}
            </button>
          </div>
        </div>
      </div>

      <p id={`${uid}-keys`} className="sr-only">
        Space or K plays and pauses. Left and right arrows skip five seconds, J and L ten. Up and down arrows change the volume. M mutes, F is
        fullscreen, C turns captions on and off, and the number keys jump through the video.
      </p>
    </div>
  );
}

export default VideoPlayer;
