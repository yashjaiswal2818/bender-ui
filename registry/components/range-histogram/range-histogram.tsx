"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { cn } from "@/lib/utils";

export interface RangeHistogramProps {
  /** Raw values (e.g. every listing's price). The histogram is built from these. */
  data: number[];
  min: number;
  max: number;
  /** Step for keyboard moves and rounding. Default 1. */
  step?: number;
  /** Selected range (controlled). */
  value?: [number, number];
  /** Initial range (uncontrolled). Defaults to the full range. */
  defaultValue?: [number, number];
  onChange?: (value: [number, number]) => void;
  /** Number of histogram bars. Default 36. */
  bins?: number;
  /** Formats a value for the fields and screen readers. */
  format?: (n: number) => string;
  /** Labels for the two fields. */
  labels?: [string, string];
  /** Accent colour for the selected bars and thumbs. */
  accent?: string;
  className?: string;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function Field({
  label,
  value,
  format,
  onCommit,
}: {
  label: string;
  value: number;
  format: (n: number) => string;
  onCommit: (n: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const n = Number(draft.replace(/[^\d.-]/g, ""));
    if (Number.isFinite(n) && draft.trim() !== "") onCommit(n);
    setDraft(null);
  };
  return (
    <label className="flex min-w-0 flex-1 flex-col rounded-xl px-3.5 py-2 ring-1 ring-stone-900/10 transition-shadow focus-within:ring-2 focus-within:ring-[var(--accent)] dark:ring-white/10">
      <span className="text-[11px] text-stone-500 dark:text-stone-400">{label}</span>
      <input
        inputMode="numeric"
        value={draft ?? format(value)}
        onFocus={(e) => {
          setDraft(String(value));
          requestAnimationFrame(() => e.target.select());
        }}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") (e.target as HTMLInputElement).blur();
          if (e.key === "Escape") {
            setDraft(null);
            (e.target as HTMLInputElement).blur();
          }
        }}
        className="w-full bg-transparent text-[15px] font-medium tabular-nums text-stone-900 outline-none dark:text-stone-100"
      />
    </label>
  );
}

/**
 * A range filter with the shape of the data drawn above it, like the price filter on a
 * booking site. Bars inside the range take the accent so you can see how much you are
 * including; drag either thumb, click the track to move the nearer one, or type exact
 * values in the fields below. Thumbs never cross, and both work from the keyboard
 * (arrows, Page Up/Down, Home/End).
 */
