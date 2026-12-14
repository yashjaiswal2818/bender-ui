"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BarDatum {
  /** X-axis label, also named in the tooltip */
  label: string;
  /** Height of the bar */
  value: number;
  /** The same slot in the previous period: drawn as a thin marker and turned into a change figure in the tooltip */
  previous?: number;
}

export interface BarChartProps {
  /** One bar per entry, left to right */
  data: BarDatum[];
  /** Plot height in px */
  height?: number;
  /** Formats values for the axis, the tooltip and screen readers */
  format?: (v: number) => string;
  /** Bar that stays lit while nothing is hovered: an index, `"peak"` for the tallest, or `-1` for none */
  highlight?: number | "peak";
  /** Draw the average as a dashed line */
  showAverage?: boolean;
  /** Called with the bar under the pointer or reached with the arrow keys, and `null` when it is left */
  onActiveChange?: (index: number | null) => void;
  /** Accessible summary of what the chart shows */
  label?: string;
  /** Additional classes */
  className?: string;
}

const GUTTER = 46; // px kept free on the left for the value axis
const TOP = 46; // px kept free above the plot so the tooltip never clips
const TIP_W = 176;
const TIP_H = 30;

/** The smallest top for the axis that splits into four round steps, so the bars fill the plot. */
function niceMax(v: number) {
  if (v <= 0) return 1;
  const exp = Math.floor(Math.log10(v / 4));
  for (const e of [exp, exp + 1]) {
    for (const s of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) {
      const m = 4 * s * Math.pow(10, e);
      if (m >= v * 1.0001) return m;
    }
  }
  return v;
}

