"use client";

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { cn } from "@/lib/utils";

export interface ScrubRulerProps {
  /** Controlled numeric value */
  value?: number;
  /** Default numeric value when uncontrolled */
  defaultValue?: number;
  /** Called whenever the value changes */
  onValueChange?: (value: number) => void;
  /** Minimum value */
  min?: number;
  /** Maximum value */
  max?: number;
  /** Increment per tick mark */
  step?: number;
  /** Number of ticks between major tall marks */
  majorEvery?: number;
  /** Pixel spacing between adjacent tick marks */
  tickSpacing?: number;
  /** Optional unit label (e.g. "°", "EV", "BPM") */
  unit?: string;
  /** Top label shown above the readout */
  label?: string;
  /** Custom readout formatter */
  formatValue?: (value: number) => string;
  /** Enable synthesized Web Audio mechanical watch detents */
  sound?: boolean;
  /** Additional CSS classes */
  className?: string;
}

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

function quantize(v: number, min: number, max: number, step: number) {
  const stepped = Math.round((v - min) / step) * step + min;
  const decimals = (step.toString().split(".")[1] || "").length;
  return Number(clamp(stepped, min, max).toFixed(decimals));
}

function playWatchTick(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  major: boolean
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
    const freq = major ? 920 : 640;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 0.015);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(major ? 0.14 : 0.08, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.022);
  } catch {
    // AudioContext unavailable
  }
}

export function ScrubRuler({
  value: controlledValue,
  defaultValue = 0,
  onValueChange,
  min = -45,
  max = 45,
  step = 1,
  majorEvery = 5,
  tickSpacing = 12,
  unit = "°",
  label = "Rotation",
  formatValue,
  sound = true,
  className,
}: ScrubRulerProps) {
  const reduce = Boolean(useReducedMotion());
  const audioRef = useRef<AudioContext | null>(null);
  const dragRef = useRef<{ startX: number; startVal: number } | null>(null);

  const [internalValue, setInternalValue] = useState(() =>
    quantize(defaultValue, min, max, step)
  );
  const [dragging, setDragging] = useState(false);

  const currentValue =
    controlledValue !== undefined
      ? quantize(controlledValue, min, max, step)
      : internalValue;

  const totalSteps = Math.max(1, Math.round((max - min) / step));
  const stepIndex = Math.round((currentValue - min) / step);

  // Horizontal offset so the active tick aligns dead-center under the needle
  const targetX = -stepIndex * tickSpacing;
  const rawX = useMotionValue(targetX);
  const smoothX = useSpring(rawX, {
    stiffness: reduce ? 900 : 540,
    damping: reduce ? 60 : 40,
    mass: 0.45,
  });

  useEffect(() => {
    rawX.set(targetX);
  }, [rawX, targetX]);

  const ticks = useMemo(
    () => Array.from({ length: totalSteps + 1 }, (_, i) => i),
    [totalSteps]
  );

  const commit = useCallback(
    (next: number) => {
      const q = quantize(next, min, max, step);
      if (q !== currentValue) {
        setInternalValue(q);
        onValueChange?.(q);
        if (sound) {
          const idx = Math.round((q - min) / step);
          playWatchTick(audioRef, idx % majorEvery === 0);
        }
      }
    },
    [currentValue, majorEvery, max, min, onValueChange, sound, step]
  );

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragRef.current = { startX: e.clientX, startVal: currentValue };
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    // Dragging left increases value (like scrubbing a physical dial)
    const deltaSteps = -dx / tickSpacing;
    commit(dragRef.current.startVal + deltaSteps * step);
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
    setDragging(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const mult = e.shiftKey ? majorEvery : 1;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      commit(currentValue + step * mult);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      commit(currentValue - step * mult);
    } else if (e.key === "Home") {
      e.preventDefault();
      commit(min);
    } else if (e.key === "End") {
      e.preventDefault();
      commit(max);
    }
  };

  const readout = formatValue
    ? formatValue(currentValue)
    : `${currentValue}${unit}`;

  return (
    <div
      className={cn(
        "flex w-full max-w-[380px] select-none flex-col items-center gap-3",
        className
      )}
    >
      {/* Live readout */}
      <div className="text-center">
        <div className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-zinc-500 dark:text-zinc-400">
          {label}
        </div>
        <div className="mt-0.5 font-mono text-[24px] font-semibold tracking-tight tabular-nums text-zinc-950 dark:text-white">
          {readout}
        </div>
      </div>

      {/* Scrubbable tick-mark rail */}
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={currentValue}
        aria-valuetext={readout}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={() => commit(defaultValue)}
        onKeyDown={handleKeyDown}
        className={cn(
          "relative flex h-[74px] w-full touch-none items-center overflow-hidden rounded-2xl border border-zinc-200/90 bg-zinc-100 shadow-[inset_0_1px_2px_rgba(0,0,0,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-white/12 dark:bg-zinc-900 dark:shadow-[inset_0_1px_4px_rgba(0,0,0,0.5)]",
          dragging ? "cursor-grabbing" : "cursor-grab"
        )}
      >
        {/* Fixed center indicator needle */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-2.5 bottom-2.5 left-1/2 z-20 w-[2px] -translate-x-1/2 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.65)] dark:bg-amber-400"
        />

        {/* Edge-faded tick track */}
        <div
          aria-hidden="true"
          className="pointer-events-none relative h-full w-full [mask-image:linear-gradient(90deg,transparent,#000_18%,#000_82%,transparent)]"
        >
          <motion.div
            style={{ x: smoothX }}
            className="absolute top-0 bottom-0 left-1/2 flex items-center"
          >
            {ticks.map((i) => {
              const isMajor = i % majorEvery === 0;
              const isActive = i === stepIndex;
              return (
                <span
                  key={i}
                  style={{ left: i * tickSpacing }}
                  className={cn(
                    "absolute -translate-x-1/2 rounded-full transition-colors",
                    isMajor ? "h-7 w-[1.5px]" : "h-3.5 w-[1px]",
                    isActive
                      ? "bg-amber-500 dark:bg-amber-400"
                      : isMajor
                        ? "bg-zinc-500 dark:bg-zinc-400"
                        : "bg-zinc-300 dark:bg-zinc-700"
                  )}
                />
              );
            })}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
