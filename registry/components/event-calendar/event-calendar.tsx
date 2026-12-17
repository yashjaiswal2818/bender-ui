"use client";

import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/* ------------------------------------------------------------------ */
/*  Dates and layout. Days are whole numbers (days since 1970-01-01), */
/*  so there are no time zones and no daylight-saving surprises.       */
/* ------------------------------------------------------------------ */
// ---- calendar logic start ----

export type EventColor = "indigo" | "emerald" | "amber" | "rose" | "sky" | "violet";

export interface CalendarEvent {
  id: string;
  title: string;
  /** First day, as "YYYY-MM-DD". */
  start: string;
  /** Last day, as "YYYY-MM-DD", inclusive. Leave out for a one-day event. */
  end?: string;
  /** Optional start time such as "10:30", shown on one-day events. */
  time?: string;
  color?: EventColor;
}

const DAY_MS = 86_400_000;
const pad2 = (n: number) => String(n).padStart(2, "0");

/** "2026-12-14" to a day number. NaN if it is not a date. */
export function toDay(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return NaN;
  return Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY_MS);
}

/** A day number back to "YYYY-MM-DD". */
export function fromDay(n: number): string {
  const d = new Date(n * DAY_MS);
  return `${String(d.getUTCFullYear()).padStart(4, "0")}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;
}

/** 0 = Sunday ... 6 = Saturday. */
export const weekdayOf = (day: number) => (((day + 4) % 7) + 7) % 7;

/** "YYYY-MM" for the month a day falls in. */
export const monthOf = (day: number) => fromDay(day).slice(0, 7);

export const monthFirstDay = (ym: string) => toDay(`${ym}-01`);

export function shiftMonth(ym: string, delta: number): string {
  const [y, m] = ym.split("-").map(Number);
  const t = y * 12 + (m - 1) + delta;
  return `${String(Math.floor(t / 12)).padStart(4, "0")}-${pad2((t % 12) + 1)}`;
}

/** Six weeks of seven day numbers, starting on `weekStartsOn`. Always six rows so the calendar never changes height. */
export function monthGrid(ym: string, weekStartsOn: number): number[][] {
  const first = monthFirstDay(ym);
  const start = first - ((weekdayOf(first) - weekStartsOn + 7) % 7);
  return Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => start + w * 7 + d));
}

export interface Seg {
  event: CalendarEvent;
  /** Column 0 to 6 where the bar starts in this week. */
  col: number;
  span: number;
  lane: number;
  /** The event started before this week / carries on after it. */
  leftOpen: boolean;
  rightOpen: boolean;
}

/**
 * Stack a week's events into lanes. When there are more lanes than `maxLanes`, the last visible lane is given up
 * to a "+N more" line, and `hidden[col]` says how many events that column is not showing.
 */
export function layoutWeek(events: CalendarEvent[], w0: number, maxLanes: number): { segs: Seg[]; hidden: number[]; counts: number[] } {
  const w6 = w0 + 6;
  const items = events
    .map((e) => {
      const s = toDay(e.start);
      const en = toDay(e.end ?? e.start);
      return { e, s, en: Math.max(s, Number.isFinite(en) ? en : s) };
    })
    .filter((x) => Number.isFinite(x.s) && x.s <= w6 && x.en >= w0);
  items.sort(
    (a, b) =>
      Math.max(a.s, w0) - Math.max(b.s, w0) ||
      b.en - b.s - (a.en - a.s) ||
      (a.e.time ?? "").localeCompare(b.e.time ?? "") ||
      a.e.id.localeCompare(b.e.id),
  );
  const laneEnd: number[] = [];
  const placed = items.map((it) => {
    const col = Math.max(it.s, w0) - w0;
    const last = Math.min(it.en, w6) - w0;
    let lane = laneEnd.findIndex((end) => end < col);
    if (lane === -1) {
      lane = laneEnd.length;
      laneEnd.push(last);
    } else laneEnd[lane] = last;
    return { it, col, last, lane };
  });
  const visible = laneEnd.length > maxLanes ? maxLanes - 1 : maxLanes;
  const segs: Seg[] = [];
  const hidden = new Array<number>(7).fill(0);
  const counts = new Array<number>(7).fill(0);
  for (const { it, col, last, lane } of placed) {
    for (let c = col; c <= last; c++) counts[c]++;
    if (lane < visible) segs.push({ event: it.e, col, span: last - col + 1, lane, leftOpen: it.s < w0, rightOpen: it.en > w6 });
    else for (let c = col; c <= last; c++) hidden[c]++;
  }
  return { segs, hidden, counts };
}

// ---- calendar logic end ----

const COLORS: Record<EventColor, { bar: string; text: string; dot: string }> = {
  indigo: { bar: "bg-indigo-500/15 hover:bg-indigo-500/25 border-indigo-500", text: "text-indigo-900 dark:text-indigo-100", dot: "bg-indigo-500" },
  emerald: {
    bar: "bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500",
    text: "text-emerald-900 dark:text-emerald-100",
    dot: "bg-emerald-500",
  },
  amber: { bar: "bg-amber-500/15 hover:bg-amber-500/25 border-amber-500", text: "text-amber-900 dark:text-amber-100", dot: "bg-amber-500" },
  rose: { bar: "bg-rose-500/15 hover:bg-rose-500/25 border-rose-500", text: "text-rose-900 dark:text-rose-100", dot: "bg-rose-500" },
  sky: { bar: "bg-sky-500/15 hover:bg-sky-500/25 border-sky-500", text: "text-sky-900 dark:text-sky-100", dot: "bg-sky-500" },
  violet: { bar: "bg-violet-500/15 hover:bg-violet-500/25 border-violet-500", text: "text-violet-900 dark:text-violet-100", dot: "bg-violet-500" },
};

export const eventDot = (c: EventColor | undefined) => COLORS[c ?? "indigo"].dot;

const LANE = 23; // height of one event bar plus its gap
const HEAD = 30; // room for the date number

export interface EventCalendarProps {
  /** Every event. The calendar never edits this; it tells you what changed. */
  events: CalendarEvent[];
  /** The month being shown, "YYYY-MM", for a controlled calendar. */
  month?: string;
  /** The first month to show. Defaults to the month of the first event, then to this month. */
  defaultMonth?: string;
  onMonthChange?: (month: string) => void;
  /** The chosen day, "YYYY-MM-DD", for a controlled calendar. */
  selected?: string | null;
  defaultSelected?: string | null;
  /** Called when a day is clicked or chosen with the keyboard. */
  onSelect?: (day: string) => void;
  /** Called when an event is clicked or chosen with Enter. */
  onEventClick?: (event: CalendarEvent) => void;
  /** Called after an event is dragged to another day (or moved with the keyboard). Update your events here. */
  onEventMove?: (event: CalendarEvent, start: string, end: string | undefined) => void;
  /** 0 = Sunday, 1 = Monday ... Default 1. */
  weekStartsOn?: number;
  /** BCP 47 tag for month and weekday names. Default "en-US". */
  locale?: string;
  /** Today as "YYYY-MM-DD", for a fixed demo or tests. Defaults to the real date once the page has loaded. */
  today?: string;
  /** Bars to show in a day before it says "+N more". Default 3. */
  maxLanes?: number;
  className?: string;
}

const todayLocal = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};

export function EventCalendar({
  events,
  month: monthProp,
  defaultMonth,
  onMonthChange,
  selected: selectedProp,
  defaultSelected = null,
  onSelect,
  onEventClick,
  onEventMove,
  weekStartsOn = 1,
  locale = "en-US",
  today: todayProp,
  maxLanes = 3,
  className,
}: EventCalendarProps) {
  const uid = useId();
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [realToday, setRealToday] = useState<string | undefined>();
  useEffect(() => {
    setMounted(true);
    setRealToday(todayLocal());
  }, []);
  const today = todayProp ?? realToday;

  // month and selected day: controlled when a prop is given, otherwise kept here
  const [monthState, setMonthState] = useState(() => defaultMonth ?? (events[0] ? events[0].start.slice(0, 7) : todayLocal().slice(0, 7)));
  const month = monthProp ?? monthState;
  const [selState, setSelState] = useState<string | null>(defaultSelected);
  const selected = selectedProp !== undefined ? selectedProp : selState;
  const [dir, setDir] = useState(1);
  const setMonth = useCallback(
    (m: string) => {
      setDir(m >= month ? 1 : -1);
      setMonthState(m);
      onMonthChange?.(m);
    },
    [month, onMonthChange],
  );

  const weeks = useMemo(() => monthGrid(month, weekStartsOn), [month, weekStartsOn]);
  const fmt = useMemo(() => {
    const mk = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...o, timeZone: "UTC" });
    return {
      title: mk({ month: "long", year: "numeric" }),
      weekday: mk({ weekday: "short" }),
      full: mk({ weekday: "long", day: "numeric", month: "long", year: "numeric" }),
      short: mk({ weekday: "long", day: "numeric", month: "long" }),
    };
  }, [locale]);
  const label = (d: number, f: "title" | "weekday" | "full" | "short") => fmt[f].format(new Date(d * DAY_MS));

  // ---- moving events: by pointer, or by keyboard (Space picks up, arrows move, Space drops, Esc cancels) ----
  const [drag, setDrag] = useState<{ id: string; offset: number; mode: "pointer" | "keys" } | null>(null);
  const dragRef = useRef<{ id: string; x: number; y: number; grab: number; moved: boolean; offset: number } | null>(null);
  const suppressClick = useRef(false);
  const [announce, setAnnounce] = useState("");
  const refocus = useRef<string | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const shifted = useCallback((e: CalendarEvent, offset: number) => {
    const s = toDay(e.start) + offset;
    const en = e.end ? toDay(e.end) + offset : undefined;
    return { ...e, start: fromDay(s), end: en === undefined ? undefined : fromDay(en) };
  }, []);

  const shownEvents = useMemo(() => (drag ? events.map((e) => (e.id === drag.id ? shifted(e, drag.offset) : e)) : events), [events, drag, shifted]);
  const layouts = useMemo(() => weeks.map((w) => layoutWeek(shownEvents, w[0], maxLanes)), [weeks, shownEvents, maxLanes]);

  const dayAt = (x: number, y: number): number | null => {
    for (const el of document.elementsFromPoint(x, y)) {
      const d = (el as HTMLElement).dataset?.day;
      if (d && gridRef.current?.contains(el)) return toDay(d);
    }
    return null;
  };

  const finish = (ev: CalendarEvent, offset: number) => {
    if (offset === 0) return;
    const moved = shifted(ev, offset);
    onEventMove?.(ev, moved.start, moved.end);
    setAnnounce(`${ev.title} moved to ${label(toDay(moved.start), "full")}`);
  };

  // The newest props, for the window listeners below (they outlive the render that started the drag).
  const latest = useRef({ onEventMove, label, events, shifted });
  latest.current = { onEventMove, label, events, shifted };

  // A dragged bar changes week rows, which makes React replace its element and drops pointer capture, so the drag
  // listens on the window for as long as the button is down.
  const onBarDown = (e: React.PointerEvent<HTMLButtonElement>, ev: CalendarEvent, col: number, w0: number) => {
    if (e.button !== 0 || drag?.mode === "keys") return;
    const state = { id: ev.id, x: e.clientX, y: e.clientY, grab: dayAt(e.clientX, e.clientY) ?? w0 + col, moved: false, offset: 0 };
    dragRef.current = state;
    const move = (m: PointerEvent) => {
      if (!state.moved && Math.hypot(m.clientX - state.x, m.clientY - state.y) < 5) return;
      state.moved = true;
      const day = dayAt(m.clientX, m.clientY);
      if (day === null) return;
      const offset = day - state.grab;
      if (offset !== state.offset || !dragRef.current?.moved) {
        state.offset = offset;
        setDrag({ id: state.id, offset, mode: "pointer" });
      }
    };
    const end = (u: PointerEvent) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      dragRef.current = null;
      if (state.moved) {
        suppressClick.current = true;
        setTimeout(() => (suppressClick.current = false), 0);
        const original = latest.current.events.find((x) => x.id === state.id);
        if (original && u.type === "pointerup" && state.offset !== 0) {
          const moved = latest.current.shifted(original, state.offset);
          latest.current.onEventMove?.(original, moved.start, moved.end);
          setAnnounce(`${original.title} moved to ${latest.current.label(toDay(moved.start), "full")}`);
        }
      }
      setDrag(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const onBarKey = (e: React.KeyboardEvent<HTMLButtonElement>, ev: CalendarEvent) => {
    const k = e.key;
    refocus.current = ev.id; // a bar that moves to another week is a new element, so put focus back on it
    if (k === " ") {
      e.preventDefault();
      if (drag?.mode === "keys" && drag.id === ev.id) {
        finish(ev, drag.offset);
        setDrag(null);
      } else {
        setDrag({ id: ev.id, offset: 0, mode: "keys" });
        setAnnounce(`Picked up ${ev.title}, ${label(toDay(ev.start), "short")}. Arrow keys move it, Space drops it, Escape cancels.`);
      }
    } else if (drag?.mode === "keys" && drag.id === ev.id) {
      const step = k === "ArrowLeft" ? -1 : k === "ArrowRight" ? 1 : k === "ArrowUp" ? -7 : k === "ArrowDown" ? 7 : 0;
      if (step) {
        e.preventDefault();
        const offset = drag.offset + step;
        setDrag({ ...drag, offset });
        setAnnounce(label(toDay(ev.start) + offset, "short"));
      } else if (k === "Escape") {
        e.preventDefault();
        setDrag(null);
        setAnnounce(`${ev.title} put back`);
      }
    }
  };

  // ---- the grid: one day is in the tab order, arrow keys move between days ----
  const [focusDay, setFocusDay] = useState<string | null>(null);
  const wantFocus = useRef(false);
  const onScreen = (d: string | null | undefined) => (d && weeks.some((w) => w.includes(toDay(d))) ? d : null);
  const rovingDay = onScreen(focusDay) ?? onScreen(selected) ?? onScreen(today && monthOf(toDay(today)) === month ? today : null) ?? `${month}-01`;

  const pick = (d: string) => {
    if (selectedProp === undefined) setSelState(d);
    onSelect?.(d);
  };
  const goDay = (d: number) => {
    const s = fromDay(d);
    wantFocus.current = true;
    setFocusDay(s);
    if (monthOf(d) !== month) setMonth(monthOf(d));
  };
  useEffect(() => {
    if (!wantFocus.current || !focusDay) return;
    wantFocus.current = false;
    // during a month change the old grid is still on screen for a moment and has some of the same days, so look in the new one
    gridRef.current?.querySelector<HTMLElement>(`[data-grid-month="${month}"] [data-day="${focusDay}"]`)?.focus();
  }, [focusDay, month]);

  useIsoLayoutEffect(() => {
    const id = refocus.current;
    if (!id) return;
    refocus.current = null;
    const el = gridRef.current?.querySelector<HTMLElement>(`[data-event="${CSS.escape(id)}"]`);
    if (el && document.activeElement !== el) el.focus({ preventScroll: true });
  });

  const onCellKey = (e: React.KeyboardEvent<HTMLElement>, d: number) => {
    const k = e.key;
    const col = (weekdayOf(d) - weekStartsOn + 7) % 7;
    let to: number | null = null;
    if (k === "ArrowLeft") to = d - 1;
    else if (k === "ArrowRight") to = d + 1;
    else if (k === "ArrowUp") to = d - 7;
    else if (k === "ArrowDown") to = d + 7;
    else if (k === "Home") to = d - col;
    else if (k === "End") to = d - col + 6;
    else if (k === "PageUp" || k === "PageDown") {
      const target = shiftMonth(monthOf(d), k === "PageUp" ? -1 : 1);
      const day = Number(fromDay(d).slice(8));
      const last = monthFirstDay(shiftMonth(target, 1)) - 1;
      to = Math.min(monthFirstDay(target) + day - 1, last);
    } else if (k === "Enter" || k === " ") {
      e.preventDefault();
      pick(fromDay(d));
      return;
    }
    if (to !== null) {
      e.preventDefault();
      goDay(to);
    }
  };

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => weeks[0][i]), [weeks]);
  const slide = mounted && !reduce;
  const gridSlide = {
    enter: (d: number) => ({ x: slide ? d * 28 : 0, opacity: 0 }),
    center: { x: 0, opacity: 1 },
    exit: (d: number) => ({ x: slide ? d * -28 : 0, opacity: 0 }),
  };
  const titleSlide = {
    enter: (d: number) => ({ y: slide ? d * 16 : 0, opacity: 0 }),
    center: { y: 0, opacity: 1 },
    exit: (d: number) => ({ y: slide ? d * -16 : 0, opacity: 0 }),
  };

  return (
    <div
      data-event-calendar
      className={cn(
        "w-full overflow-hidden rounded-2xl bg-white text-zinc-900 ring-1 ring-zinc-200 dark:bg-[#0d0d10] dark:text-zinc-100 dark:ring-white/[0.08]",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 px-4 pb-3 pt-4">
        <div className="relative h-7 min-w-[170px] overflow-hidden">
          <AnimatePresence initial={false} mode="popLayout" custom={dir}>
            <motion.h2
              key={month}
              data-month-title
              aria-live="polite"
              custom={dir}
              variants={titleSlide}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 font-display text-[19px] font-semibold leading-7 tracking-[-0.02em]"
            >
              {label(monthFirstDay(month), "title")}
            </motion.h2>
          </AnimatePresence>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => today && setMonth(today.slice(0, 7))}
            disabled={!today}
            className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-zinc-600 outline-none transition-colors hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-40 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:focus-visible:ring-indigo-400/80"
          >
            Today
          </button>
          {([-1, 1] as const).map((dir) => (
            <button
              key={dir}
              type="button"
              aria-label={dir < 0 ? "Previous month" : "Next month"}
              onClick={() => setMonth(shiftMonth(month, dir))}
              className="flex size-8 items-center justify-center rounded-lg text-zinc-600 outline-none transition-colors hover:bg-zinc-100 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-zinc-400 dark:hover:bg-white/[0.06] dark:focus-visible:ring-indigo-400/80"
            >
              {dir < 0 ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[640px]">
          <div className="grid grid-cols-7 border-y border-zinc-200 dark:border-white/[0.07]" aria-hidden>
            {days.map((d) => (
              <div key={d} className="px-2.5 py-2 text-[11.5px] font-medium uppercase tracking-[0.06em] text-zinc-500">
                {label(d, "weekday")}
              </div>
            ))}
          </div>

          <div ref={gridRef} role="grid" aria-label={label(monthFirstDay(month), "title")} className="relative h-[calc(6*112px)]">
            <AnimatePresence initial={false} mode="popLayout" custom={dir}>
              <motion.div
                key={month}
                data-grid-month={month}
                custom={dir}
                variants={gridSlide}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-0"
              >
                {weeks.map((week, wi) => {
                  const { segs, hidden, counts } = layouts[wi];
                  return (
                    <div key={week[0]} className="relative h-[112px]">
                      <div role="row" className="grid h-full grid-cols-7">
                        {week.map((d, ci) => {
                          const iso = fromDay(d);
                          const inMonth = monthOf(d) === month;
                          const isToday = iso === today;
                          const isSel = iso === selected;
                          return (
                            <div
                              key={d}
                              role="gridcell"
                              data-day={iso}
                              aria-selected={isSel}
                              aria-current={isToday ? "date" : undefined}
                              aria-label={`${label(d, "full")}${counts[ci] ? `, ${counts[ci]} event${counts[ci] > 1 ? "s" : ""}` : ""}`}
                              tabIndex={iso === rovingDay ? 0 : -1}
                              onClick={() => pick(iso)}
                              onFocus={() => setFocusDay(iso)}
                              onKeyDown={(e) => onCellKey(e, d)}
                              className={cn(
                                "relative cursor-pointer border-b border-r border-zinc-200 outline-none transition-colors dark:border-white/[0.06]",
                                ci === 6 && "border-r-0",
                                !inMonth && "bg-zinc-50/70 dark:bg-white/[0.015]",
                                inMonth && [0, 6].includes(weekdayOf(d)) && "bg-zinc-50/40 dark:bg-white/[0.012]",
                                "hover:bg-indigo-500/[0.05] focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 dark:focus-visible:ring-indigo-400/80",
                                isSel && "bg-indigo-500/[0.08] dark:bg-indigo-400/[0.09]",
                              )}
                            >
                              <span
                                className={cn(
                                  "absolute left-2 top-1.5 flex size-6 items-center justify-center rounded-full text-[12.5px] font-medium tabular-nums",
                                  inMonth ? "text-zinc-800 dark:text-zinc-200" : "text-zinc-400 dark:text-zinc-600",
                                  isToday && "bg-indigo-600 font-semibold text-white dark:bg-indigo-500",
                                )}
                              >
                                {Number(iso.slice(8))}
                              </span>
                              {hidden[ci] > 0 && (
                                <span
                                  data-more
                                  className="absolute inset-x-1.5 bottom-1.5 truncate rounded px-1.5 text-[11.5px] font-medium text-zinc-500 dark:text-zinc-400"
                                >
                                  +{hidden[ci]} more
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <div className="pointer-events-none absolute inset-0">
                        {segs.map((s) => {
                          const c = COLORS[s.event.color ?? "indigo"];
                          const grabbed = drag?.id === s.event.id;
                          const single = s.span === 1 && !s.leftOpen && !s.rightOpen;
                          return (
                            <button
                              key={`${s.event.id}-${week[0]}`}
                              type="button"
                              data-event={s.event.id}
                              data-dragging={grabbed || undefined}
                              aria-label={`${s.event.title}${s.event.time ? ` at ${s.event.time}` : ""}, ${label(toDay(s.event.start), "short")}${s.event.end && s.event.end !== s.event.start ? ` to ${label(toDay(s.event.end), "short")}` : ""}. Space to pick up and move.`}
                              aria-describedby={`${uid}-help`}
                              onPointerDown={(e) => onBarDown(e, s.event, s.col, week[0])}
                              onKeyDown={(e) => onBarKey(e, events.find((x) => x.id === s.event.id) ?? s.event)}
                              onBlur={() => {
                                if (drag?.mode !== "keys" || drag.id !== s.event.id) return;
                                // leaving for somewhere else cancels the move; the bar re-mounting in another week does not
                                setTimeout(() => {
                                  const a = document.activeElement as HTMLElement | null;
                                  if (a?.dataset?.event !== s.event.id) setDrag((d) => (d?.mode === "keys" ? null : d));
                                }, 0);
                              }}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (suppressClick.current) return;
                                onEventClick?.(events.find((x) => x.id === s.event.id) ?? s.event);
                              }}
                              style={{
                                left: `calc(${(s.col / 7) * 100}% + 3px)`,
                                width: `calc(${(s.span / 7) * 100}% - 6px)`,
                                top: HEAD + s.lane * LANE,
                                height: LANE - 3,
                              }}
                              className={cn(
                                "pointer-events-auto absolute flex touch-none select-none items-center gap-1 truncate border-l-[3px] px-1.5 text-left text-[12px] font-medium outline-none",
                                "transition-[left,top,width,box-shadow,transform] duration-150 motion-reduce:transition-none",
                                "focus-visible:ring-2 focus-visible:ring-indigo-500 dark:focus-visible:ring-indigo-300",
                                c.bar,
                                c.text,
                                s.leftOpen ? "rounded-l-none border-l-0 pl-2" : "rounded-l-md",
                                s.rightOpen ? "rounded-r-none" : "rounded-r-md",
                                grabbed ? "z-20 cursor-grabbing shadow-lg ring-1 ring-indigo-400/60" : "cursor-grab",
                              )}
                            >
                              {single && s.event.time && <span className="shrink-0 tabular-nums opacity-70">{s.event.time}</span>}
                              <span className="truncate">{s.event.title}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      <p id={`${uid}-help`} className="sr-only">
        Press Space to pick this event up, the arrow keys to move it by a day or a week, Space to drop it and Escape to cancel.
      </p>
      <div aria-live="polite" role="status" className="sr-only" data-announce>
        {announce}
      </div>
    </div>
  );
}

export default EventCalendar;
