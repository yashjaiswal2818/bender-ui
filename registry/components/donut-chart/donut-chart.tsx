"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface DonutDatum {
  /** Name of the slice, shown in the legend and the centre. Keep it unique: it also identifies the slice when the data changes. */
  label: string;
  /** Size of the slice. Negative and non-numeric values count as 0. */
  value: number;
  /** Any CSS colour. By default the slices take colours from a built-in palette in order. */
  color?: string;
}

export interface DonutCenterContext {
  /** The slice that is highlighted, or null */
  active: DonutDatum | null;
  /** The highlighted slice's share of what is shown, as a whole percent, or null */
  share: number | null;
  /** The total of the slices that are shown */
  total: number;
  /** The `format` you gave, or the default */
  format: (n: number) => string;
}

export interface DonutChartProps {
  /** One slice per entry, clockwise from the top */
  data: DonutDatum[];
  /** Width and height of the ring in px */
  size?: number;
  /** Width of the ring in px */
  thickness?: number;
  /** Space between slices in px */
  gap?: number;
  /** Formats values for the centre, the legend and screen readers */
  format?: (n: number) => string;
  /** Small text above the total in the centre */
  centerLabel?: string;
  /** Draw the centre yourself. It receives the highlighted slice, its share and the total. */
  center?: (ctx: DonutCenterContext) => React.ReactNode;
  /** Where the legend goes, or `none` to leave it out */
  legend?: "side" | "none";
  /** Clicking a legend row hides or shows its slice, and the rest share the ring */
  toggleable?: boolean;
  /** Controlled highlight: the index of a slice, or null */
  activeIndex?: number | null;
  /** Called with the slice under the pointer, in focus or reached with the arrow keys, and null when none */
  onActiveChange?: (index: number | null) => void;
  /** Accessible name for the chart */
  label?: string;
  /** Additional classes */
  className?: string;
}

// <core>
export const PALETTE = ["#6366f1", "#10b981", "#f59e0b", "#f43f5e", "#38bdf8", "#a78bfa", "#2dd4bf", "#fb923c"];

/** Values that can be drawn: finite and not negative */
export const sanitize = (values: number[]) => values.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));

/** Whole percentages that add up to exactly 100 (largest remainder), or all zeros when there is nothing to share */
export function percentages(values: number[]) {
  const v = sanitize(values);
  const total = v.reduce((a, b) => a + b, 0);
  if (total <= 0) return v.map(() => 0);
  const exact = v.map((x) => (x / total) * 100);
  const out = exact.map(Math.floor);
  let left = 100 - out.reduce((a, b) => a + b, 0);
  const order = exact.map((x, i) => ({ i, r: x - Math.floor(x) })).sort((a, b) => b.r - a.r || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    if (v[i] > 0) {
      out[i]++;
      left--;
    }
  }
  return out;
}

/**
 * Where each slice goes on a circle of the given length: where it starts and how long it is. Slices are packed so that each is followed
 * by exactly one gap and the whole ring is used. A slice too small to see is made 2px long, and the larger slices give up that room in proportion.
 */
export function layout(values: number[], circumference: number, gap: number) {
  const v = sanitize(values);
  const total = v.reduce((a, b) => a + b, 0);
  const idx = v.map((x, i) => i).filter((i) => v[i] > 0);
  const n = idx.length;
  const len: number[] = v.map(() => 0);
  const start: number[] = v.map(() => 0);
  if (!n) return { start, len, total };
  const MIN = 2;
  let g = n > 1 ? gap : 0;
  // so many slices that they cannot each have a gap and a minimum: let the gaps shrink
  if (n * (g + MIN) > circumference) g = Math.max(0, circumference / n - MIN);
  const min = Math.min(MIN, (circumference - n * g) / n);
  const base = idx.map((i) => (v[i] / total) * circumference - g);
  let small = base.map((b) => b < min);
  for (let again = true; again; ) {
    again = false;
    const deficit = base.reduce((a, b, k) => a + (small[k] ? min - b : 0), 0);
    const large = base.reduce((a, b, k) => a + (small[k] ? 0 : b), 0);
    const scale = large > 0 ? Math.max(0, large - deficit) / large : 0;
    base.forEach((b, k) => {
      if (!small[k] && b * scale < min) {
        small[k] = true;
        again = true;
      }
    });
    if (!again) idx.forEach((i, k) => (len[i] = small[k] ? min : base[k] * scale));
  }
  let at = 0;
  for (const i of idx) {
    start[i] = at + g / 2;
    at += len[i] + g;
  }
  return { start, len, total };
}
// </core>

