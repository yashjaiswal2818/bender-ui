"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface ChartSeries {
  /** Unique id */
  id: string;
  /** Legend and tooltip name */
  name: string;
  /** Line colour as a 6-digit hex */
  color: string;
  /** One value per label */
  values: number[];
}

export interface AreaChartProps {
  /** X-axis labels */
  labels: string[];
  /** Series drawn back to front */
  series: ChartSeries[];
  /** Stack the series on top of each other */
  stacked?: boolean;
  /** Plot height in px */
  height?: number;
  /** Formats values for the axis and tooltip */
  format?: (v: number) => string;
  /** Accessible summary of what the chart shows */
  label?: string;
  /** Additional classes */
  className?: string;
}

const PAD = { l: 40, r: 12, t: 12, b: 26 };

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
}

/** Monotone cubic interpolation: smooth, never overshoots the data. */
function curve(pts: [number, number][]) {
  const n = pts.length;
  if (n < 2) return "";
  const dx: number[] = [], m: number[] = [], t: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1][0] - pts[i][0];
    m[i] = (pts[i + 1][1] - pts[i][1]) / dx[i];
  }
  t[0] = m[0];
  t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${(pts[i][0] + h).toFixed(2)},${(pts[i][1] + h * t[i]).toFixed(2)} ${(pts[i + 1][0] - h).toFixed(2)},${(pts[i + 1][1] - h * t[i + 1]).toFixed(2)} ${pts[i + 1][0].toFixed(2)},${pts[i + 1][1].toFixed(2)}`;
  }
  return d;
}

export function AreaChart({
  labels,
  series,
  stacked = false,
  height = 260,
  format = (v) => v.toLocaleString(),
  label = "Area chart",
  className,
}: AreaChartProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId().replace(/:/g, "");
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [hover, setHover] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    setWidth(el.clientWidth);
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setRevealed(true);
        io.disconnect();
      }
    }, { threshold: 0.3 });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, []);

  const W = Math.max(200, width);
  const H = height;
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const n = labels.length;
  const xAt = (i: number) => PAD.l + (n === 1 ? iw / 2 : (i / (n - 1)) * iw);

  const geo = useMemo(() => {
    const vis = series.map((s) => (hidden.has(s.id) ? s.values.map(() => 0) : s.values));
    const tops: number[][] = [];
    const bottoms: number[][] = [];
    vis.forEach((vals, si) => {
      bottoms[si] = vals.map((_, i) => (stacked && si > 0 ? tops[si - 1][i] : 0));
      tops[si] = vals.map((v, i) => bottoms[si][i] + v);
    });
    const max = niceMax(Math.max(1, ...tops.flat()));
    const yAt = (v: number) => PAD.t + ih - (v / max) * ih;
    const paths = series.map((_, si) => {
      const top = tops[si].map((v, i): [number, number] => [xAt(i), yAt(v)]);
      const bot = bottoms[si].map((v, i): [number, number] => [xAt(i), yAt(v)]).reverse();
      const line = curve(top);
      const back = curve(bot).replace(/^M/, "L");
      return { line, area: `${line} ${back} Z`, yTop: top.map((p) => p[1]) };
    });
    return { max, yAt, paths };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [series, hidden, stacked, W, H]);

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * geo.max);

  const pick = (clientX: number) => {
    const r = wrapRef.current!.getBoundingClientRect();
    const x = clientX - r.left - PAD.l;
    setHover(Math.max(0, Math.min(n - 1, Math.round((x / iw) * (n - 1)))));
  };

  const morph = reduce ? { duration: 0 } : { type: "spring" as const, bounce: 0, visualDuration: 0.6 };
  const shown = series.filter((s) => !hidden.has(s.id));
  const tipLeft = hover !== null ? xAt(hover) : 0;
  const flip = tipLeft > W - 180;

  return (
    <div className={cn("w-full", className)}>
      <div
        ref={wrapRef}
        className="relative outline-none"
        tabIndex={0}
        role="img"
        aria-label={`${label}. ${shown.map((s) => `${s.name}: ${s.values.map(format).join(", ")}`).join(". ")}`}
        onPointerMove={(e) => pick(e.clientX)}
        onPointerLeave={() => setHover(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            setHover((h) => Math.max(0, Math.min(n - 1, (h ?? (e.key === "ArrowRight" ? -1 : n)) + (e.key === "ArrowRight" ? 1 : -1))));
          } else if (e.key === "Escape") setHover(null);
        }}
        onBlur={() => setHover(null)}
      >
        <svg width={W} height={H} className="block overflow-visible" aria-hidden="true">
          <defs>
            {series.map((s) => (
              <linearGradient key={s.id} id={`${uid}-${s.id}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor={s.color} stopOpacity={stacked ? 0.55 : 0.38} />
                <stop offset="1" stopColor={s.color} stopOpacity={stacked ? 0.18 : 0} />
              </linearGradient>
            ))}
            <clipPath id={`${uid}-clip`}>
              <motion.rect
                x={0}
                y={0}
                height={H}
                initial={{ width: reduce ? W : 0 }}
                animate={{ width: revealed || reduce ? W : 0 }}
                transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
              />
            </clipPath>
          </defs>

          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.l} x2={W - PAD.r} y1={geo.yAt(t)} y2={geo.yAt(t)} className="stroke-zinc-200 dark:stroke-white/[0.06]" strokeDasharray={t ? "3 4" : undefined} />
              <text x={PAD.l - 8} y={geo.yAt(t) + 3.5} textAnchor="end" className="fill-zinc-400 text-[10px] tabular-nums dark:fill-zinc-500">
                {format(t)}
              </text>
            </g>
          ))}
          {labels.map((l, i) =>
            n <= 12 || i % Math.ceil(n / 12) === 0 ? (
              <text key={l + i} x={xAt(i)} y={H - 6} textAnchor="middle" className={cn("text-[10px] transition-colors", hover === i ? "fill-zinc-900 dark:fill-zinc-100" : "fill-zinc-400 dark:fill-zinc-500")}>
                {l}
              </text>
            ) : null
          )}

          <g clipPath={`url(#${uid}-clip)`}>
            {series.map((s, si) => (
              <g key={s.id}>
                <motion.path initial={false} animate={{ d: geo.paths[si].area, opacity: hidden.has(s.id) ? 0 : 1 }} transition={morph} fill={`url(#${uid}-${s.id})`} />
                <motion.path
                  initial={false}
                  animate={{ d: geo.paths[si].line, opacity: hidden.has(s.id) ? 0 : 1 }}
                  transition={morph}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
              </g>
            ))}
          </g>

          {hover !== null && (
            <g>
              <line x1={xAt(hover)} x2={xAt(hover)} y1={PAD.t} y2={PAD.t + ih} className="stroke-zinc-300 dark:stroke-white/20" />
              {series.map((s, si) =>
                hidden.has(s.id) ? null : (
                  <motion.circle
                    key={s.id}
                    initial={false}
                    animate={{ cx: xAt(hover), cy: geo.paths[si].yTop[hover] }}
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 40 }}
                    r={4.5}
                    fill={s.color}
                    className="stroke-white dark:stroke-zinc-950"
                    strokeWidth={2}
                  />
                )
              )}
            </g>
          )}
        </svg>

        <AnimatePresence>
          {hover !== null && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1, x: flip ? tipLeft - 172 : tipLeft + 12 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.12 } }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 42 }}
              className="pointer-events-none absolute left-0 top-2 w-[160px] rounded-[12px] bg-white/95 p-2.5 text-[12px] shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_12px_30px_-8px_rgba(0,0,0,0.25)] backdrop-blur dark:bg-zinc-900/95 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_16px_40px_-10px_rgba(0,0,0,0.8)]"
            >
              <p className="mb-1.5 font-medium text-zinc-500">{labels[hover]}</p>
              {[...shown].reverse().map((s) => (
                <p key={s.id} className="flex items-center justify-between gap-3 py-0.5">
                  <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-300">
                    <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
                    {s.name}
                  </span>
                  <span className="font-semibold tabular-nums text-zinc-900 dark:text-zinc-50">{format(s.values[hover])}</span>
                </p>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5 pl-[40px]">
        {series.map((s) => {
          const off = hidden.has(s.id);
          return (
            <button
              key={s.id}
              type="button"
              aria-pressed={!off}
              onClick={() =>
                setHidden((h) => {
                  const next = new Set(h);
                  if (off) next.delete(s.id);
                  else if (series.length - next.size > 1) next.add(s.id); // keep one visible
                  return next;
                })
              }
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium ring-1 ring-inset transition-colors focus-visible:outline-2 focus-visible:outline-zinc-400",
                off ? "text-zinc-400 ring-zinc-200 dark:text-zinc-600 dark:ring-white/[0.06]" : "text-zinc-700 ring-zinc-200 dark:text-zinc-200 dark:ring-white/10"
              )}
            >
              <motion.span className="h-2 w-2 rounded-full" animate={{ scale: off ? 0.6 : 1, opacity: off ? 0.35 : 1 }} style={{ background: s.color }} />
              {s.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
