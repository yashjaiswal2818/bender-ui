"use client";

import React, { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MagneticSelectOption {
  /** Unique option identifier */
  id: string;
  /** Visible chip label */
  label: string;
}

export interface MagneticSelectProps {
  /** Available chip options */
  options: MagneticSelectOption[];
  /** Controlled selected option ids */
  value?: string[];
  /** Initial selected option ids when uncontrolled */
  defaultValue?: string[];
  /** Called whenever selection changes */
  onValueChange?: (ids: string[]) => void;
  /** Allow selecting multiple chips simultaneously */
  multiple?: boolean;
  /** Enable synthesized Web Audio tactile clicks */
  sound?: boolean;
  /** Accessible group label */
  ariaLabel?: string;
  /** Additional CSS classes */
  className?: string;
}

function playChipTick(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  selected: boolean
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
    const f = selected ? 580 : 390;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.75, now + 0.025);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.032);
  } catch {
    // AudioContext unavailable
  }
}

export function MagneticSelect({
  options,
  value: controlledValue,
  defaultValue = [],
  onValueChange,
  multiple = true,
  sound = true,
  ariaLabel = "Select options",
  className,
}: MagneticSelectProps) {
  const reduce = Boolean(useReducedMotion());
  const audioRef = useRef<AudioContext | null>(null);

  const [internalValue, setInternalValue] = useState<string[]>(defaultValue);
  const [pressedIdx, setPressedIdx] = useState<number | null>(null);

  const selected = controlledValue ?? internalValue;

  const toggle = (id: string) => {
    const isSelected = selected.includes(id);
    let next: string[];
    if (multiple) {
      next = isSelected
        ? selected.filter((item) => item !== id)
        : [...selected, id];
    } else {
      next = isSelected ? [] : [id];
    }
    setInternalValue(next);
    onValueChange?.(next);
    if (sound) playChipTick(audioRef, !isSelected);
  };

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={cn(
        "flex max-w-[440px] flex-wrap items-center justify-center gap-2",
        className
      )}
    >
      {options.map((opt, idx) => {
        const isSelected = selected.includes(opt.id);
        const isPressed = pressedIdx === idx;
        const neighborPush =
          pressedIdx === null || isPressed || reduce
            ? 0
            : idx === pressedIdx - 1
              ? -4
              : idx === pressedIdx + 1
                ? 4
                : 0;

        return (
          <motion.button
            key={opt.id}
            layout
            type="button"
            aria-pressed={isSelected}
            onPointerDown={() => setPressedIdx(idx)}
            onPointerUp={() => setPressedIdx(null)}
            onPointerLeave={() => setPressedIdx(null)}
            onPointerCancel={() => setPressedIdx(null)}
            onClick={() => toggle(opt.id)}
            animate={{
              scale: !reduce && isPressed ? 1.07 : 1,
              x: neighborPush,
            }}
            transition={
              reduce
                ? { duration: 0.08 }
                : { type: "spring", stiffness: 480, damping: 28, mass: 0.7 }
            }
            className={cn(
              "inline-flex h-9 cursor-pointer select-none items-center overflow-hidden rounded-full border px-3.5 text-[13px] font-medium tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400",
              isSelected
                ? "border-zinc-950 bg-zinc-950 text-white shadow-[0_4px_14px_rgba(0,0,0,0.16)] dark:border-white dark:bg-white dark:text-zinc-950"
                : "border-zinc-200/90 bg-white text-zinc-700 hover:border-zinc-300 hover:text-zinc-950 dark:border-white/12 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-white/24 dark:hover:text-white"
            )}
          >
            <AnimatePresence initial={false}>
              {isSelected && (
                <motion.span
                  key="check"
                  initial={reduce ? { opacity: 0 } : { width: 0, opacity: 0, scale: 0.5 }}
                  animate={reduce ? { opacity: 1 } : { width: 18, opacity: 1, scale: 1 }}
                  exit={reduce ? { opacity: 0 } : { width: 0, opacity: 0, scale: 0.5 }}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                  className="inline-flex shrink-0 items-center overflow-hidden"
                >
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                </motion.span>
              )}
            </AnimatePresence>
            <span>{opt.label}</span>
          </motion.button>
        );
      })}
    </div>
  );
}
