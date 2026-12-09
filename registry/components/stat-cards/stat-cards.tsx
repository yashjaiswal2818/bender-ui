"use client";

import React, { useEffect, useId, useState, type ReactNode } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface StatPeriodData {
  /** Headline number for the period */
  value: number;
  /** Same metric for the period before, for the change badge */
  previous: number;
  /** Points for the sparkline, oldest first */
  trend: number[];
}

export interface Stat {
  /** Unique id */
  id: string;
  /** Metric name */
  label: string;
  /** Small icon next to the label */
  icon?: ReactNode;
  /** Data per period id */
  data: Record<string, StatPeriodData>;
  /** Formats the headline and tooltip */
  format?: (v: number) => string;
  /** Lower is better (churn, latency): flips the badge colours */
  invert?: boolean;
  /** Sparkline colour as any CSS colour */
  color?: string;
}

export interface StatCardsProps {
  /** Metrics, one card each */
  stats: Stat[];
  /** Period options for the switcher */
  periods: { id: string; label: string }[];
  /** Initially selected period id */
  defaultPeriod?: string;
  /** Called when the period changes */
  onPeriodChange?: (id: string) => void;
  /** Heading shown left of the switcher */
  title?: ReactNode;
  /** Additional classes */
  className?: string;
}

const N = 28;
const W = 240;
const H = 56;

/** Resample to a fixed number of points so paths can morph between periods. */
function resample(v: number[]) {
  if (v.length === N) return v;
  return Array.from({ length: N }, (_, i) => {
    const x = (i / (N - 1)) * (v.length - 1);
    const a = Math.floor(x), b = Math.min(v.length - 1, a + 1);
    return v[a] + (v[b] - v[a]) * (x - a);
  });
}

function paths(trend: number[]) {
  const v = resample(trend);
  const min = Math.min(...v), max = Math.max(...v);
  const span = max - min || 1;
  const pts = v.map((y, i) => [(i / (N - 1)) * W, 6 + (1 - (y - min) / span) * (H - 12)] as const);
  let line = `M${pts[0][0]},${pts[0][1].toFixed(2)}`;
  for (let i = 1; i < N; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    const mx = (x0 + x1) / 2;
    line += ` C${mx.toFixed(2)},${y0.toFixed(2)} ${mx.toFixed(2)},${y1.toFixed(2)} ${x1.toFixed(2)},${y1.toFixed(2)}`;
  }
  return { line, area: `${line} L${W},${H} L0,${H} Z`, pts, values: v };
}

function Rolling({ value, format }: { value: number; format: (v: number) => string }) {
  const reduce = Boolean(useReducedMotion());
  const mv = useMotionValue(value);
  const text = useTransform(mv, (v) => format(v));
  useEffect(() => {
    const c = animate(mv, value, reduce ? { duration: 0 } : { type: "spring", bounce: 0, visualDuration: 0.8 });
    return () => c.stop();
  }, [value, mv, reduce]);
  return <motion.span className="tabular-nums">{text}</motion.span>;
}

function StatCard({ stat, period, uid }: { stat: Stat; period: string; uid: string }) {
  const reduce = Boolean(useReducedMotion());
  const d = stat.data[period];
  const fmt = stat.format ?? ((v: number) => Math.round(v).toLocaleString("en-US"));
  const change = d.previous ? (d.value - d.previous) / Math.abs(d.previous) : 0;
  const up = change >= 0;
  const good = stat.invert ? !up : up;
  const color = stat.color ?? "#0f766e";
  const p = paths(d.trend);
  const [hover, setHover] = useState<number | null>(null);
  const morph = reduce ? { duration: 0 } : { type: "spring" as const, bounce: 0, visualDuration: 0.7 };
  const gid = `${uid}-${stat.id}`;

  return (
    <div className="relative overflow-hidden rounded-2xl bg-white p-4 shadow-[0_0_0_1px_rgba(28,25,23,0.07),0_1px_2px_rgba(28,25,23,0.04)] dark:bg-stone-950 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.07)]">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-[12.5px] font-medium text-stone-500 dark:text-stone-400 [&_svg]:h-3.5 [&_svg]:w-3.5">
          {stat.icon}
          {stat.label}
        </span>
        <motion.span
          key={`${period}-${good}`}
          initial={reduce ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            "inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
            good ? "bg-[#4d7c5a]/10 text-[#3f6b4c] dark:bg-[#7fb08a]/10 dark:text-[#9cc7a6]" : "bg-[#b4412c]/10 text-[#9a3824] dark:bg-[#e88a74]/10 dark:text-[#eea08d]"
          )}
        >
          {up ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
          {Math.abs(change * 100).toFixed(1)}%
        </motion.span>
      </div>
      <p className="mt-2 text-[26px] font-semibold tracking-[-0.035em] text-stone-900 dark:text-stone-50">
        <Rolling value={hover !== null ? p.values[hover] : d.value} format={fmt} />
      </p>
      <p className="text-[11.5px] text-stone-400">
        {hover !== null ? `Point ${hover + 1} of ${N}` : <>vs {fmt(d.previous)} before</>}
      </p>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="mt-3 h-14 w-full cursor-crosshair overflow-visible"
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setHover(Math.max(0, Math.min(N - 1, Math.round(((e.clientX - r.left) / r.width) * (N - 1)))));
        }}
        onPointerLeave={() => setHover(null)}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity="0.22" />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path initial={false} animate={{ d: p.area }} transition={morph} fill={`url(#${gid})`} />
        <motion.path initial={false} animate={{ d: p.line }} transition={morph} fill="none" stroke={color} strokeWidth={1.75} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {hover !== null && (
          <>
            <line x1={p.pts[hover][0]} x2={p.pts[hover][0]} y1={0} y2={H} stroke={color} strokeOpacity={0.3} vectorEffect="non-scaling-stroke" strokeDasharray="2 2" />
            <circle cx={p.pts[hover][0]} cy={p.pts[hover][1]} r={3.5} fill={color} className="stroke-white dark:stroke-stone-950" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          </>
        )}
      </svg>
    </div>
  );
}

export function StatCards({ stats, periods, defaultPeriod, onPeriodChange, title, className }: StatCardsProps) {
  const uid = useId().replace(/:/g, "");
  const [period, setPeriod] = useState(defaultPeriod ?? periods[0].id);
  return (
    <div className={cn("w-full", className)}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>{title}</div>
        <div role="radiogroup" aria-label="Period" className="flex rounded-[11px] bg-stone-100 p-1 dark:bg-white/[0.05]">
          {periods.map((p) => (
            <button
              key={p.id}
              type="button"
              role="radio"
              aria-checked={period === p.id}
              onClick={() => {
                setPeriod(p.id);
                onPeriodChange?.(p.id);
              }}
              className={cn("relative h-7 cursor-pointer rounded-lg px-3 text-[12.5px] font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-stone-400", period === p.id ? "text-stone-900 dark:text-stone-50" : "text-stone-500 hover:text-stone-800 dark:hover:text-stone-200")}
            >
              {period === p.id && <motion.span layoutId={`${uid}-period`} className="absolute inset-0 rounded-lg bg-white shadow-[0_1px_3px_rgba(28,25,23,0.1),0_0_0_1px_rgba(28,25,23,0.04)] dark:bg-white/[0.1] dark:shadow-none" transition={{ type: "spring", bounce: 0.15, visualDuration: 0.3 }} />}
              <span className="relative">{p.label}</span>
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <StatCard key={s.id} stat={s} period={period} uid={uid} />
        ))}
      </div>
    </div>
  );
}
