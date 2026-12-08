"use client";

import React, { useEffect, useMemo, useState } from "react";
import { animate, AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Activity, Flame } from "lucide-react";
import { cn } from "@/lib/utils";

export type HeatmapTheme = "green" | "neutral" | "blue" | "amber";

export interface HeatmapDay {
  date: string;
  count: number;
}

export interface ActivityHeatmapProps {
  /** Heading shown at top-left */
  title?: string;
  /** Subtitle unit (e.g. "deployments", "commits") */
  unit?: string;
  /** Optional custom 112-day (16w x 7d) dataset; defaults to a realistic built-in sample */
  days?: HeatmapDay[];
  /** Default color palette */
  defaultTheme?: HeatmapTheme;
  /** Additional CSS classes */
  className?: string;
}

const THEMES: Record<
  HeatmapTheme,
  { label: string; levels: readonly [string, string, string, string, string]; glow: string }
> = {
  green: { label: "Green", levels: ["#18181b", "#0e4429", "#006d32", "#26a641", "#39d353"], glow: "rgba(57,211,83,0.55)" },
  neutral: { label: "Mono", levels: ["#18181b", "#2e2e33", "#52525b", "#a1a1aa", "#f4f4f5"], glow: "rgba(244,244,245,0.45)" },
  blue: { label: "Blue", levels: ["#18181b", "#172554", "#1e40af", "#2563eb", "#60a5fa"], glow: "rgba(96,165,250,0.55)" },
  amber: { label: "Amber", levels: ["#18181b", "#451a03", "#92400e", "#d97706", "#fbbf24"], glow: "rgba(251,191,36,0.55)" },
};

const CELL = 22;
const GAP = 5;
const DAY_LABELS = ["Mon", "", "Wed", "", "Fri", "", ""];

function generateSampleDays(): HeatmapDay[] {
  // Deterministic sample ending on a fixed Friday so SSR and client agree.
  const end = Date.UTC(2026, 9, 30);
  const list: HeatmapDay[] = [];
  for (let i = 0; i < 16 * 7; i++) {
    const d = new Date(end - (16 * 7 - 1 - i) * 86_400_000);
    const weekday = i % 7;
    const wave = Math.sin(i * 0.31) * 2.4 + Math.cos(i * 0.11) * 2;
    const hash = ((i * 53 + 17) % 19) / 19;
    let raw = wave + hash * 7 + i * 0.035;
    if (weekday >= 5) raw *= 0.35; // quieter weekends
    const count = raw < 2 ? 0 : Math.min(16, Math.round(raw * 1.1));
    const month = d.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
    list.push({ date: `${month} ${d.getUTCDate()}`, count });
  }
  return list;
}

function getLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count <= 3) return 1;
  if (count <= 6) return 2;
  if (count <= 10) return 3;
  return 4;
}

function CountUp({ value, reduce, suffix = "" }: { value: number; reduce: boolean; suffix?: string }) {
  const [shown, setShown] = useState(reduce ? value : 0);
  useEffect(() => {
    if (reduce) {
      setShown(value);
      return;
    }
    const controls = animate(0, value, {
      duration: 1.1,
      delay: 0.35,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setShown(Math.round(v)),
    });
    return () => controls.stop();
  }, [value, reduce]);
  return (
    <span className="tabular-nums">
      {shown.toLocaleString("en-US")}
      {suffix}
    </span>
  );
}

