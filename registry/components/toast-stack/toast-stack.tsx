"use client";

import React, { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type ToastTone = "default" | "success" | "error";

export interface ToastItem {
  /** Unique toast identifier */
  id: string;
  /** Primary notification heading */
  title: string;
  /** Optional supporting line */
  description?: string;
  /** Semantic tone */
  tone?: ToastTone;
  /** Optional inline action button */
  action?: {
    label: string;
    onClick: () => void;
  };
}

export interface ToastStackProps {
  /** Ordered list of active toasts (newest last or first — newest appears in front) */
  toasts: ToastItem[];
  /** Called when a toast is dismissed */
  onDismiss: (id: string) => void;
  /** Maximum number of visible stacked cards */
  maxVisible?: number;
  /** Enable synthesized Web Audio dismiss tick */
  sound?: boolean;
  /** Additional CSS classes */
  className?: string;
}

const TONE_ICON: Record<ToastTone, React.ComponentType<{ className?: string }>> = {
  default: Info,
  success: CheckCircle2,
  error: AlertCircle,
};

const TONE_ACCENT: Record<ToastTone, string> = {
  default: "text-zinc-500 dark:text-zinc-400",
  success: "text-emerald-600 dark:text-emerald-400",
  error: "text-rose-600 dark:text-rose-400",
};

function playPop(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  freq = 480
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
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.035);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  } catch {
    // AudioContext unavailable
  }
}

export function ToastStack({
  toasts,
  onDismiss,
  maxVisible = 3,
  sound = true,
  className,
}: ToastStackProps) {
  const reduce = useReducedMotion();
  const [expanded, setExpanded] = useState(false);
  const audioRef = useRef<AudioContext | null>(null);

  const visible = toasts.slice(-maxVisible).reverse(); // index 0 = front/newest
  const cardHeight = 68;
  const gap = 10;

  const stackHeight = expanded
    ? Math.max(cardHeight, visible.length * cardHeight + Math.max(0, visible.length - 1) * gap)
    : cardHeight + Math.max(0, visible.length - 1) * 12;

  return (
    <div
      role="region"
      aria-label="Notifications"
      aria-live="polite"
      onPointerEnter={() => setExpanded(true)}
      onPointerLeave={() => setExpanded(false)}
      style={{ height: stackHeight }}
      className={cn(
        "relative w-full max-w-[380px] transition-[height] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
        className
      )}
    >
      <AnimatePresence initial={false}>
        {visible.map((toast, depth) => {
          const tone = toast.tone ?? "default";
          const Icon = TONE_ICON[tone];
          const y = expanded ? depth * (cardHeight + gap) : depth * 11;
          const scale = expanded ? 1 : 1 - depth * 0.05;
          const opacity = expanded ? 1 : Math.max(0.45, 1 - depth * 0.18);

          return (
            <motion.div
              key={toast.id}
              layout
              initial={
                reduce
                  ? { opacity: 0 }
                  : { opacity: 0, y: -16, scale: 0.94 }
              }
              animate={{
                opacity,
                y,
                scale,
                zIndex: visible.length - depth,
              }}
              exit={
                reduce
                  ? { opacity: 0 }
                  : { opacity: 0, x: 36, scale: 0.95 }
              }
              transition={{
                type: "spring",
                stiffness: 440,
                damping: 32,
              }}
              className={cn(
                "absolute inset-x-0 top-0 flex min-h-[68px] items-center gap-3 rounded-2xl border border-zinc-200/90 bg-white px-3.5 py-3 shadow-[0_8px_24px_rgba(0,0,0,0.08)] dark:border-white/12 dark:bg-zinc-900 dark:shadow-[0_12px_32px_rgba(0,0,0,0.48)]"
              )}
            >
              <Icon className={cn("h-4 w-4 shrink-0", TONE_ACCENT[tone])} />

              <div className="min-w-0 flex-1">
                <div className="truncate text-[13.5px] font-medium text-zinc-950 dark:text-zinc-100">
                  {toast.title}
                </div>
                {toast.description && (
                  <div className="truncate text-[12px] text-zinc-500 dark:text-zinc-400">
                    {toast.description}
                  </div>
                )}
              </div>

              {toast.action && (
                <button
                  type="button"
                  onClick={() => {
                    toast.action?.onClick();
                    if (sound) playPop(audioRef, 620);
                  }}
                  className="shrink-0 cursor-pointer rounded-lg border border-zinc-200 bg-zinc-100 px-2.5 py-1 text-[12px] font-medium text-zinc-800 transition-colors hover:bg-zinc-200/80 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                >
                  {toast.action.label}
                </button>
              )}

              <button
                type="button"
                aria-label={`Dismiss ${toast.title}`}
                onClick={() => {
                  if (sound) playPop(audioRef, 360);
                  onDismiss(toast.id);
                }}
                className="shrink-0 cursor-pointer rounded-lg p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-zinc-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
