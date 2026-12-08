"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Activity, Globe, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BentoDayMetric {
  /** Short axis label (e.g. "Mon") */
  label: string;
  /** Primary numeric value */
  value: number;
  /** Formatted string shown on hover */
  display: string;
}

export interface BentoRegionMetric {
  /** Region code (e.g. "IAD") */
  code: string;
  /** City name */
  city: string;
  /** Latency in ms */
  latencyMs: number;
}

export interface BentoMetricsProps {
  /** Daily series for the interactive bar tile */
  series?: BentoDayMetric[];
  /** Edge regions for the latency tile */
  regions?: BentoRegionMetric[];
  /** Uptime percentage string */
  uptime?: string;
  /** Additional CSS classes */
  className?: string;
}

const DEFAULT_SERIES: BentoDayMetric[] = [
  { label: "Mon", value: 58, display: "184k" },
  { label: "Tue", value: 74, display: "238k" },
  { label: "Wed", value: 66, display: "212k" },
  { label: "Thu", value: 92, display: "296k" },
  { label: "Fri", value: 84, display: "271k" },
  { label: "Sat", value: 70, display: "225k" },
  { label: "Sun", value: 96, display: "312k" },
];

const DEFAULT_REGIONS: BentoRegionMetric[] = [
  { code: "IAD", city: "Virginia", latencyMs: 18 },
  { code: "LHR", city: "London", latencyMs: 24 },
  { code: "FRA", city: "Frankfurt", latencyMs: 27 },
  { code: "HND", city: "Tokyo", latencyMs: 31 },
];

export function BentoMetrics({
  series = DEFAULT_SERIES,
  regions = DEFAULT_REGIONS,
  uptime = "99.98%",
  className,
}: BentoMetricsProps) {
  const reduce = Boolean(useReducedMotion());
  const [hoveredBar, setHoveredBar] = useState<number>(series.length - 1);
  const [regionIdx, setRegionIdx] = useState<number>(0);

  const activeBar = series[hoveredBar] ?? series[series.length - 1];
  const activeRegion = regions[regionIdx] ?? regions[0];

  return (
    <section
      aria-label="Platform metrics"
      className={cn(
        "grid w-full max-w-[640px] grid-cols-1 gap-3 sm:grid-cols-12",
        className
      )}
    >
      {/* Wide interactive throughput bar tile */}
      <div className="flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 dark:border-white/10 dark:bg-zinc-900 sm:col-span-7">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-zinc-500 dark:text-zinc-400">
              <Activity className="h-3.5 w-3.5 text-sky-500" />
              Daily throughput
            </span>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="min-w-[4.5ch] font-mono text-[26px] font-semibold tracking-tight tabular-nums text-zinc-950 dark:text-white">
                {activeBar?.display}
              </span>
              <span className="min-w-[3.5ch] font-mono text-[11.5px] text-zinc-400">
                {activeBar?.label}
              </span>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            +18.4%
          </span>
        </div>

        <div
          role="group"
          aria-label="Throughput by day"
          className="mt-5 grid h-[108px] grid-cols-7 items-end gap-2"
        >
          {series.map((item, idx) => {
            const active = idx === hoveredBar;
            return (
              <button
                key={item.label}
                type="button"
                aria-label={`${item.label}: ${item.display}`}
                onPointerEnter={() => setHoveredBar(idx)}
                onFocus={() => setHoveredBar(idx)}
                className="group flex h-full cursor-pointer flex-col items-center justify-end gap-1.5 focus-visible:outline-none"
              >
                <div className="flex h-full w-full items-end">
                  <motion.span
                    style={{ height: `${item.value}%`, originY: 1 }}
                    animate={{
                      scaleY: !reduce && active ? 1.03 : 1,
                    }}
                    transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                    className={cn(
                      "block w-full rounded-t-md transition-colors duration-200",
                      active
                        ? "bg-sky-500 dark:bg-sky-400"
                        : "bg-zinc-200 group-hover:bg-zinc-300 dark:bg-zinc-800 dark:group-hover:bg-zinc-700"
                    )}
                  />
                </div>
                <span
                  className={cn(
                    "font-mono text-[10px] font-medium transition-colors duration-200",
                    active
                      ? "text-zinc-950 dark:text-white"
                      : "text-zinc-400 dark:text-zinc-500"
                  )}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right stacked tiles */}
      <div className="flex flex-col gap-3 sm:col-span-5">
        {/* Interactive edge region latency tile */}
        <div className="flex flex-1 flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-4 dark:border-white/10 dark:bg-zinc-900">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-zinc-500 dark:text-zinc-400">
              <Globe className="h-3.5 w-3.5 text-emerald-500" />
              Edge latency
            </span>
            <span className="min-w-[5ch] text-right font-mono text-[13px] font-semibold tabular-nums text-zinc-950 dark:text-white">
              {activeRegion?.latencyMs} ms
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-1.5">
            {regions.map((r, idx) => {
              const active = idx === regionIdx;
              return (
                <button
                  key={r.code}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setRegionIdx(idx)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between rounded-lg border px-2 py-1.5 font-mono text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400",
                    active
                      ? "border-zinc-950 bg-zinc-950 text-white dark:border-white/25 dark:bg-white dark:text-zinc-950"
                      : "border-zinc-200/80 bg-zinc-50 text-zinc-600 hover:text-zinc-950 dark:border-white/10 dark:bg-zinc-800/70 dark:text-zinc-400 dark:hover:text-white"
                  )}
                >
                  <span>{r.code}</span>
                  <span className="tabular-nums opacity-75">{r.latencyMs}ms</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Uptime SLA tile */}
        <div className="flex items-center justify-between rounded-2xl border border-zinc-200/90 bg-white px-4 py-3.5 dark:border-white/10 dark:bg-zinc-900">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
            </span>
            <div>
              <div className="text-[12px] font-medium text-zinc-500 dark:text-zinc-400">
                90-day uptime
              </div>
              <div className="font-mono text-[15px] font-semibold tabular-nums text-zinc-950 dark:text-white">
                {uptime}
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Healthy
          </span>
        </div>
      </div>
    </section>
  );
}
