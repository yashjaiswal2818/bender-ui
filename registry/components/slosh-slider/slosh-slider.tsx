"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { cn } from "@/lib/utils";

export interface SloshSliderProps {
  /** Controlled numeric value */
  value?: number;
  /** Default value when uncontrolled */
  defaultValue?: number;
  /** Called whenever the value changes */
  onValueChange?: (value: number) => void;
  /** Minimum value */
  min?: number;
  /** Maximum value */
  max?: number;
  /** Step increment */
  step?: number;
  /** Label shown on the left side of the track */
  label?: string;
  /** Optional leading icon rendered beside the label */
  icon?: ReactNode;
  /** Custom value formatter for the readout and floating pill */
  formatValue?: (value: number) => string;
  /** Show a velocity-tilted floating value badge while dragging */
  showFloatingPill?: boolean;
  /** Enable synthesized Web Audio tactile step ticks */
  sound?: boolean;
  /** Disable interaction */
  disabled?: boolean;
  /** Additional CSS classes on the outer container */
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

/** Diminishing rubber-band resistance for overdrag past track edges. */
function rubberBand(overshootPx: number, maxStretch = 22) {
  const sign = overshootPx < 0 ? -1 : 1;
  const abs = Math.abs(overshootPx);
  return sign * (maxStretch * (1 - Math.exp(-abs / 72)));
}

function playDetent(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  freq: number,
  gainPeak = 0.12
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
    osc.frequency.exponentialRampToValueAtTime(freq * 0.7, now + 0.018);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.025);
  } catch {
    // AudioContext unavailable
  }
}

