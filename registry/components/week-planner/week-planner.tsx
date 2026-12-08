"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import { CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";

export type PlannerTrack = "design" | "engineering" | "release" | "sync";

export interface PlannerEvent {
  id: string;
  title: string;
  /** 0 = Mon .. 4 = Fri */
  day: number;
  /** Start hour in 24h (9..16) */
  startHour: number;
  /** Duration in hours (1..3) */
  duration: number;
  track: PlannerTrack;
  attendees: string[];
  location: string;
}

export interface WeekPlannerProps {
  /** Header week range label */
  weekLabel?: string;
  /** Scheduled events */
  events: PlannerEvent[];
  /** Index of the highlighted "today" column (0..4) */
  todayIndex?: number;
  /** Additional CSS classes */
  className?: string;
}

const DAYS = [
  { short: "Mon", num: "14" },
  { short: "Tue", num: "15" },
  { short: "Wed", num: "16" },
  { short: "Thu", num: "17" },
  { short: "Fri", num: "18" },
] as const;

const HOURS = [9, 10, 11, 12, 13, 14] as const;
const ROW = 44;

const TRACK_STYLE: Record<
  PlannerTrack,
  { label: string; dot: string; fill: string; bar: string; text: string; ring: string; avatar: string }
> = {
  design: {
    label: "Design",
    dot: "bg-violet-400",
    fill: "bg-violet-400/[0.09] hover:bg-violet-400/[0.14]",
    bar: "bg-violet-400",
    text: "text-violet-100",
    ring: "ring-violet-400/60",
    avatar: "bg-violet-400/20 text-violet-200",
  },
  engineering: {
    label: "Engineering",
    dot: "bg-sky-400",
    fill: "bg-sky-400/[0.09] hover:bg-sky-400/[0.14]",
    bar: "bg-sky-400",
    text: "text-sky-100",
    ring: "ring-sky-400/60",
    avatar: "bg-sky-400/20 text-sky-200",
  },
  release: {
    label: "Release",
    dot: "bg-emerald-400",
    fill: "bg-emerald-400/[0.09] hover:bg-emerald-400/[0.14]",
    bar: "bg-emerald-400",
    text: "text-emerald-100",
    ring: "ring-emerald-400/60",
    avatar: "bg-emerald-400/20 text-emerald-200",
  },
  sync: {
    label: "Sync",
    dot: "bg-amber-400",
    fill: "bg-amber-400/[0.09] hover:bg-amber-400/[0.14]",
    bar: "bg-amber-400",
    text: "text-amber-100",
    ring: "ring-amber-400/60",
    avatar: "bg-amber-400/20 text-amber-200",
  },
};

function formatHour(h: number) {
  const whole = Math.floor(h);
  const mins = Math.round((h - whole) * 60);
  const suffix = whole >= 12 ? "PM" : "AM";
  const hh = whole > 12 ? whole - 12 : whole;
  return mins ? `${hh}:${String(mins).padStart(2, "0")} ${suffix}` : `${hh} ${suffix}`;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/** Current time as fractional hour, clamped into the visible range. */
function useNowHour() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const read = () => {
      const d = new Date();
      const h = d.getHours() + d.getMinutes() / 60;
      // Outside working hours, park the line at a plausible mid-morning time.
      setNow(h >= HOURS[0] && h < HOURS[HOURS.length - 1] + 1 ? h : 11.4);
    };
    read();
    const t = setInterval(read, 60_000);
    return () => clearInterval(t);
  }, []);
  return now;
}

