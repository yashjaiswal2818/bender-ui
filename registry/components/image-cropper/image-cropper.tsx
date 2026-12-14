"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

/** The part of the source image inside the frame, in source pixels. */
export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CropInfo {
  /** Zoom on top of "just covers the frame": 1 is the tightest the frame can sit */
  zoom: number;
  /** Size of the source image in pixels */
  naturalWidth: number;
  naturalHeight: number;
}

export interface ImageCropperProps {
  /** Image to crop: a URL, or an object URL from a file the visitor picked. Remote images need CORS headers to be exported. */
  src: string;
  /** Width divided by height of the crop frame: 1 is a square, 16 / 9 is wide */
  aspect?: number;
  /** `"round"` shows a circular frame, for avatars. The area is still a rectangle: pass `round` to `cropToBlob` for a circular file. */
  shape?: "rect" | "round";
  /** Smallest zoom. Below 1 the frame can reach past the image edge, so keep it at 1 unless you mean it. */
  minZoom?: number;
  /** Largest zoom */
  maxZoom?: number;
  /** Height of the crop stage in px */
  height?: number;
  /** Show the zoom slider, the zoom buttons and the reset button under the stage */
  controls?: boolean;
  /** Show a one-line reminder of how to move and zoom under the stage */
  hint?: boolean;
  /** Called whenever the crop area changes, including once the image has loaded */
  onChange?: (area: CropArea, info: CropInfo) => void;
  /** Accessible name for the stage */
  label?: string;
  /** Additional classes */
  className?: string;
}

export interface CropExportOptions {
  /** Width of the file in px. Defaults to the crop's own size; the height follows the crop's ratio. */
  width?: number;
  /** File type. Use `image/png` or `image/webp` for a round crop so the corners stay see-through. */
  type?: "image/png" | "image/jpeg" | "image/webp";
  /** Quality from 0 to 1 for jpeg and webp */
  quality?: number;
  /** Cut the picture to an ellipse (a circle for a square crop) */
  round?: boolean;
}

const PAD = 20; // px between the stage edge and the frame
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("The image could not be loaded"));
    img.src = src;
  });
}

/** Cuts `area` out of `src` and returns it as a file you can upload or download. */
export async function cropToBlob(src: string, area: CropArea, options: CropExportOptions = {}): Promise<Blob> {
  const { type = "image/png", quality = 0.92, round = false } = options;
  const img = await loadImage(src);
  const width = Math.max(1, Math.round(options.width ?? area.width));
  const height = Math.max(1, Math.round((width * area.height) / area.width));
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot draw to a canvas");
  if (type === "image/jpeg") {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.imageSmoothingQuality = "high";
  if (round) {
    ctx.beginPath();
    ctx.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
    ctx.clip();
  }
  ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, width, height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The image could not be encoded"))), type, quality);
  });
}

type View = { cx: number; cy: number; zoom: number }; // cx, cy: the image point (0–1) sitting at the frame centre

