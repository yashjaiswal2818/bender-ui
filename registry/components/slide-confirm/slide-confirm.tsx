"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { Check, ChevronRight, Loader2, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export type SlideConfirmTone = "default" | "destructive" | "emerald";
export type SlideConfirmStatus = "idle" | "confirming" | "confirmed";

export interface SlideConfirmProps {
  /** Primary resting label inside the track */
  label?: string;
  /** Label shown once dragged past the confirmation threshold */
  releaseLabel?: string;
  /** Label shown while an async onConfirm promise is resolving */
  loadingLabel?: string;
  /** Label shown after confirmation completes */
  confirmedLabel?: string;
  /** Visual color tone for the fill and confirmed state */
  tone?: SlideConfirmTone;
  /** Fraction of track travel (0.5–0.98) required to trigger confirm */
  threshold?: number;
  /** Enable synthesized Web Audio tactile detents and confirmation chime */
  sound?: boolean;
  /** Disable interaction */
  disabled?: boolean;
  /** Called when the user slides past the threshold; may return a Promise */
  onConfirm?: () => void | Promise<void>;
  /** Called when the user clicks reset after confirmation */
  onReset?: () => void;
  /** Show an inline reset button after confirmation */
  allowReset?: boolean;
  /** Additional CSS classes on the outer track */
  className?: string;
}

const TONE_STYLES: Record<
  SlideConfirmTone,
  {
    fill: string;
    confirmedBg: string;
    thumbActive: string;
    ring: string;
    accentText: string;
  }
> = {
  default: {
    fill: "bg-zinc-950 dark:bg-white",
    confirmedBg: "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950",
    thumbActive: "text-zinc-950",
    ring: "focus-visible:ring-zinc-900/40 dark:focus-visible:ring-white/40",
    accentText: "text-white dark:text-zinc-950",
  },
  destructive: {
    fill: "bg-rose-600",
    confirmedBg: "bg-rose-600 text-white",
    thumbActive: "text-rose-600",
    ring: "focus-visible:ring-rose-500/45",
    accentText: "text-white",
  },
  emerald: {
    fill: "bg-emerald-600",
    confirmedBg: "bg-emerald-600 text-white",
    thumbActive: "text-emerald-600",
    ring: "focus-visible:ring-emerald-500/45",
    accentText: "text-white",
  },
};

function playTick(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  freq: number,
  duration = 0.036,
  gainPeak = 0.16
) {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") void ctx.resume();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // AudioContext blocked or unavailable
  }
}

function playConfirmChime(ctxRef: React.MutableRefObject<AudioContext | null>) {
  playTick(ctxRef, 587.33, 0.11, 0.22);
  window.setTimeout(() => playTick(ctxRef, 880, 0.16, 0.24), 65);
}

const THUMB_SIZE = 46;
const TRACK_PAD = 5;