export function WeekPlanner({
  weekLabel = "Oct 14 – 18, 2026",
  events,
  todayIndex = 1,
  className,
}: WeekPlannerProps) {
  const reduce = Boolean(useReducedMotion());
  const [activeTrack, setActiveTrack] = useState<PlannerTrack | "all">("all");
  const [selectedId, setSelectedId] = useState<string>(events[0]?.id ?? "");
  const nowHour = useNowHour();

  const visibleEvents = useMemo(
    () => (activeTrack === "all" ? events : events.filter((e) => e.track === activeTrack)),
    [activeTrack, events]
  );

  const selected = visibleEvents.find((e) => e.id === selectedId) ?? visibleEvents[0] ?? null;
  const filters: (PlannerTrack | "all")[] = ["all", ...(Object.keys(TRACK_STYLE) as PlannerTrack[])];
  const nowTop = nowHour === null ? null : (nowHour - HOURS[0]) * ROW;
  const nowLabel = nowHour === null ? "" : formatHour(nowHour).replace(" ", " ");

  return (
    <MotionConfig transition={reduce ? { duration: 0 } : { type: "spring", bounce: 0.15, visualDuration: 0.4 }}>
      <div
        className={cn(
          "relative w-full max-w-[680px] overflow-hidden rounded-[20px] border border-white/[0.07] bg-[#0b0b0d] text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_1px_2px_rgba(0,0,0,0.5),0_30px_80px_-24px_rgba(0,0,0,0.8)]",
          className
        )}
      >
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-3 pt-3.5">
          <div className="flex items-center gap-3">
            <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-white/[0.06] text-zinc-200 ring-1 ring-inset ring-white/[0.08]">
              <CalendarDays className="h-4 w-4" />
            </span>
            <div>
              <div className="font-display text-[14.5px] font-semibold tracking-[-0.02em] text-zinc-50">
                Sprint 42
              </div>
              <div className="flex items-center gap-1 font-mono text-[10px] text-zinc-500">
                <ChevronLeft className="h-3 w-3" />
                <span className="tabular-nums">{weekLabel}</span>
                <ChevronRight className="h-3 w-3" />
              </div>
            </div>
          </div>

          <div
            role="radiogroup"
            aria-label="Filter by track"
            className="flex flex-wrap items-center gap-0.5 rounded-full bg-white/[0.03] p-0.5 ring-1 ring-inset ring-white/[0.06]"
          >
            {filters.map((t) => {
              const active = activeTrack === t;
              const st = t === "all" ? null : TRACK_STYLE[t];
              return (
                <button
                  key={t}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setActiveTrack(t)}
                  className={cn(
                    "relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-zinc-400",
                    active ? "text-zinc-50" : "text-zinc-500 hover:text-zinc-300"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="week-planner-filter"
                      className="absolute inset-0 rounded-full bg-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    />
                  )}
                  {st && <span className={cn("relative h-1.5 w-1.5 rounded-full", st.dot)} />}
                  <span className="relative">{st ? st.label : "All"}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Day headers */}
        <div className="grid grid-cols-[56px_repeat(5,1fr)] border-y border-white/[0.06]">
          <div className="py-2 pr-2 text-right font-mono text-[9.5px] uppercase tracking-[0.14em] text-zinc-600">
            UTC
          </div>
          {DAYS.map((d, i) => {
            const today = i === todayIndex;
            return (
              <div key={d.short} className="flex items-center justify-center gap-1.5 py-2">
                <span className={cn("text-[11px] font-medium", today ? "text-zinc-200" : "text-zinc-500")}>
                  {d.short}
                </span>
                <span
                  className={cn(
                    "grid h-5 min-w-5 place-items-center rounded-full px-1 font-mono text-[10.5px] font-semibold tabular-nums",
                    today ? "bg-rose-500 text-white shadow-[0_0_12px_rgba(244,63,94,0.5)]" : "text-zinc-400"
                  )}
                >
                  {d.num}
                </span>
              </div>
            );
          })}
        </div>

        {/* Time grid */}
        <div className="relative grid grid-cols-[56px_repeat(5,1fr)]">
          {/* Hour labels */}
          <div>
            {HOURS.map((h) => (
              <div
                key={h}
                style={{ height: ROW }}
                className="pr-2 pt-1 text-right font-mono text-[9.5px] tabular-nums text-zinc-600"
              >
                {formatHour(h)}
              </div>
            ))}
          </div>

          {DAYS.map((d, dayIdx) => {
            const dayEvents = visibleEvents.filter((e) => e.day === dayIdx);
            const today = dayIdx === todayIndex;
            return (
              <div
                key={d.short}
                className={cn("relative border-l border-white/[0.05]", today && "bg-white/[0.018]")}
              >
                {HOURS.map((h) => (
                  <div key={h} style={{ height: ROW }} className="relative border-b border-white/[0.04] last:border-b-0">
                    <span className="absolute inset-x-0 top-1/2 border-t border-dashed border-white/[0.025]" />
                  </div>
                ))}

                <AnimatePresence initial={true}>
                  {dayEvents.map((ev) => {
                    const top = (ev.startHour - HOURS[0]) * ROW + 2;
                    const height = ev.duration * ROW - 4;
                    const st = TRACK_STYLE[ev.track];
                    const isSelected = selected?.id === ev.id;
                    const order = events.indexOf(ev);
                    return (
                      <motion.button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedId(ev.id)}
                        aria-pressed={isSelected}
                        initial={{ opacity: 0, scale: 0.92, filter: "blur(4px)" }}
                        animate={{
                          opacity: 1,
                          scale: 1,
                          filter: "blur(0px)",
                          transition: reduce
                            ? { duration: 0 }
                            : { type: "spring", bounce: 0.2, visualDuration: 0.4, delay: 0.05 + order * 0.04 },
                        }}
                        exit={{ opacity: 0, scale: 0.94, filter: "blur(4px)", transition: { duration: 0.15 } }}
                        whileTap={reduce ? undefined : { scale: 0.97 }}
                        style={{ top, height }}
                        className={cn(
                          "absolute inset-x-1 z-10 flex cursor-pointer flex-col overflow-hidden rounded-[8px] py-1.5 pl-2.5 pr-1.5 text-left transition-colors focus-visible:outline-2 focus-visible:outline-zinc-300",
                          st.fill,
                          isSelected && cn("ring-1 ring-inset", st.ring)
                        )}
                      >
                        <span className={cn("absolute bottom-1 left-1 top-1 w-[2.5px] rounded-full", st.bar)} />
                        <span className={cn("truncate text-[11px] font-semibold leading-tight tracking-[-0.01em]", st.text)}>
                          {ev.title}
                        </span>
                        {ev.duration >= 1.5 && (
                          <span className="mt-0.5 truncate font-mono text-[9px] tabular-nums text-zinc-400">
                            {formatHour(ev.startHour)}
                          </span>
                        )}
                        {ev.duration >= 2 && (
                          <span className="mt-auto flex items-center -space-x-1">
                            {ev.attendees.slice(0, 3).map((a) => (
                              <span
                                key={a}
                                className={cn(
                                  "grid h-[15px] w-[15px] place-items-center rounded-full text-[7.5px] font-bold ring-[1.5px] ring-[#0b0b0d]",
                                  st.avatar
                                )}
                              >
                                {a[0]}
                              </span>
                            ))}
                            {ev.attendees.length > 3 && (
                              <span className="pl-1.5 font-mono text-[8.5px] text-zinc-500">+{ev.attendees.length - 3}</span>
                            )}
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </AnimatePresence>
              </div>
            );
          })}

          {/* Live now-line */}
          {nowTop !== null && (
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, top: nowTop }}
              className="pointer-events-none absolute left-0 right-0 z-20 flex -translate-y-1/2 items-center"
            >
              <span className="w-[56px] pr-1 text-right">
                <span className="rounded-full bg-rose-500 px-1.5 py-px font-mono text-[8.5px] font-semibold tabular-nums text-white">
                  {nowLabel}
                </span>
              </span>
              <span className="relative -ml-[3px] flex h-[7px] w-[7px]">
                <span className="absolute inset-0 animate-ping rounded-full bg-rose-500 opacity-60 motion-reduce:hidden" />
                <span className="relative h-[7px] w-[7px] rounded-full bg-rose-500" />
              </span>
              <span className="h-px flex-1 bg-gradient-to-r from-rose-500 via-rose-500/60 to-rose-500/10" />
            </motion.div>
          )}
        </div>

        {/* Inspector */}
        <div className="relative h-[62px] border-t border-white/[0.06] bg-white/[0.015] px-4">
          <AnimatePresence mode="popLayout" initial={false}>
            {selected ? (
              <motion.div
                key={selected.id}
                initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -8, filter: "blur(4px)", transition: { duration: 0.12 } }}
                className="flex h-full w-full items-center justify-between gap-3"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className={cn("h-8 w-1 shrink-0 rounded-full", TRACK_STYLE[selected.track].bar)} />
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold tracking-[-0.01em] text-zinc-50">
                      {selected.title}
                    </div>
                    <div className="mt-0.5 flex items-center gap-3 text-[11px] text-zinc-400">
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <Clock className="h-3 w-3 text-zinc-500" />
                        {DAYS[selected.day].short} {formatHour(selected.startHour)} – {formatHour(selected.startHour + selected.duration)}
                      </span>
                      <span className="hidden items-center gap-1 sm:inline-flex">
                        <MapPin className="h-3 w-3 text-zinc-500" />
                        {selected.location}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center">
                  <div className="flex -space-x-1">
                    {selected.attendees.map((a, i) => (
                      <motion.span
                        key={a}
                        title={a}
                        initial={{ opacity: 0, x: -6 }}
                        animate={{ opacity: 1, x: 0, transition: { delay: reduce ? 0 : 0.08 + i * 0.05 } }}
                        className={cn(
                          "grid h-6 w-6 place-items-center rounded-full text-[8.5px] font-bold ring-2 ring-[#0e0e10]",
                          TRACK_STYLE[selected.track].avatar
                        )}
                      >
                        {initials(a)}
                      </motion.span>
                    ))}
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.span
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex h-full items-center text-[12px] text-zinc-500"
              >
                Nothing scheduled on this track
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}