export function ActivityHeatmap({
  title = "Production deploys",
  unit = "deploys",
  days,
  defaultTheme = "green",
  className,
}: ActivityHeatmapProps) {
  const reduce = Boolean(useReducedMotion());
  const [theme, setTheme] = useState<HeatmapTheme>(defaultTheme);
  const [hovered, setHovered] = useState<{ w: number; d: number; day: HeatmapDay } | null>(null);

  const data = useMemo(() => days ?? generateSampleDays(), [days]);
  const palette = THEMES[theme];

  const stats = useMemo(() => {
    let total = 0;
    let peak = 0;
    let bestStreak = 0;
    let streak = 0;
    let current = 0;
    for (const d of data) {
      total += d.count;
      if (d.count > peak) peak = d.count;
      if (d.count > 0) {
        streak += 1;
        bestStreak = Math.max(bestStreak, streak);
      } else streak = 0;
    }
    for (let i = data.length - 1; i >= 0 && data[i].count > 0; i--) current += 1;
    return { total, peak, bestStreak, current };
  }, [data]);

  const weeks = useMemo(() => {
    const cols: HeatmapDay[][] = [];
    for (let w = 0; w < Math.ceil(data.length / 7); w++) cols.push(data.slice(w * 7, w * 7 + 7));
    return cols;
  }, [data]);

  const monthLabels = useMemo(
    () =>
      weeks.map((col, i) => {
        const m = col[0]?.date.split(" ")[0] ?? "";
        const prev = i > 0 ? weeks[i - 1][0]?.date.split(" ")[0] : null;
        return m !== prev ? m : "";
      }),
    [weeks]
  );

  return (
    <div
      className={cn(
        "relative w-full max-w-[600px] overflow-hidden rounded-[20px] border border-white/[0.07] bg-[#0b0b0d] p-5 text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_1px_2px_rgba(0,0,0,0.5),0_30px_80px_-24px_rgba(0,0,0,0.8)]",
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-white/[0.06] text-zinc-200 ring-1 ring-inset ring-white/[0.08]">
            <Activity className="h-4 w-4" />
          </span>
          <div>
            <div className="font-display text-[14.5px] font-semibold tracking-[-0.02em] text-zinc-50">{title}</div>
            <div className="font-mono text-[10.5px] text-zinc-500">Last 16 weeks</div>
          </div>
        </div>

        <div
          role="radiogroup"
          aria-label="Heatmap palette"
          className="flex items-center gap-0.5 rounded-full bg-white/[0.03] p-0.5 ring-1 ring-inset ring-white/[0.06]"
        >
          {(Object.keys(THEMES) as HeatmapTheme[]).map((t) => {
            const active = theme === t;
            return (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={`${THEMES[t].label} palette`}
                onClick={() => setTheme(t)}
                className={cn(
                  "relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-zinc-400",
                  active ? "text-zinc-50" : "text-zinc-500 hover:text-zinc-300"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="heatmap-theme"
                    transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }}
                    className="absolute inset-0 rounded-full bg-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                  />
                )}
                <span className="relative h-2 w-2 rounded-full" style={{ background: THEMES[t].levels[4] }} />
                <span className="relative">{THEMES[t].label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stats */}
      <div className="mt-5 grid grid-cols-3 gap-2">
        {[
          { label: `Total ${unit}`, value: stats.total, suffix: "" },
          { label: "Best streak", value: stats.bestStreak, suffix: "d" },
          { label: "Peak day", value: stats.peak, suffix: "" },
        ].map((s) => (
          <div key={s.label} className="rounded-[12px] bg-white/[0.025] px-3 py-2.5 ring-1 ring-inset ring-white/[0.05]">
            <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-zinc-500">{s.label}</div>
            <div className="mt-1 font-display text-[20px] font-semibold tracking-[-0.03em] text-zinc-50">
              <CountUp value={s.value} suffix={s.suffix} reduce={reduce} />
            </div>
          </div>
        ))}
      </div>

      {/* Grid */}
      <div className="mt-5 flex justify-center pb-1">
        <div className="inline-flex gap-2">
          <div className="flex flex-col pt-[18px]" style={{ gap: GAP }}>
            {DAY_LABELS.map((l, i) => (
              <span
                key={i}
                className="flex items-center justify-end font-mono text-[9px] text-zinc-600"
                style={{ height: CELL, width: 22 }}
              >
                {l}
              </span>
            ))}
          </div>

          <div>
            <div className="mb-1.5 flex h-3" style={{ gap: GAP }}>
              {monthLabels.map((m, i) => (
                <span key={i} className="font-mono text-[9px] text-zinc-500" style={{ width: CELL }}>
                  {m}
                </span>
              ))}
            </div>

            <div className="relative inline-flex" style={{ gap: GAP }} onPointerLeave={() => setHovered(null)}>
              {weeks.map((col, wIdx) => (
                <div key={wIdx} className="flex flex-col" style={{ gap: GAP }}>
                  {col.map((day, dIdx) => {
                    const lvl = getLevel(day.count);
                    const wave = (wIdx + dIdx) * 0.014;
                    const isHot = hovered?.w === wIdx && hovered?.d === dIdx;
                    return (
                      <motion.button
                        key={dIdx}
                        type="button"
                        aria-label={`${day.date}: ${day.count} ${unit}`}
                        onPointerEnter={() => setHovered({ w: wIdx, d: dIdx, day })}
                        onFocus={() => setHovered({ w: wIdx, d: dIdx, day })}
                        onBlur={() => setHovered(null)}
                        initial={reduce ? false : { opacity: 0, scale: 0.4 }}
                        animate={{ opacity: 1, scale: isHot ? 1.18 : 1 }}
                        transition={
                          reduce
                            ? { duration: 0 }
                            : {
                                opacity: { duration: 0.3, delay: wave },
                                scale: isHot
                                  ? { type: "spring", stiffness: 500, damping: 24 }
                                  : { type: "spring", bounce: 0.35, visualDuration: 0.45, delay: hovered ? 0 : wave },
                              }
                        }
                        className="relative cursor-pointer rounded-[5px] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zinc-300"
                        style={{
                          width: CELL,
                          height: CELL,
                          backgroundColor: palette.levels[lvl],
                          boxShadow:
                            lvl === 4
                              ? `inset 0 0 0 1px rgba(255,255,255,0.12), 0 0 10px -2px ${palette.glow}`
                              : "inset 0 0 0 1px rgba(255,255,255,0.04)",
                          transition: reduce
                            ? undefined
                            : `background-color 450ms ease ${Math.round(wave * 1000 * 0.6)}ms, box-shadow 450ms ease`,
                          zIndex: isHot ? 2 : 1,
                        }}
                      />
                    );
                  })}
                </div>
              ))}

              {/* Spring-following tooltip */}
              <AnimatePresence>
                {hovered && (
                  <motion.div
                    key="tip"
                    initial={{ opacity: 0, scale: 0.9, filter: "blur(3px)" }}
                    animate={{
                      opacity: 1,
                      scale: 1,
                      filter: "blur(0px)",
                      x: hovered.w * (CELL + GAP) + CELL / 2,
                      y: hovered.d * (CELL + GAP),
                    }}
                    exit={{ opacity: 0, scale: 0.9, filter: "blur(3px)", transition: { duration: 0.12 } }}
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 38 }}
                    className="pointer-events-none absolute left-0 top-0 z-10"
                  >
                    <div className="-translate-x-1/2 -translate-y-[calc(100%+8px)] whitespace-nowrap rounded-[9px] bg-zinc-50 px-2.5 py-1.5 text-[11px] text-zinc-950 shadow-[0_10px_24px_-6px_rgba(0,0,0,0.7)]">
                      <span className="font-semibold tabular-nums">
                        {hovered.day.count} {unit}
                      </span>
                      <span className="text-zinc-500"> · {hovered.day.date}</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.05] pt-3.5">
        <span className="inline-flex items-center gap-1.5 text-[11.5px] text-zinc-400">
          <Flame className="h-3.5 w-3.5 text-orange-400" />
          <span className="font-semibold tabular-nums text-zinc-100">{stats.current}-day</span> current streak
        </span>
        <div className="flex items-center gap-1.5 font-mono text-[9.5px] text-zinc-600">
          <span>Less</span>
          {palette.levels.map((c, i) => (
            <span
              key={i}
              className="h-2.5 w-2.5 rounded-[3px]"
              style={{ backgroundColor: c, boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.05)", transition: "background-color 400ms ease" }}
            />
          ))}
          <span>More</span>
        </div>
      </div>
    </div>
  );
}
