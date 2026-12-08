"use client";

import React, { useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertCircle, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type StatusButtonState = "idle" | "loading" | "success" | "error";

export interface StatusButtonProps {
  /** Current button state */
  state?: StatusButtonState;
  /** Label shown in the idle state */
  idleLabel?: string;
  /** Label shown while loading */
  loadingLabel?: string;
  /** Label shown on success */
  successLabel?: string;
  /** Label shown on error */
  errorLabel?: string;
  /** Click handler (ignored while loading) */
  onClick?: () => void;
  /** Disable interaction */
  disabled?: boolean;
  /** Enable synthesized Web Audio click & outcome chime */
  sound?: boolean;
  /** Additional CSS classes */
  className?: string;
}

function playStatusTone(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  freq = 540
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
    osc.frequency.exponentialRampToValueAtTime(freq * 0.78, now + 0.032);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  } catch {
    // AudioContext unavailable
  }
}

const STATE_STYLES: Record<StatusButtonState, string> = {
  idle: "border-zinc-900 bg-zinc-950 text-white hover:bg-zinc-800 dark:border-white/20 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200",
  loading:
    "border-zinc-700 bg-zinc-900 text-zinc-200 dark:border-white/15 dark:bg-zinc-800 dark:text-zinc-100",
  success: "border-emerald-500 bg-emerald-600 text-white",
  error: "border-rose-500 bg-rose-600 text-white",
};

export function StatusButton({
  state = "idle",
  idleLabel = "Save changes",
  loadingLabel = "Saving…",
  successLabel = "Saved",
  errorLabel = "Failed — retry",
  onClick,
  disabled = false,
  sound = true,
  className,
}: StatusButtonProps) {
  const reduce = Boolean(useReducedMotion());
  const audioRef = useRef<AudioContext | null>(null);

  const label =
    state === "loading"
      ? loadingLabel
      : state === "success"
        ? successLabel
        : state === "error"
          ? errorLabel
          : idleLabel;

  return (
    <motion.div
      animate={
        state === "error" && !reduce
          ? { x: [0, -6, 6, -3, 3, 0] }
          : { x: 0 }
      }
      transition={{ duration: 0.32, ease: "easeOut" }}
      className="inline-flex"
    >
      <motion.button
        layout
        type="button"
        disabled={disabled || state === "loading"}
        aria-busy={state === "loading"}
        onClick={() => {
          if (state === "loading" || disabled) return;
          if (sound) playStatusTone(audioRef, 520);
          onClick?.();
        }}
        whileTap={
          reduce || state === "loading" ? undefined : { scale: 0.965 }
        }
        transition={
          reduce
            ? { duration: 0.1 }
            : { type: "spring", stiffness: 460, damping: 32, mass: 0.7 }
        }
        className={cn(
          "relative inline-flex h-11 min-w-[120px] cursor-pointer select-none items-center justify-center overflow-hidden rounded-full border px-5 text-[13.5px] font-medium tracking-[-0.01em] shadow-[0_6px_20px_rgba(0,0,0,0.14)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 disabled:cursor-wait",
          STATE_STYLES[state],
          className
        )}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={state}
            initial={
              reduce ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.92 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduce ? { opacity: 0 } : { opacity: 0, y: -12, scale: 0.92 }
            }
            transition={{
              duration: 0.18,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="inline-flex items-center gap-2 whitespace-nowrap"
          >
            {state === "loading" && (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin" />
            )}
            {state === "success" && (
              <Check className="h-4 w-4 shrink-0 stroke-[2.5]" />
            )}
            {state === "error" && (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{label}</span>
          </motion.span>
        </AnimatePresence>
      </motion.button>
      <span role="status" className="sr-only">
        {state !== "idle" ? label : ""}
      </span>
    </motion.div>
  );
}
