"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  animate,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { Check, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export type HoldButtonTone = "destructive" | "default" | "emerald" | "amber";

export interface HoldButtonProps {
  /** Primary resting button label */
  label?: string;
  /** Label shown while the user is actively holding */
  holdingLabel?: string;
  /** Label shown once the hold completes */
  confirmedLabel?: string;
  /** Optional leading icon rendered inside the button */
  icon?: ReactNode;
  /** Required hold duration in milliseconds */
  duration?: number;
  /** Visual color tone */
  tone?: HoldButtonTone;
  /** Enable synthesized Web Audio tactile ticks and completion snap */
  sound?: boolean;
  /** Show an inline reset link after confirmation */
  allowReset?: boolean;
  /** Disable interaction */
  disabled?: boolean;
  /** Fired once the hold duration reaches 100% */
  onComplete?: () => void;
  /** Fired when reset after confirmation */
  onReset?: () => void;
  /** Additional CSS classes */
  className?: string;
}

const TONE_MAP: Record<
  HoldButtonTone,
  {
    base: string;
    fill: string;
    fillText: string;
    confirmed: string;
    ring: string;
  }
> = {
  destructive: {
    base: "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100/80 dark:border-rose-500/35 dark:bg-rose-950/60 dark:text-rose-200 dark:hover:bg-rose-950/85",
    fill: "bg-rose-600",
    fillText: "text-white",
    confirmed: "border-rose-600 bg-rose-600 text-white",
    ring: "focus-visible:ring-rose-500/45",
  },
  default: {
    base: "border-zinc-200 bg-zinc-100 text-zinc-900 hover:bg-zinc-200/70 dark:border-white/14 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800",
    fill: "bg-zinc-950 dark:bg-white",
    fillText: "text-white dark:text-zinc-950",
    confirmed: "border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950",
    ring: "focus-visible:ring-zinc-900/40 dark:focus-visible:ring-white/40",
  },
  emerald: {
    base: "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/80 dark:border-emerald-500/35 dark:bg-emerald-950/60 dark:text-emerald-200 dark:hover:bg-emerald-950/85",
    fill: "bg-emerald-600",
    fillText: "text-white",
    confirmed: "border-emerald-600 bg-emerald-600 text-white",
    ring: "focus-visible:ring-emerald-500/45",
  },
  amber: {
    base: "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100/80 dark:border-amber-500/35 dark:bg-amber-950/60 dark:text-amber-200 dark:hover:bg-amber-950/85",
    fill: "bg-amber-500",
    fillText: "text-zinc-950",
    confirmed: "border-amber-500 bg-amber-500 text-zinc-950",
    ring: "focus-visible:ring-amber-500/45",
  },
};

function playPulse(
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
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.75, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  } catch {
    // AudioContext unavailable
  }
}