export function SlideConfirm({
  label = "Slide to confirm",
  releaseLabel = "Release to confirm",
  loadingLabel = "Confirming…",
  confirmedLabel = "Confirmed",
  tone = "default",
  threshold = 0.84,
  sound = true,
  disabled = false,
  onConfirm,
  onReset,
  allowReset = false,
  className,
}: SlideConfirmProps) {
  const reduce = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const dragStartRef = useRef<{ pointerX: number; startX: number } | null>(
    null
  );
  const lastDetentRef = useRef<number>(0);

  const [maxTravel, setMaxTravel] = useState(220);
  const [status, setStatus] = useState<SlideConfirmStatus>("idle");
  const [isDragging, setIsDragging] = useState(false);
  const [pastThreshold, setPastThreshold] = useState(false);

  const rawX = useMotionValue(0);
  const x = useSpring(rawX, {
    stiffness: reduce ? 900 : 480,
    damping: reduce ? 60 : 36,
    mass: 0.7,
  });

  useLayoutEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const measure = () => {
      const next = Math.max(40, el.clientWidth - THUMB_SIZE - TRACK_PAD * 2);
      setMaxTravel(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (status === "confirmed") {
      rawX.set(maxTravel);
    }
  }, [maxTravel, rawX, status]);

  const progress = useTransform(x, (val) =>
    maxTravel > 0 ? Math.max(0, Math.min(1, val / maxTravel)) : 0
  );

  // Clip-path inset from the right edge so the inverted label reveals cleanly
  const clipRightPct = useTransform(x, (val) => {
    const total = maxTravel + THUMB_SIZE + TRACK_PAD * 2;
    if (total <= 0) return 100;
    const filledPx = val + THUMB_SIZE + TRACK_PAD;
    return Math.max(0, Math.min(100, (1 - filledPx / total) * 100));
  });
  const clipPath = useMotionTemplate`inset(0 ${clipRightPct}% 0 0 round 9999px)`;
  const fillOpacity = useTransform(x, [0, 8], [0, 1]);

  const thumbScale = useTransform(progress, [0, 0.85, 1], [1, 1.03, 0.96]);

  const triggerConfirm = useCallback(async () => {
    if (status !== "idle") return;
    rawX.set(maxTravel);
    setPastThreshold(true);
    setIsDragging(false);
    if (sound) playConfirmChime(audioRef);

    const result = onConfirm?.();
    if (result && typeof (result as Promise<void>).then === "function") {
      setStatus("confirming");
      try {
        await result;
        setStatus("confirmed");
      } catch {
        setStatus("idle");
        setPastThreshold(false);
        rawX.set(0);
      }
    } else {
      setStatus("confirmed");
    }
  }, [maxTravel, onConfirm, rawX, sound, status]);

  const handleReset = useCallback(() => {
    setStatus("idle");
    setPastThreshold(false);
    setIsDragging(false);
    lastDetentRef.current = 0;
    rawX.set(0);
    if (sound) playTick(audioRef, 320, 0.04, 0.14);
    onReset?.();
  }, [onReset, rawX, sound]);

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled || status !== "idle") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    lastDetentRef.current = 0;
    dragStartRef.current = { pointerX: e.clientX, startX: rawX.get() };
    if (sound) playTick(audioRef, 380, 0.032, 0.14);
  };

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (!dragStartRef.current || status !== "idle") return;
    const delta = e.clientX - dragStartRef.current.pointerX;
    const next = Math.max(0, Math.min(maxTravel, dragStartRef.current.startX + delta));
    rawX.set(next);

    const ratio = maxTravel > 0 ? next / maxTravel : 0;
    const over = ratio >= threshold;
    if (over !== pastThreshold) {
      setPastThreshold(over);
      if (sound) playTick(audioRef, over ? 720 : 420, 0.04, 0.2);
    }

    const detent = Math.floor(ratio * 4);
    if (detent !== lastDetentRef.current && detent > 0 && detent < 4) {
      lastDetentRef.current = detent;
      if (sound) playTick(audioRef, 420 + detent * 70, 0.028, 0.12);
    }
  };

  const handlePointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    if (!dragStartRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStartRef.current = null;
    setIsDragging(false);

    const ratio = maxTravel > 0 ? rawX.get() / maxTravel : 0;
    if (ratio >= threshold) {
      void triggerConfirm();
    } else {
      setPastThreshold(false);
      lastDetentRef.current = 0;
      rawX.set(0);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || status !== "idle") return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      void triggerConfirm();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = Math.min(maxTravel, rawX.get() + maxTravel * 0.28);
      rawX.set(next);
      if (next / maxTravel >= threshold) void triggerConfirm();
    } else if (e.key === "Escape") {
      e.preventDefault();
      rawX.set(0);
      setPastThreshold(false);
    }
  };

  const styles = TONE_STYLES[tone];
  const activeText =
    status === "confirming"
      ? loadingLabel
      : status === "confirmed"
        ? confirmedLabel
        : pastThreshold
          ? releaseLabel
          : label;

  return (
    <div className={cn("inline-flex w-full max-w-[340px] flex-col gap-2.5", className)}>
      <div
        ref={trackRef}
        className={cn(
          "relative flex h-[56px] w-full select-none items-center rounded-full border border-zinc-200/90 bg-zinc-100 p-[5px] shadow-[inset_0_1px_2px_rgba(0,0,0,0.06)] transition-colors duration-300 dark:border-white/12 dark:bg-zinc-900 dark:shadow-[inset_0_1px_3px_rgba(0,0,0,0.5)]",
          status === "confirmed" && "border-transparent",
          disabled && "pointer-events-none opacity-50"
        )}
      >
        {/* Resting muted label */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center pl-8 text-[13.5px] font-medium tracking-[-0.01em] text-zinc-500 dark:text-zinc-400"
        >
          {activeText}
        </span>

        {/* Liquid clip-path fill + inverted high-contrast label */}
        <motion.div
          aria-hidden="true"
          style={{
            clipPath: status === "confirmed" ? "inset(0 0% 0 0 round 9999px)" : clipPath,
            opacity: status === "confirmed" ? 1 : fillOpacity,
          }}
          className={cn(
            "pointer-events-none absolute inset-0 flex items-center justify-center rounded-full",
            styles.fill
          )}
        >
          <span
            className={cn(
              "text-[13.5px] font-medium tracking-[-0.01em]",
              status === "confirmed" ? "pr-10" : "pl-8",
              styles.accentText
            )}
          >
            {activeText}
          </span>
        </motion.div>

        {/* Draggable tactile thumb */}
        <motion.button
          type="button"
          role="button"
          aria-label={`${label}. Slide right or press Enter to confirm.`}
          aria-busy={status === "confirming"}
          disabled={disabled || status !== "idle"}
          style={{ x, scale: isDragging && !reduce ? thumbScale : 1 }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onKeyDown={handleKeyDown}
          className={cn(
            "relative z-10 flex h-[46px] w-[46px] touch-none items-center justify-center rounded-full bg-white text-zinc-900 shadow-[0_2px_8px_rgba(0,0,0,0.12),0_1px_2px_rgba(0,0,0,0.08)] ring-1 ring-black/5 transition-shadow focus-visible:outline-none focus-visible:ring-2",
            styles.ring,
            status === "idle" && "cursor-grab active:cursor-grabbing",
            status !== "idle" && "cursor-default",
            pastThreshold && styles.thumbActive
          )}
        >
          {status === "confirming" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : status === "confirmed" ? (
            <motion.span
              initial={reduce ? false : { scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 520, damping: 24 }}
            >
              <Check className="h-4 w-4 stroke-[2.5]" />
            </motion.span>
          ) : (
            <span className="flex items-center -space-x-2">
              <ChevronRight className="h-4 w-4 opacity-45" />
              <ChevronRight className="h-4 w-4" />
            </span>
          )}
        </motion.button>

        {/* Screen reader status announcement */}
        <span className="sr-only" aria-live="polite">
          {status === "confirming"
            ? loadingLabel
            : status === "confirmed"
              ? confirmedLabel
              : ""}
        </span>
      </div>

      {allowReset && status === "confirmed" && (
        <motion.button
          type="button"
          initial={reduce ? false : { opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          onClick={handleReset}
          className="inline-flex cursor-pointer items-center gap-1.5 self-center text-[12px] font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <RotateCcw className="h-3 w-3" />
          Reset slider
        </motion.button>
      )}
    </div>
  );
}