export function RangeHistogram({
  data,
  min,
  max,
  step = 1,
  value,
  defaultValue,
  onChange,
  bins = 36,
  format = (n) => n.toLocaleString(),
  labels = ["Minimum", "Maximum"],
  accent = "#b4412c",
  className,
}: RangeHistogramProps) {
  const reduce = useReducedMotion();
  const [inner, setInner] = useState<[number, number]>(defaultValue ?? [min, max]);
  const range = value ?? inner;
  const track = useRef<HTMLDivElement>(null);
  const dragging = useRef<0 | 1 | null>(null);
  const span = max - min || 1;
  const pLo = useMotionValue(((range[0] - min) / span) * 100);
  const pHi = useMotionValue(((range[1] - min) / span) * 100);
  const left = useTransform(pLo, (v) => `${v}%`);
  const right = useTransform(pHi, (v) => `${v}%`);
  const fillW = useTransform([pLo, pHi], ([a, b]: number[]) => `${b - a}%`);

  // Follow outside changes to a controlled value (e.g. a Reset button) without fighting an animation in flight.
  useEffect(() => {
    const a = ((range[0] - min) / span) * 100;
    const b = ((range[1] - min) / span) * 100;
    if (!pLo.isAnimating() && Math.abs(pLo.get() - a) > 0.01) pLo.set(a);
    if (!pHi.isAnimating() && Math.abs(pHi.get() - b) > 0.01) pHi.set(b);
  }, [range, min, span, pLo, pHi]);

  const counts = useMemo(() => {
    const c = new Array(bins).fill(0);
    for (const v of data) {
      if (v < min || v > max) continue;
      c[Math.min(bins - 1, Math.floor(((v - min) / span) * bins))]++;
    }
    return c;
  }, [data, bins, min, max, span]);
  const peak = Math.max(1, ...counts);

  const snap = (v: number) => clamp(Math.round((v - min) / step) * step + min, min, max);

  const set = (next: [number, number], animated = false) => {
    const opts = animated && !reduce ? ({ type: "spring", bounce: 0.15, visualDuration: 0.3 } as const) : { duration: 0 };
    animate(pLo, ((next[0] - min) / span) * 100, opts);
    animate(pHi, ((next[1] - min) / span) * 100, opts);
    if (value === undefined) setInner(next);
    onChange?.(next);
  };

  const fromX = (clientX: number) => {
    const r = track.current!.getBoundingClientRect();
    return snap(min + clamp((clientX - r.left) / r.width, 0, 1) * span);
  };

  const move = (which: 0 | 1, v: number, animated = false) => {
    const next: [number, number] = which === 0 ? [clamp(v, min, range[1] - step), range[1]] : [range[0], clamp(v, range[0] + step, max)];
    set(next, animated);
  };

  const keys = (which: 0 | 1) => (e: React.KeyboardEvent) => {
    const big = Math.max(step, Math.round(span / 10 / step) * step);
    const cur = range[which];
    const map: Record<string, number> = {
      ArrowRight: cur + step,
      ArrowUp: cur + step,
      ArrowLeft: cur - step,
      ArrowDown: cur - step,
      PageUp: cur + big,
      PageDown: cur - big,
      Home: min,
      End: max,
    };
    if (!(e.key in map)) return;
    e.preventDefault();
    move(which, map[e.key]);
  };

  const lo = (range[0] - min) / span;
  const hi = (range[1] - min) / span;

  const thumb = (which: 0 | 1) => (
    <motion.div
      role="slider"
      tabIndex={0}
      aria-label={labels[which]}
      aria-valuemin={which === 0 ? min : range[0] + step}
      aria-valuemax={which === 0 ? range[1] - step : max}
      aria-valuenow={range[which]}
      aria-valuetext={format(range[which])}
      onKeyDown={keys(which)}
      onPointerDown={(e) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        dragging.current = which;
      }}
      onPointerMove={(e) => dragging.current === which && move(which, fromX(e.clientX))}
      onPointerUp={() => (dragging.current = null)}
      whileTap={reduce ? undefined : { scale: 1.12 }}
      style={{ left: which === 0 ? left : right, zIndex: which === 0 && lo > 0.9 ? 3 : 2 }}
      className="absolute top-1/2 grid h-6 w-6 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none place-items-center rounded-full bg-white shadow-[0_0_0_1px_rgba(28,25,23,0.12),0_2px_6px_rgba(28,25,23,0.18)] outline-none focus-visible:shadow-[0_0_0_2px_var(--accent),0_2px_6px_rgba(28,25,23,0.18)] active:cursor-grabbing dark:bg-stone-100"
    >
      <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
    </motion.div>
  );

  return (
    <div style={{ "--accent": accent } as React.CSSProperties} className={cn("w-full select-none", className)}>
      <div aria-hidden className="flex h-16 items-end gap-[2px] px-3">
        {counts.map((c, i) => {
          const mid = (i + 0.5) / bins;
          const inside = mid >= lo && mid <= hi;
          return (
            <span
              key={i}
              className={cn(
                "flex-1 rounded-t-[2px] transition-colors duration-200",
                inside ? "bg-[var(--accent)]" : "bg-stone-300 dark:bg-stone-700",
              )}
              style={{ height: `${Math.max(4, (c / peak) * 100)}%`, opacity: inside ? 0.9 : 1 }}
            />
          );
        })}
      </div>

      <div
        ref={track}
        onPointerDown={(e) => {
          const v = fromX(e.clientX);
          const which: 0 | 1 = Math.abs(v - range[0]) <= Math.abs(v - range[1]) ? 0 : 1;
          move(which, v, true);
        }}
        className="relative mx-3 mt-2 h-6 cursor-pointer touch-none"
      >
        <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-stone-200 dark:bg-stone-700" />
        <motion.div style={{ left, width: fillW }} className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-[var(--accent)]" />
        {thumb(0)}
        {thumb(1)}
      </div>

      <div className="mt-4 flex items-center gap-3">
        <Field label={labels[0]} value={range[0]} format={format} onCommit={(n) => move(0, snap(n), true)} />
        <span className="h-px w-3 shrink-0 bg-stone-300 dark:bg-stone-600" />
        <Field label={labels[1]} value={range[1]} format={format} onCommit={(n) => move(1, snap(n), true)} />
      </div>
    </div>
  );
}