export function HoldButton({
  label = "Hold to confirm",
  holdingLabel = "Keep holding…",
  confirmedLabel = "Confirmed",
  icon,
  duration = 1100,
  tone = "destructive",
  sound = true,
  allowReset = false,
  disabled = false,
  onComplete,
  onReset,
  className,
}: HoldButtonProps) {
  const reduce = useReducedMotion();
  const audioRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const lastStepRef = useRef<number>(0);
  const nudgeTimerRef = useRef<number | null>(null);

  const [holding, setHolding] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [nudge, setNudge] = useState(false);

  const progress = useMotionValue(0);
  const rightInset = useTransform(progress, (v) => (1 - v) * 100);
  const clipPath = useMotionTemplate`inset(0 ${rightInset}% 0 0)`;

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopLoop();
      if (nudgeTimerRef.current !== null) window.clearTimeout(nudgeTimerRef.current);
    };
  }, [stopLoop]);

  const finishHold = useCallback(() => {
    stopLoop();
    setHolding(false);
    setConfirmed(true);
    setNudge(false);
    progress.set(1);
    if (sound) {
      playPulse(audioRef, 620, 0.09, 0.22);
      window.setTimeout(() => playPulse(audioRef, 930, 0.14, 0.24), 55);
    }
    onComplete?.();
  }, [onComplete, progress, sound, stopLoop]);

  const startHold = useCallback(() => {
    if (disabled || confirmed || holding) return;
    setHolding(true);
    setNudge(false);
    lastStepRef.current = 0;
    startTimeRef.current = performance.now();
    if (sound) playPulse(audioRef, 340, 0.032, 0.14);

    const tick = (now: number) => {
      const elapsed = now - startTimeRef.current;
      const ratio = Math.min(1, elapsed / Math.max(150, duration));
      progress.set(ratio);

      const step = Math.floor(ratio * 5);
      if (step > lastStepRef.current && step < 5) {
        lastStepRef.current = step;
        if (sound) playPulse(audioRef, 380 + step * 75, 0.028, 0.12);
      }

      if (ratio >= 1) {
        finishHold();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [confirmed, disabled, duration, finishHold, holding, progress, sound]);

  const cancelHold = useCallback(() => {
    if (!holding) return;
    stopLoop();
    const current = progress.get();
    setHolding(false);
    animate(progress, 0, {
      type: "spring",
      stiffness: reduce ? 900 : 420,
      damping: reduce ? 60 : 32,
    });

    if (current > 0.12 && current < 1) {
      setNudge(true);
      if (sound) playPulse(audioRef, 220, 0.05, 0.14);
      if (nudgeTimerRef.current !== null) window.clearTimeout(nudgeTimerRef.current);
      nudgeTimerRef.current = window.setTimeout(() => setNudge(false), 1200);
    }
  }, [holding, progress, reduce, sound, stopLoop]);

  const handleReset = useCallback(() => {
    stopLoop();
    setConfirmed(false);
    setHolding(false);
    setNudge(false);
    progress.set(0);
    if (sound) playPulse(audioRef, 320, 0.036, 0.14);
    onReset?.();
  }, [onReset, progress, sound, stopLoop]);

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled || confirmed) return;
    if ((e.key === " " || e.key === "Enter") && !e.repeat) {
      e.preventDefault();
      startHold();
    } else if (e.key === "Escape") {
      cancelHold();
    }
  };

  const handleKeyUp = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      cancelHold();
    }
  };

  const styles = TONE_MAP[tone];
  const activeLabel = confirmed
    ? confirmedLabel
    : holding
      ? holdingLabel
      : label;

  const content = (
    <span className="inline-flex items-center justify-center gap-2 whitespace-nowrap text-[13.5px] font-medium tracking-[-0.01em]">
      {confirmed ? (
        <Check className="h-4 w-4 shrink-0 stroke-[2.5]" />
      ) : (
        icon && <span className="shrink-0">{icon}</span>
      )}
      <span>{activeLabel}</span>
    </span>
  );

  return (
    <div className={cn("inline-flex flex-col items-center gap-2", className)}>
      <motion.button
        type="button"
        disabled={disabled}
        aria-label={`${label}. Press and hold for ${(duration / 1000).toFixed(1)} seconds.`}
        aria-pressed={confirmed}
        onPointerDown={(e) => {
          if (disabled || confirmed) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          startHold();
        }}
        onPointerUp={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) {
            e.currentTarget.releasePointerCapture(e.pointerId);
          }
          cancelHold();
        }}
        onPointerCancel={cancelHold}
        onKeyDown={handleKeyDown}
        onKeyUp={handleKeyUp}
        animate={
          reduce
            ? undefined
            : confirmed
              ? { scale: [1, 1.045, 1] }
              : holding
                ? { scale: 0.965 }
                : { scale: 1 }
        }
        transition={
          confirmed
            ? { duration: 0.26, ease: [0.16, 1, 0.3, 1] }
            : { type: "spring", stiffness: 500, damping: 28 }
        }
        className={cn(
          "relative inline-flex h-[46px] min-w-[208px] select-none items-center justify-center overflow-hidden rounded-full border px-6 transition-colors focus-visible:outline-none focus-visible:ring-2",
          styles.ring,
          confirmed ? styles.confirmed : styles.base,
          disabled && "pointer-events-none opacity-50"
        )}
      >
        {/* Base layer */}
        <span className="relative z-0 flex items-center justify-center">
          {content}
        </span>

        {/* Advancing liquid fill with inverted foreground */}
        {!confirmed && (
          <motion.span
            aria-hidden="true"
            style={{ clipPath }}
            className={cn(
              "pointer-events-none absolute inset-0 z-10 flex items-center justify-center",
              styles.fill,
              styles.fillText
            )}
          >
            {content}
          </motion.span>
        )}

        <span className="sr-only" aria-live="polite">
          {confirmed ? confirmedLabel : ""}
        </span>
      </motion.button>

      {(allowReset && confirmed) || nudge ? (
        <div className="min-h-4 text-center">
          {allowReset && confirmed ? (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex cursor-pointer items-center gap-1 text-[12px] font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          ) : (
            <motion.span
              initial={reduce ? false : { opacity: 0, y: -3 }}
              animate={{ opacity: 1, y: 0 }}
              className="block text-[11.5px] font-medium text-zinc-500 dark:text-zinc-400"
            >
              Hold a moment longer
            </motion.span>
          )}
        </div>
      ) : null}
    </div>
  );
}