export function SloshSlider({
  value: controlledValue,
  defaultValue = 50,
  onValueChange,
  min = 0,
  max = 100,
  step = 1,
  label = "Level",
  icon,
  formatValue,
  showFloatingPill = true,
  sound = true,
  disabled = false,
  className,
}: SloshSliderProps) {
  const reduce = useReducedMotion();
  const trackRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const draggingRef = useRef(false);
  const lastSoundBucketRef = useRef<number>(-1);

  const [internalValue, setInternalValue] = useState(() =>
    quantize(defaultValue, min, max, step)
  );
  const [dragging, setDragging] = useState(false);

  const currentValue =
    controlledValue !== undefined
      ? quantize(controlledValue, min, max, step)
      : internalValue;

  const ratio = max > min ? clamp((currentValue - min) / (max - min), 0, 1) : 0;

  // Smooth spring-driven fill ratio (0..100)
  const rawPct = useMotionValue(ratio * 100);
  const smoothPct = useSpring(rawPct, {
    stiffness: reduce ? 900 : 520,
    damping: reduce ? 60 : 38,
    mass: 0.55,
  });

  // Velocity-tilted floating pill
  const pctVelocity = useVelocity(smoothPct);
  const rawTilt = useTransform(pctVelocity, [-260, 0, 260], [16, 0, -16]);
  const pillTilt = useSpring(rawTilt, {
    stiffness: 340,
    damping: 22,
  });

  // Overdrag rubber-band stretch
  const rawOverdrag = useMotionValue(0);
  const overdrag = useSpring(rawOverdrag, {
    stiffness: reduce ? 900 : 420,
    damping: reduce ? 60 : 24,
  });

  const trackScaleX = useTransform(overdrag, (o) =>
    reduce ? 1 : 1 + Math.abs(o) * 0.0032
  );
  const trackScaleY = useTransform(overdrag, (o) =>
    reduce ? 1 : 1 - Math.abs(o) * 0.0022
  );
  const trackX = useTransform(overdrag, (o) => (reduce ? 0 : o * 0.55));
  const originX = useTransform(overdrag, (o) => (o < 0 ? 1 : 0));

  useEffect(() => {
    rawPct.set(ratio * 100);
  }, [ratio, rawPct]);

  const clipRight = useTransform(smoothPct, (p) => Math.max(0, 100 - p));
  const clipPath = useMotionTemplate`inset(0 ${clipRight}% 0 0)`;
  const pillLeft = useMotionTemplate`${smoothPct}%`;

  const commitValue = useCallback(
    (next: number) => {
      const q = quantize(next, min, max, step);
      if (q !== currentValue) {
        setInternalValue(q);
        onValueChange?.(q);

        const bucket = Math.round(((q - min) / Math.max(0.0001, max - min)) * 20);
        if (sound && bucket !== lastSoundBucketRef.current) {
          lastSoundBucketRef.current = bucket;
          const pitch = 320 + (bucket / 20) * 340;
          playDetent(audioRef, pitch, 0.12);
        }
      }
    },
    [currentValue, max, min, onValueChange, sound, step]
  );

  const updateFromPointer = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const px = clientX - rect.left;

      if (px < 0) {
        rawOverdrag.set(rubberBand(px));
        commitValue(min);
      } else if (px > rect.width) {
        rawOverdrag.set(rubberBand(px - rect.width));
        commitValue(max);
      } else {
        rawOverdrag.set(0);
        const pct = px / rect.width;
        commitValue(min + pct * (max - min));
      }
    },
    [commitValue, max, min, rawOverdrag]
  );

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    setDragging(true);
    updateFromPointer(e.clientX);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current || disabled) return;
    updateFromPointer(e.clientX);
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    draggingRef.current = false;
    setDragging(false);
    rawOverdrag.set(0);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const coarse = e.shiftKey ? step * 10 : step;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      commitValue(currentValue + coarse);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      commitValue(currentValue - coarse);
    } else if (e.key === "Home") {
      e.preventDefault();
      commitValue(min);
    } else if (e.key === "End") {
      e.preventDefault();
      commitValue(max);
    }
  };

  const displayText = formatValue
    ? formatValue(currentValue)
    : `${currentValue}`;

  const rowContent = (
    <div className="flex w-full items-center justify-between gap-3 px-4">
      <span className="inline-flex min-w-0 items-center gap-2 text-[13.5px] font-medium tracking-[-0.01em]">
        {icon && <span className="shrink-0">{icon}</span>}
        <span className="truncate">{label}</span>
      </span>
      <span className="shrink-0 font-mono text-[13px] font-medium tabular-nums">
        {displayText}
      </span>
    </div>
  );

  return (
    <div className={cn("relative w-full max-w-[360px] pt-2", className)}>
      {/* Velocity-tilted floating pill */}
      <AnimatePresence>
        {showFloatingPill && dragging && (
          <motion.div
            aria-hidden="true"
            initial={reduce ? { opacity: 1 } : { opacity: 0, y: 6, scale: 0.88 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.9 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            style={{
              left: pillLeft,
              rotate: reduce ? 0 : pillTilt,
              x: "-50%",
            }}
            className="pointer-events-none absolute -top-9 z-20 rounded-lg border border-zinc-200/80 bg-zinc-950 px-2.5 py-1 font-mono text-[11.5px] font-semibold tabular-nums text-white shadow-sm dark:border-zinc-700/80 dark:bg-white dark:text-zinc-950"
          >
            {displayText}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Elastic overdrag track container */}
      <motion.div
        ref={trackRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={currentValue}
        aria-valuetext={displayText}
        aria-disabled={disabled}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        style={{
          scaleX: trackScaleX,
          scaleY: trackScaleY,
          x: trackX,
          originX,
        }}
        className={cn(
          "relative flex h-[52px] w-full touch-none select-none items-center overflow-hidden rounded-2xl border border-zinc-200/90 bg-zinc-100 text-zinc-700 shadow-[inset_0_1px_2px_rgba(0,0,0,0.05)] transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:border-white/12 dark:bg-zinc-900 dark:text-zinc-300 dark:focus-visible:ring-white/40",
          dragging ? "cursor-grabbing" : "cursor-grab",
          disabled && "pointer-events-none opacity-50"
        )}
      >
        {/* Subtle milestone tick marks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 bottom-1.5 flex justify-between opacity-25"
        >
          {[0, 1, 2, 3, 4].map((tick) => (
            <span
              key={tick}
              className="h-1 w-[1px] rounded-full bg-current"
            />
          ))}
        </div>

        {/* Base layer */}
        <div className="relative z-0 w-full">{rowContent}</div>

        {/* Clipped high-contrast fill layer */}
        <motion.div
          aria-hidden="true"
          style={{ clipPath }}
          className="pointer-events-none absolute inset-0 z-10 flex items-center bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
        >
          {rowContent}
        </motion.div>

        {/* Crisp edge indicator bar */}
        <motion.div
          aria-hidden="true"
          style={{ left: pillLeft }}
          className={cn(
            "pointer-events-none absolute top-1/2 z-20 h-6 w-[3px] -translate-x-2 -translate-y-1/2 rounded-full bg-white/75 transition-opacity dark:bg-zinc-950/75",
            ratio < 0.05 ? "opacity-0" : "opacity-100"
          )}
        />
      </motion.div>
    </div>
  );
}