export function BarChart({
  data,
  height = 240,
  format = (v) => v.toLocaleString(),
  highlight = "peak",
  showAverage = false,
  onActiveChange,
  label = "Bar chart",
  className,
}: BarChartProps) {
  const reduce = Boolean(useReducedMotion());
  const plotRef = useRef<HTMLDivElement>(null);
  const [plotW, setPlotW] = useState(600);
  const [active, setActiveState] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [settled, setSettled] = useState(false);
  const n = data.length;

  useEffect(() => {
    const el = plotRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setPlotW(el.clientWidth));
    ro.observe(el);
    setPlotW(el.clientWidth);
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setRevealed(true);
          io.disconnect();
        }
      },
      { threshold: 0.3 }
    );
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, [n > 0]);

  // The stagger belongs to the first reveal only; after that, bars just follow the data.
  useEffect(() => {
    if (!revealed) return;
    const t = setTimeout(() => setSettled(true), n * 35 + 900);
    return () => clearTimeout(t);
  }, [revealed, n]);

  if (n === 0) return null;

  const setActive = (i: number | null) => {
    if (i === active) return;
    setActiveState(i);
    onActiveChange?.(i);
  };

  const max = niceMax(Math.max(1, ...data.flatMap((d) => [d.value, d.previous ?? 0])));
  const peak = data.reduce((best, d, i) => (d.value > data[best].value ? i : best), 0);
  const resting = highlight === "peak" ? peak : highlight;
  const lit = active ?? (resting >= 0 && resting < n ? resting : null);
  const avg = data.reduce((a, d) => a + d.value, 0) / n;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  const colW = plotW / n;

  const pick = (clientX: number) => {
    const r = plotRef.current!.getBoundingClientRect();
    setActive(Math.max(0, Math.min(n - 1, Math.floor(((clientX - r.left) / r.width) * n))));
  };

  const spring = reduce ? { duration: 0 } : { type: "spring" as const, bounce: 0, visualDuration: 0.7 };
  const quick = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 520, damping: 42 };

  const d = active !== null ? data[active] : null;
  const change = d && d.previous ? (d.value - d.previous) / d.previous : null;
  const cx = (active ?? 0) * colW + colW / 2;
  const tipX = Math.max(0, Math.min(plotW - TIP_W, cx - TIP_W / 2));
  const tipY = d ? height - (d.value / max) * height - TIP_H - 12 : 0;
  const every = Math.ceil(n / 12);

  return (
    <div className={cn("w-full", className)}>
      <div
        role="img"
        tabIndex={0}
        aria-label={`${label}. ${data.map((x) => `${x.label}: ${format(x.value)}`).join(", ")}`}
        className="relative touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:ring-offset-4 focus-visible:ring-offset-transparent"
        onPointerMove={(e) => pick(e.clientX)}
        onPointerDown={(e) => pick(e.clientX)}
        onPointerLeave={() => setActive(null)}
        onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            const dir = e.key === "ArrowRight" ? 1 : -1;
            setActive(Math.max(0, Math.min(n - 1, (active ?? (dir === 1 ? -1 : n)) + dir)));
          } else if (e.key === "Home") {
            e.preventDefault();
            setActive(0);
          } else if (e.key === "End") {
            e.preventDefault();
            setActive(n - 1);
          } else if (e.key === "Escape") setActive(null);
        }}
      >
        <div style={{ marginLeft: GUTTER, marginTop: TOP, marginRight: showAverage ? 62 : 0 }}>
          <div ref={plotRef} className="relative" style={{ height }}>
            {ticks.map((t) => (
              <div key={t} className="pointer-events-none absolute inset-x-0" style={{ bottom: `${(t / max) * 100}%` }}>
                <div className={cn("border-t", t ? "border-dashed border-zinc-200 dark:border-white/[0.07]" : "border-zinc-300 dark:border-white/[0.12]")} />
                <span
                  className="absolute -translate-y-1/2 text-right text-[10.5px] tabular-nums text-zinc-400 dark:text-zinc-500"
                  style={{ left: -GUTTER, width: GUTTER - 10, top: 0 }}
                >
                  {format(t)}
                </span>
              </div>
            ))}

            <div className="absolute inset-0 flex">
              {data.map((x, i) => {
                const h = (x.value / max) * 100;
                const on = lit === i;
                const dim = lit !== null && !on;
                const grow = revealed ? `${h}%` : "0%";
                return (
                  <div key={i} className="relative flex h-full flex-1 items-end justify-center">
                    <motion.div
                      initial={{ height: "0%" }}
                      animate={{
                        height: grow,
                        opacity: dim ? 0.4 : 1,
                        boxShadow: on ? "0 0 30px -6px rgba(129,140,248,0.9)" : "0 0 0px 0px rgba(129,140,248,0)",
                      }}
                      transition={{
                        height: { ...spring, delay: reduce || settled ? 0 : i * 0.035 },
                        opacity: { duration: reduce ? 0 : 0.22 },
                        boxShadow: { duration: reduce ? 0 : 0.3 },
                      }}
                      className="w-[62%] max-w-[46px] rounded-t-[10px] rounded-b-[3px] bg-gradient-to-b from-indigo-300 via-indigo-400 to-indigo-600"
                    />
                    {x.previous !== undefined && (
                      <motion.div
                        initial={false}
                        animate={{ bottom: `${(x.previous / max) * 100}%`, opacity: revealed ? 1 : 0 }}
                        transition={{ bottom: spring, opacity: { duration: reduce ? 0 : 0.4, delay: reduce ? 0 : 0.5 } }}
                        className="pointer-events-none absolute h-[2px] w-[80%] max-w-[56px] rounded-full bg-zinc-900/35 dark:bg-white/50"
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {showAverage && (
              <motion.div
                initial={false}
                animate={{ bottom: `${(avg / max) * 100}%` }}
                transition={spring}
                className="pointer-events-none absolute inset-x-0 border-t border-dashed border-amber-400/80"
              >
                <span className="absolute left-full top-0 ml-2 -translate-y-1/2 whitespace-nowrap rounded bg-amber-400/15 px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums text-amber-600 dark:text-amber-300">
                  Avg {format(avg)}
                </span>
              </motion.div>
            )}

            <AnimatePresence>
              {d && (
                <motion.div
                  key="tip"
                  initial={{ opacity: 0, scale: 0.94, x: tipX, y: tipY + 6 }}
                  animate={{ opacity: 1, scale: 1, x: tipX, y: tipY }}
                  exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.12 } }}
                  transition={quick}
                  style={{ width: TIP_W, height: TIP_H }}
                  className="pointer-events-none absolute left-0 top-0 z-10 flex items-center justify-center gap-2 rounded-full bg-zinc-900 px-3 text-[12px] text-zinc-50 shadow-[0_10px_30px_-8px_rgba(0,0,0,0.55)] dark:bg-zinc-50 dark:text-zinc-900"
                >
                  <span className="text-zinc-400 dark:text-zinc-500">{d.label}</span>
                  <span className="font-semibold tabular-nums">{format(d.value)}</span>
                  {change !== null && (
                    <span
                      className={cn(
                        "inline-flex items-center gap-0.5 text-[11px] font-semibold tabular-nums",
                        change >= 0 ? "text-emerald-300 dark:text-emerald-600" : "text-rose-300 dark:text-rose-600"
                      )}
                    >
                      {change >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                      {Math.abs(change * 100).toFixed(1)}%
                    </span>
                  )}
                  <span
                    aria-hidden="true"
                    className="absolute -bottom-[3px] h-2 w-2 rotate-45 rounded-[1px] bg-zinc-900 dark:bg-zinc-50"
                    style={{ left: cx - tipX - 4 }}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="mt-2.5 flex">
            {data.map((x, i) => (
              <span
                key={i}
                className={cn(
                  "flex-1 text-center text-[10.5px] transition-colors",
                  lit === i && active !== null ? "text-zinc-900 dark:text-zinc-100" : "text-zinc-400 dark:text-zinc-500"
                )}
              >
                {i % every === 0 ? x.label : ""}
              </span>
            ))}
          </div>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {d ? `${d.label}: ${format(d.value)}${change !== null ? `, ${change >= 0 ? "up" : "down"} ${Math.abs(change * 100).toFixed(1)} percent on the previous period` : ""}` : ""}
      </p>
    </div>
  );
}
