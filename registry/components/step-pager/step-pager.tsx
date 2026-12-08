"use client";

import React, { useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StepPagerItem {
  /** Unique step identifier */
  id: string;
  /** Short step heading */
  title: string;
  /** Optional step subtitle */
  description?: string;
  /** Main body content rendered inside the step card */
  content: ReactNode;
}

export interface StepPagerProps {
  /** Ordered wizard steps */
  steps: StepPagerItem[];
  /** Controlled active step index (0-based) */
  step?: number;
  /** Initial step index when uncontrolled */
  defaultStep?: number;
  /** Called whenever the active step changes */
  onStepChange?: (index: number) => void;
  /** Called when the user clicks Finish on the final step */
  onComplete?: () => void;
  /** Label on the final step button */
  finishLabel?: string;
  /** Enable synthesized Web Audio step clicks */
  sound?: boolean;
  /** Additional CSS classes on the outer card */
  className?: string;
}

function playStepClick(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  freq = 500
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
    osc.frequency.exponentialRampToValueAtTime(freq * 0.74, now + 0.026);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.032);
  } catch {
    // AudioContext unavailable
  }
}

export function StepPager({
  steps,
  step: controlledStep,
  defaultStep = 0,
  onStepChange,
  onComplete,
  finishLabel = "Finish",
  sound = true,
  className,
}: StepPagerProps) {
  const reduce = Boolean(useReducedMotion());
  const audioRef = useRef<AudioContext | null>(null);

  const [internalStep, setInternalStep] = useState(
    Math.max(0, Math.min(steps.length - 1, defaultStep))
  );
  const [direction, setDirection] = useState<1 | -1>(1);
  const [completed, setCompleted] = useState(false);

  const index =
    controlledStep !== undefined
      ? Math.max(0, Math.min(steps.length - 1, controlledStep))
      : internalStep;

  const isFirst = index === 0;
  const isLast = index === steps.length - 1;
  const activeStep = steps[index];

  const goTo = (next: number) => {
    const clamped = Math.max(0, Math.min(steps.length - 1, next));
    if (clamped === index && !completed) return;
    setDirection(clamped >= index ? 1 : -1);
    setCompleted(false);
    setInternalStep(clamped);
    onStepChange?.(clamped);
    if (sound) playStepClick(audioRef, clamped > index ? 540 : 420);
  };

  const handleNext = () => {
    if (isLast) {
      setCompleted(true);
      if (sound) {
        playStepClick(audioRef, 600);
        window.setTimeout(() => playStepClick(audioRef, 860), 60);
      }
      onComplete?.();
      return;
    }
    goTo(index + 1);
  };

  if (!activeStep) return null;

  return (
    <div
      className={cn(
        "w-full max-w-[420px] overflow-hidden rounded-2xl border border-zinc-200/90 bg-white text-zinc-900 shadow-[0_14px_38px_rgba(0,0,0,0.09)] dark:border-white/12 dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_18px_46px_rgba(0,0,0,0.5)]",
        className
      )}
    >
      {/* Top progress bar & morphing pill dots */}
      <div className="flex items-center justify-between border-b border-zinc-200/80 px-5 py-3.5 dark:border-white/10">
        <span className="font-mono text-[11.5px] font-medium tabular-nums text-zinc-500 dark:text-zinc-400">
          Step {index + 1} of {steps.length}
        </span>

        <div
          role="tablist"
          aria-label="Wizard steps"
          className="flex items-center gap-1.5"
        >
          {steps.map((s, i) => {
            const active = i === index && !completed;
            const done = i < index || completed;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Go to step ${i + 1}: ${s.title}`}
                onClick={() => goTo(i)}
                className="flex h-4 cursor-pointer items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-full"
              >
                <motion.span
                  animate={{
                    width: active ? 22 : 7,
                  }}
                  transition={
                    reduce
                      ? { duration: 0.08 }
                      : { type: "spring", stiffness: 460, damping: 30 }
                  }
                  className={cn(
                    "block h-[7px] rounded-full transition-colors",
                    active
                      ? "bg-zinc-950 dark:bg-white"
                      : done
                        ? "bg-emerald-500"
                        : "bg-zinc-300 dark:bg-zinc-700"
                  )}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Animated directional step body */}
      <div className="relative min-h-[168px] overflow-hidden px-5 py-5">
        <AnimatePresence mode="wait" initial={false} custom={direction}>
          {completed ? (
            <motion.div
              key="done"
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="flex min-h-[128px] flex-col items-center justify-center gap-2 text-center"
            >
              <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-500/15 text-emerald-500">
                <Check className="h-4.5 w-4.5 stroke-[2.5]" />
              </span>
              <div className="text-[15px] font-semibold text-zinc-950 dark:text-white">
                Workspace ready
              </div>
              <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
                All {steps.length} setup steps completed.
              </p>
            </motion.div>
          ) : (
            <motion.div
              key={activeStep.id}
              custom={direction}
              initial={
                reduce
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction * 24 }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                reduce
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction * -24 }
              }
              transition={
                reduce
                  ? { duration: 0.1 }
                  : { type: "spring", stiffness: 420, damping: 34, mass: 0.75 }
              }
            >
              <h3 className="text-[15.5px] font-semibold tracking-[-0.015em] text-zinc-950 dark:text-white">
                {activeStep.title}
              </h3>
              {activeStep.description && (
                <p className="mt-1 text-[13px] text-zinc-500 dark:text-zinc-400">
                  {activeStep.description}
                </p>
              )}
              <div className="mt-4">{activeStep.content}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer navigation */}
      <div className="flex items-center justify-between border-t border-zinc-200/80 bg-zinc-50/70 px-4 py-3 dark:border-white/10 dark:bg-white/[0.02]">
        <button
          type="button"
          disabled={isFirst && !completed}
          onClick={() => (completed ? goTo(0) : goTo(index - 1))}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl px-3 text-[13px] font-medium text-zinc-600 transition-colors hover:bg-zinc-200/60 hover:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-white/[0.07] dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {completed ? "Start over" : "Back"}
        </button>

        {!completed && (
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-xl bg-zinc-950 px-3.5 text-[13px] font-medium text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-zinc-950"
          >
            <span>{isLast ? finishLabel : "Continue"}</span>
            {isLast ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <ArrowRight className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>
    </div>
  );
}