export function ImageCropper({
  src,
  aspect = 1,
  shape = "rect",
  minZoom = 1,
  maxZoom = 4,
  height = 340,
  controls = true,
  hint = true,
  onChange,
  label = "Image cropper",
  className,
}: ImageCropperProps) {
  const reduce = Boolean(useReducedMotion());
  const helpId = useId();
  const stageRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [stage, setStage] = useState({ w: 480, h: height });
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [view, setView] = useState<View>({ cx: 0.5, cy: 0.5, zoom: 1 });
  const [dragging, setDragging] = useState(false);
  const [failed, setFailed] = useState(false);
  // Reduce Motion is only known in the browser, so the glide switches on after mount to keep the first render identical to the server's.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // a new picture starts fresh
  useEffect(() => {
    setNat(null);
    setFailed(false);
    setView({ cx: 0.5, cy: 0.5, zoom: 1 });
  }, [src]);

  // an image that finished loading before React attached onLoad
  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) setNat({ w: el.naturalWidth, h: el.naturalHeight });
  }, [src]);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setStage({ w: entry.contentRect.width, h: entry.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* geometry: the frame is the biggest box of the right ratio that fits the stage */
  const maxW = Math.max(40, stage.w - PAD * 2);
  const maxH = Math.max(40, stage.h - PAD * 2);
  let fw = maxW;
  let fh = fw / aspect;
  if (fh > maxH) {
    fh = maxH;
    fw = fh * aspect;
  }
  const s0 = nat ? Math.max(fw / nat.w, fh / nat.h) : 1; // scale at which the image just covers the frame
  const zoom = clamp(view.zoom, minZoom, maxZoom);
  const s = s0 * zoom;

  const clampCentre = (cx: number, cy: number, scale: number) => {
    if (!nat) return { cx, cy };
    const halfW = fw / (2 * scale * nat.w);
    const halfH = fh / (2 * scale * nat.h);
    return {
      cx: halfW > 1 - halfW ? 0.5 : clamp(cx, halfW, 1 - halfW),
      cy: halfH > 1 - halfH ? 0.5 : clamp(cy, halfH, 1 - halfH),
    };
  };
  const eff = clampCentre(view.cx, view.cy, s);

  const area: CropArea | null = nat
    ? (() => {
        const w = fw / s;
        const h = fh / s;
        const x = clamp(eff.cx * nat.w - w / 2, 0, Math.max(0, nat.w - w));
        const y = clamp(eff.cy * nat.h - h / 2, 0, Math.max(0, nat.h - h));
        return { x: Math.round(x), y: Math.round(y), width: Math.round(Math.min(w, nat.w)), height: Math.round(Math.min(h, nat.h)) };
      })()
    : null;

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const areaKey = area && nat ? `${area.x},${area.y},${area.width},${area.height},${zoom.toFixed(3)},${nat.w},${nat.h}` : "";
  useEffect(() => {
    if (area && nat) onChangeRef.current?.(area, { zoom, naturalWidth: nat.w, naturalHeight: nat.h });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [areaKey]);

  /* zoom keeping the image point under (ax, ay), measured from the frame centre, where it is */
  const zoomTo = (next: number, ax = 0, ay = 0) => {
    if (!nat) return;
    setView((v) => {
      const sOld = s0 * clamp(v.zoom, minZoom, maxZoom);
      const nz = clamp(next, minZoom, maxZoom);
      const sNew = s0 * nz;
      const c = clampCentre(v.cx, v.cy, sOld);
      const px = c.cx * nat.w + ax / sOld;
      const py = c.cy * nat.h + ay / sOld;
      const n = clampCentre((px - ax / sNew) / nat.w, (py - ay / sNew) / nat.h, sNew);
      return { ...n, zoom: nz };
    });
  };
  const panBy = (dx: number, dy: number) => {
    // dx, dy: how far the crop window moves, in frame pixels
    setView((v) => {
      const c = clampCentre(v.cx, v.cy, s);
      return { ...v, ...clampCentre(c.cx + dx / (s * (nat?.w ?? 1)), c.cy + dy / (s * (nat?.h ?? 1)), s) };
    });
  };

  /* pointer: drag to move, two fingers to pinch */
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<
    { kind: "pan"; x: number; y: number; cx: number; cy: number } | { kind: "pinch"; dist: number; zoom: number } | null
  >(null);
  const dist = () => {
    const [a, b] = [...pointers.current.values()];
    return Math.hypot(a.x - b.x, a.y - b.y);
  };
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!nat || e.button > 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setDragging(true);
    if (pointers.current.size === 1) gesture.current = { kind: "pan", x: e.clientX, y: e.clientY, cx: eff.cx, cy: eff.cy };
    else if (pointers.current.size === 2) gesture.current = { kind: "pinch", dist: dist() || 1, zoom };
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gesture.current;
    if (!nat || !g || !pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (g.kind === "pan" && pointers.current.size === 1) {
      const n = clampCentre(g.cx - (e.clientX - g.x) / (s * nat.w), g.cy - (e.clientY - g.y) / (s * nat.h), s);
      setView((v) => ({ ...v, ...n }));
    } else if (g.kind === "pinch" && pointers.current.size >= 2) {
      zoomTo(g.zoom * (dist() / g.dist));
    }
  };
  const onPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    if (pointers.current.size === 1) {
      const [p] = [...pointers.current.values()];
      gesture.current = { kind: "pan", x: p.x, y: p.y, cx: eff.cx, cy: eff.cy };
    } else if (pointers.current.size === 0) {
      gesture.current = null;
      setDragging(false);
    }
  };

  /* ⌘/Ctrl + wheel (and a trackpad pinch, which arrives the same way) zooms at the pointer; plain scrolling still scrolls the page */
  const latest = useRef<(e: WheelEvent) => void>(() => {});
  latest.current = (e: WheelEvent) => {
    if (!nat || !(e.ctrlKey || e.metaKey)) return;
    e.preventDefault();
    const r = stageRef.current?.getBoundingClientRect();
    if (!r) return;
    zoomTo(zoom * Math.exp(-e.deltaY * 0.01), e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
  };
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const handler = (e: WheelEvent) => latest.current(e);
    el.addEventListener("wheel", handler, { passive: false });
    return () => el.removeEventListener("wheel", handler);
  }, []);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!nat) return;
    const big = e.shiftKey;
    const move = (big ? 0.1 : 0.02) * Math.min(fw, fh);
    if (e.key === "ArrowLeft") panBy(-move, 0);
    else if (e.key === "ArrowRight") panBy(move, 0);
    else if (e.key === "ArrowUp") panBy(0, -move);
    else if (e.key === "ArrowDown") panBy(0, move);
    else if (e.key === "+" || e.key === "=") zoomTo(zoom + (big ? 0.5 : 0.1));
    else if (e.key === "-" || e.key === "_") zoomTo(zoom - (big ? 0.5 : 0.1));
    else if (e.key === "0") setView({ cx: 0.5, cy: 0.5, zoom: 1 });
    else return;
    e.preventDefault();
  };

  const ox = nat ? (nat.w / 2 - eff.cx * nat.w) * s : 0;
  const oy = nat ? (nat.h / 2 - eff.cy * nat.h) * s : 0;
  const glide = mounted && !dragging && !reduce;
  const percent = Math.round(((zoom - minZoom) / Math.max(0.0001, maxZoom - minZoom)) * 100);

  return (
    <div className={cn("w-full select-none", className)}>
      <div
        ref={stageRef}
        role="group"
        aria-roledescription="image cropper"
        aria-label={label}
        aria-describedby={helpId}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        className={cn(
          "relative touch-none overflow-hidden rounded-2xl bg-zinc-950 outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-900",
          nat ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-progress",
        )}
        style={{ height }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={src}
          alt=""
          draggable={false}
          onLoad={(e) => setNat({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          onError={() => setFailed(true)}
          className={cn("pointer-events-none absolute left-1/2 top-1/2 max-w-none select-none will-change-transform", glide && "transition-transform duration-300 ease-out")}
          style={
            nat
              ? { width: nat.w, height: nat.h, transform: `translate(-50%, -50%) translate(${ox}px, ${oy}px) scale(${s})` }
              : { opacity: 0 }
          }
        />

        {/* the frame: everything outside it is dimmed by its own shadow */}
        <div
          aria-hidden
          className={cn(
            "pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border-[1.5px] border-white/90 shadow-[0_0_0_9999px_rgba(9,9,11,0.64)]",
            shape === "round" ? "rounded-full" : "rounded-[3px]",
            glide && "transition-[width,height] duration-300 ease-out",
          )}
          style={{ width: fw, height: fh }}
        >
          <div className={cn("absolute inset-0 overflow-hidden transition-opacity duration-200", shape === "round" && "rounded-full", dragging ? "opacity-100" : "opacity-0")}>
            <span className="absolute inset-y-0 left-1/3 w-px bg-white/40" />
            <span className="absolute inset-y-0 left-2/3 w-px bg-white/40" />
            <span className="absolute inset-x-0 top-1/3 h-px bg-white/40" />
            <span className="absolute inset-x-0 top-2/3 h-px bg-white/40" />
          </div>
          {shape === "rect"
            ? ["-left-[3px] -top-[3px] border-l-[3px] border-t-[3px] rounded-tl-[4px]", "-right-[3px] -top-[3px] border-r-[3px] border-t-[3px] rounded-tr-[4px]", "-bottom-[3px] -left-[3px] border-b-[3px] border-l-[3px] rounded-bl-[4px]", "-bottom-[3px] -right-[3px] border-b-[3px] border-r-[3px] rounded-br-[4px]"].map((c) => (
                <span key={c} className={cn("absolute h-4 w-4 border-white", c)} />
              ))
            : null}
        </div>

        {failed ? <p className="absolute inset-0 grid place-items-center text-[13px] text-zinc-400">This image could not be loaded.</p> : null}
      </div>

      {hint ? (
        <p className="mt-2.5 text-center text-[11.5px] text-zinc-400 dark:text-zinc-500">Drag to move · pinch, or hold ⌘ or Ctrl and scroll, to zoom</p>
      ) : null}

      <p id={helpId} className="sr-only">
        Use the arrow keys to move the crop, plus and minus to zoom, and 0 to reset. Hold Shift for bigger steps.
      </p>

      {controls ? (
        <div className="mt-3 flex items-center gap-2.5">
          <button
            type="button"
            aria-label="Zoom out"
            disabled={!nat || zoom <= minZoom}
            onClick={() => zoomTo(zoom - (maxZoom - minZoom) / 8)}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-zinc-500 outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-400/80 disabled:opacity-35 disabled:hover:bg-transparent dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
          >
            <Minus className="h-4 w-4" />
          </button>
          <ZoomSlider value={zoom} min={minZoom} max={maxZoom} percent={percent} disabled={!nat} onChange={zoomTo} />
          <button
            type="button"
            aria-label="Zoom in"
            disabled={!nat || zoom >= maxZoom}
            onClick={() => zoomTo(zoom + (maxZoom - minZoom) / 8)}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-zinc-500 outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-400/80 disabled:opacity-35 disabled:hover:bg-transparent dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            aria-label="Reset crop"
            disabled={!nat}
            onClick={() => setView({ cx: 0.5, cy: 0.5, zoom: 1 })}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-zinc-500 outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-400/80 disabled:opacity-35 disabled:hover:bg-transparent dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

function ZoomSlider({
  value,
  min,
  max,
  percent,
  disabled,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  percent: number;
  disabled: boolean;
  onChange: (v: number) => void;
}) {
  const dragging = useRef(false);
  const set = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    onChange(min + clamp((e.clientX - r.left) / r.width, 0, 1) * (max - min));
  };
  const range = max - min;
  return (
    <div
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label="Zoom"
      aria-disabled={disabled}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={Number(value.toFixed(2))}
      aria-valuetext={`${Math.round(value * 100)} percent`}
      onPointerDown={(e) => {
        if (disabled || e.button > 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        dragging.current = true;
        set(e);
      }}
      onPointerMove={(e) => dragging.current && set(e)}
      onPointerUp={(e) => {
        dragging.current = false;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      }}
      onKeyDown={(e) => {
        const step = range / (e.shiftKey ? 5 : 20);
        if (e.key === "ArrowRight" || e.key === "ArrowUp") onChange(value + step);
        else if (e.key === "ArrowLeft" || e.key === "ArrowDown") onChange(value - step);
        else if (e.key === "Home") onChange(min);
        else if (e.key === "End") onChange(max);
        else return;
        e.preventDefault();
      }}
      className={cn(
        "group relative h-5 flex-1 touch-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-900",
        disabled ? "opacity-40" : "cursor-pointer",
      )}
    >
      <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-zinc-200 dark:bg-white/[0.12]" />
      <span className="absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-indigo-500" style={{ width: `${percent}%` }} />
      <span
        aria-hidden
        className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.18),0_2px_6px_rgba(0,0,0,0.25)] transition-transform group-active:scale-110"
        style={{ left: `${percent}%` }}
      />
    </div>
  );
}