const defaultFormat = (n: number) => n.toLocaleString("en-US");

function Counter({ value, format, instant }: { value: number; format: (n: number) => string; instant: boolean }) {
  const mv = useMotionValue(value);
  const [text, setText] = useState(() => format(value));
  const fmt = useRef(format);
  fmt.current = format;
  useEffect(() => {
    const stop = mv.on("change", (v) => setText(fmt.current(v)));
    return stop;
  }, [mv]);
  useEffect(() => {
    if (instant) {
      mv.set(value);
      setText(fmt.current(value));
      return;
    }
    const c = animate(mv, value, { duration: 0.7, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [value, instant, mv]);
  return <>{text}</>;
}

export function DonutChart({
  data,
  size = 240,
  thickness = 28,
  gap = 4,
  format = defaultFormat,
  centerLabel = "Total",
  center,
  legend = "side",
  toggleable = true,
  activeIndex,
  onActiveChange,
  label = "Share by category",
  className,
}: DonutChartProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [inner, setInner] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  const active = activeIndex !== undefined ? activeIndex : inner;
  const setActive = (i: number | null) => {
    if (activeIndex === undefined) setInner(i);
    onActiveChange?.(i);
  };

  const r = (size - thickness) / 2 - 8; // room for the highlighted slice to grow
  const c = size / 2;
  const circ = 2 * Math.PI * r;
  const shownValues = data.map((d) => (hidden.has(d.label) ? 0 : d.value));
  const { start, len, total } = useMemo(() => layout(shownValues, circ, gap), [shownValues.join("|"), circ, gap]); // eslint-disable-line react-hooks/exhaustive-deps
  const pct = useMemo(() => percentages(shownValues), [shownValues.join("|")]); // eslint-disable-line react-hooks/exhaustive-deps
  const colorOf = (d: DonutDatum, i: number) => d.color ?? PALETTE[i % PALETTE.length];

  const visibleIdx = data.map((_, i) => i).filter((i) => !hidden.has(data[i].label) && Number.isFinite(data[i].value) && data[i].value > 0);
  const activeDatum = active !== null && active >= 0 && active < data.length && len[active] > 0 ? data[active] : null;
  const share = activeDatum ? pct[active as number] : null;
  const ctx: DonutCenterContext = { active: activeDatum, share, total, format };

  const toggle = (label: string) =>
    setHidden((h) => {
      const next = new Set(h);
      if (!next.delete(label)) next.add(label);
      return next;
    });

  const onKey = (e: React.KeyboardEvent) => {
    if (!visibleIdx.length) return;
    const at = active !== null ? visibleIdx.indexOf(active) : -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      setActive(visibleIdx[(at + 1) % visibleIdx.length]);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive(visibleIdx[(at - 1 + visibleIdx.length) % visibleIdx.length]);
    } else if (e.key === "Home") {
      e.preventDefault();
      setActive(visibleIdx[0]);
    } else if (e.key === "End") {
      e.preventDefault();
      setActive(visibleIdx[visibleIdx.length - 1]);
    } else if (e.key === "Escape") setActive(null);
  };

  const empty = total <= 0;
  const summary = data
    .map(
      (d, i) =>
        `${d.label}: ${format(Math.max(0, Number.isFinite(d.value) ? d.value : 0))}${hidden.has(d.label) ? ", hidden" : `, ${pct[i]} percent`}`,
    )
    .join("; ");

  return (
    <div className={cn("flex flex-wrap items-center gap-x-8 gap-y-5", className)}>
      <div
        role="group"
        aria-label={label}
        aria-describedby={`${uid}-summary`}
        tabIndex={0}
        onKeyDown={onKey}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setActive(null);
        }}
        className="relative shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:ring-offset-4 focus-visible:ring-offset-transparent"
        style={{ width: size, height: size }}
      >
        <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden onPointerLeave={() => setActive(null)}>
          <circle cx={c} cy={c} r={r} fill="none" strokeWidth={thickness} className="stroke-zinc-200/80 dark:stroke-white/[0.06]" />
          <g transform={`rotate(-90 ${c} ${c})`}>
            {data.map((d, i) => {
              const l = ready ? len[i] : 0;
              const dimmed = active !== null && active !== i;
              return (
                <motion.circle
                  key={d.label}
                  data-slice={d.label}
                  cx={c}
                  cy={c}
                  r={r}
                  fill="none"
                  stroke={colorOf(d, i)}
                  initial={false}
                  animate={{
                    strokeDasharray: `${l} ${circ - l}`,
                    strokeDashoffset: -(ready ? start[i] : 0),
                    strokeWidth: len[i] > 0 && active === i ? thickness + 8 : thickness,
                    opacity: l <= 0 ? 0 : dimmed ? 0.4 : 1,
                  }}
                  transition={
                    reduce
                      ? { duration: 0 }
                      : {
                          type: "spring",
                          stiffness: 140,
                          damping: 22,
                          opacity: { duration: 0.2 },
                          strokeWidth: { type: "spring", stiffness: 420, damping: 30 },
                        }
                  }
                  style={{ pointerEvents: len[i] > 0 ? "stroke" : "none", cursor: "default" }}
                  onPointerEnter={() => setActive(i)}
                />
              );
            })}
          </g>
        </svg>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
          style={{ padding: thickness + 16 }}
        >
          {center ? (
            center(ctx)
          ) : empty ? (
            <span className="text-[13px] text-zinc-500 dark:text-zinc-400">No data</span>
          ) : (
            <>
              <span data-donut-caption className="max-w-full truncate text-[12px] text-zinc-500 dark:text-zinc-400">
                {activeDatum ? activeDatum.label : centerLabel}
              </span>
              <span
                data-donut-value
                className="mt-0.5 font-display text-[28px] font-semibold leading-none tracking-[-0.03em] text-zinc-900 tabular-nums dark:text-zinc-50"
              >
                {activeDatum ? format(activeDatum.value) : <Counter value={total} format={format} instant={reduce} />}
              </span>
              <span data-donut-share className="mt-1.5 h-4 text-[12px] font-medium tabular-nums text-zinc-500 dark:text-zinc-400">
                {share !== null ? `${share}%` : ""}
              </span>
            </>
          )}
        </div>
      </div>

      <p id={`${uid}-summary`} className="sr-only">
        {summary}
      </p>

      {legend === "side" ? (
        <ul className="flex min-w-[210px] flex-1 flex-col gap-0.5" aria-label={`${label}, legend`}>
          {data.map((d, i) => {
            const off = hidden.has(d.label);
            const Row = toggleable ? "button" : "div";
            return (
              <li key={d.label}>
                <Row
                  {...(toggleable ? { type: "button" as const, "aria-pressed": !off, onClick: () => toggle(d.label) } : {})}
                  data-legend={d.label}
                  onPointerEnter={() => !off && setActive(i)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => !off && setActive(i)}
                  onBlur={() => setActive(null)}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-lg px-2.5 py-1.5 text-left text-[13.5px] outline-none transition-colors",
                    toggleable && "cursor-pointer hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-indigo-400/70 dark:hover:bg-white/[0.05]",
                    active === i && !off && "bg-zinc-100 dark:bg-white/[0.06]",
                    off && "opacity-50",
                  )}
                >
                  <span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: colorOf(d, i) }} />
                  <span className={cn("min-w-0 flex-1 truncate text-zinc-700 dark:text-zinc-200", off && "line-through")}>{d.label}</span>
                  <span className="font-mono text-[12.5px] tabular-nums text-zinc-500 dark:text-zinc-400">
                    {format(Math.max(0, Number.isFinite(d.value) ? d.value : 0))}
                  </span>
                  <span data-legend-pct className="w-9 text-right font-mono text-[12px] tabular-nums text-zinc-400 dark:text-zinc-500">
                    {off ? "–" : `${pct[i]}%`}
                  </span>
                </Row>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
