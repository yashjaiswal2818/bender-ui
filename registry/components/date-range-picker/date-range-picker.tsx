"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DateRange {
  from: Date | null;
  to: Date | null;
}

export interface DateRangePreset {
  /** Label in the preset list */
  label: string;
  /** Builds the range relative to today */
  range: (today: Date) => DateRange;
}

export interface DateRangePickerProps {
  /** Controlled range */
  value?: DateRange;
  /** Initial range */
  defaultValue?: DateRange;
  /** Called when a range is applied */
  onChange?: (range: DateRange) => void;
  /** Quick ranges on the left */
  presets?: DateRangePreset[];
  /** Start with the panel open */
  defaultOpen?: boolean;
  /** Earliest selectable day */
  minDate?: Date;
  /** Latest selectable day */
  maxDate?: Date;
  /** 0 = Sunday, 1 = Monday */
  weekStartsOn?: 0 | 1;
  /** Selection colour, any CSS colour */
  accent?: string;
  /** Formats dates for the trigger and summary */
  locale?: string;
  /** Which edge of the trigger the panel lines up with */
  align?: "start" | "end";
  /** Additional classes for the trigger */
  className?: string;
}

const DAY = 86_400_000;
const strip = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const same = (a: Date | null, b: Date | null) => !!a && !!b && a.getTime() === b.getTime();
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);
const diff = (a: Date, b: Date) => Math.round((strip(b).getTime() - strip(a).getTime()) / DAY);

export const DEFAULT_PRESETS: DateRangePreset[] = [
  { label: "Today", range: (t) => ({ from: t, to: t }) },
  { label: "Last 7 days", range: (t) => ({ from: addDays(t, -6), to: t }) },
  { label: "Last 30 days", range: (t) => ({ from: addDays(t, -29), to: t }) },
  { label: "This month", range: (t) => ({ from: new Date(t.getFullYear(), t.getMonth(), 1), to: t }) },
  { label: "Last month", range: (t) => ({ from: new Date(t.getFullYear(), t.getMonth() - 1, 1), to: new Date(t.getFullYear(), t.getMonth(), 0) }) },
  { label: "This quarter", range: (t) => ({ from: new Date(t.getFullYear(), Math.floor(t.getMonth() / 3) * 3, 1), to: t }) },
  { label: "Year to date", range: (t) => ({ from: new Date(t.getFullYear(), 0, 1), to: t }) },
];

function Month({
  month,
  weekStartsOn,
  range,
  hover,
  focus,
  today,
  disabled,
  onPick,
  onHover,
  onFocusDay,
  locale,
  idPrefix,
}: {
  idPrefix: string;
  month: Date;
  weekStartsOn: 0 | 1;
  range: DateRange;
  hover: Date | null;
  focus: Date;
  today: Date | null;
  disabled: (d: Date) => boolean;
  onPick: (d: Date) => void;
  onHover: (d: Date | null) => void;
  onFocusDay: (d: Date) => void;
  locale: string;
}) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const lead = (first.getDay() - weekStartsOn + 7) % 7;
  const daysIn = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1))];
  while (cells.length % 7) cells.push(null);
  const names = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(locale, { weekday: "narrow" }).format(new Date(2024, 0, 7 + weekStartsOn + i)));

  // While choosing the end, preview the band up to the hovered day.
  const end = range.to ?? (range.from && hover && hover >= range.from ? hover : null);
  const start = range.from;

  return (
    <div className="w-[252px]">
      <p className="mb-2 text-center text-[13px] font-semibold tracking-[-0.01em] text-stone-900 dark:text-stone-100">
        {new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(month)}
      </p>
      <div className="grid grid-cols-7 text-center text-[11px] font-medium text-stone-400">
        {names.map((n, i) => (
          <span key={i} className="py-1">
            {n}
          </span>
        ))}
      </div>
      <div role="grid" className="grid grid-cols-7 gap-y-0.5">
        {cells.map((d, i) => {
          if (!d) return <span key={i} />;
          const isStart = same(d, start);
          const isEnd = same(d, end);
          const inBand = !!start && !!end && d > start && d < end;
          const col = i % 7;
          const off = disabled(d);
          const isToday = same(d, today);
          const band = (inBand || (isStart && end && !same(start, end)) || (isEnd && start && !same(start, end)));
          return (
            <div
              key={i}
              className={cn(
                "relative flex h-9 items-center justify-center",
                band && "bg-[color-mix(in_oklab,var(--accent)_12%,transparent)]",
                band && (isStart || col === 0 || d.getDate() === 1) && "rounded-l-full",
                band && (isEnd || col === 6 || d.getDate() === new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()) && "rounded-r-full",
                isStart && band && "rounded-l-full",
                !range.to && inBand && "bg-[color-mix(in_oklab,var(--accent)_7%,transparent)]"
              )}
            >
              <button
                type="button"
                tabIndex={same(d, focus) ? 0 : -1}
                data-day={d.getTime()}
                disabled={off}
                aria-label={new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(d)}
                aria-pressed={isStart || isEnd}
                onClick={() => onPick(d)}
                onMouseEnter={() => onHover(d)}
                onFocus={() => onFocusDay(d)}
                className={cn(
                  "relative grid h-9 w-9 cursor-pointer place-items-center rounded-full text-[13px] tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1 dark:focus-visible:ring-offset-stone-900",
                  off && "cursor-not-allowed text-stone-300 line-through dark:text-stone-700",
                  !off && !(isStart || isEnd) && "text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-white/[0.06]",
                  (isStart || isEnd) && "font-semibold text-white"
                )}
              >
                {(isStart || isEnd) && (
                  <motion.span
                    layoutId={`${idPrefix}-${isStart ? "start" : "end"}`}
                    className="absolute inset-0 rounded-full bg-[var(--accent)] shadow-[0_4px_12px_-4px_var(--accent)]"
                    transition={{ type: "spring", bounce: 0.25, visualDuration: 0.3 }}
                  />
                )}
                <span className="relative">{d.getDate()}</span>
                {isToday && <span className={cn("absolute bottom-1 h-1 w-1 rounded-full", isStart || isEnd ? "bg-white" : "bg-[var(--accent)]")} />}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DateRangePicker({
  value,
  defaultValue = { from: null, to: null },
  onChange,
  presets = DEFAULT_PRESETS,
  defaultOpen = false,
  minDate,
  maxDate,
  weekStartsOn = 1,
  accent = "#2f5fd0",
  locale = "en-US",
  align = "start",
  className,
}: DateRangePickerProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [applied, setApplied] = useState<DateRange>(value ?? defaultValue);
  const current = value ?? applied;
  const [draft, setDraft] = useState<DateRange>(current);
  const [open, setOpen] = useState(defaultOpen);
  const [hover, setHover] = useState<Date | null>(null);
  const [today, setToday] = useState<Date | null>(null);
  const [view, setView] = useState(() => new Date((current.from ?? new Date(2026, 0, 1)).getFullYear(), (current.from ?? new Date(2026, 0, 1)).getMonth(), 1));
  const [dir, setDir] = useState(1);
  const [focus, setFocus] = useState<Date>(() => current.from ?? new Date(2026, 0, 1));

  // "Today" is set after mount so the server and browser render the same markup.
  useEffect(() => {
    setToday(strip(new Date()));
  }, []);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => !rootRef.current?.contains(e.target as Node) && setOpen(false);
    window.addEventListener("pointerdown", down);
    return () => window.removeEventListener("pointerdown", down);
  }, [open]);

  const disabled = (d: Date) => (minDate ? d < strip(minDate) : false) || (maxDate ? d > strip(maxDate) : false);
  const fmt = (d: Date, year = false) => new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", ...(year ? { year: "numeric" } : {}) }).format(d);
  const label = (r: DateRange) =>
    !r.from ? "Pick a date range" : !r.to || same(r.from, r.to) ? fmt(r.from, true) : `${fmt(r.from, r.from.getFullYear() !== r.to.getFullYear())} – ${fmt(r.to, true)}`;

  const shift = (n: number) => {
    setDir(n > 0 ? 1 : -1);
    setView((v) => addMonths(v, n));
  };

  const pick = (d: Date) => {
    if (!draft.from || draft.to) setDraft({ from: d, to: null });
    else if (d < draft.from) setDraft({ from: d, to: draft.from });
    else setDraft({ from: draft.from, to: d });
    setFocus(d);
  };

  const moveFocus = (d: Date) => {
    setFocus(d);
    const vEnd = addMonths(view, 2);
    if (d < view) shift(-1);
    else if (d >= vEnd) shift(1);
    requestAnimationFrame(() => rootRef.current?.querySelector<HTMLButtonElement>(`[data-day="${strip(d).getTime()}"]`)?.focus());
  };

  const onGridKey = (e: React.KeyboardEvent) => {
    const map: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in map) {
      e.preventDefault();
      moveFocus(addDays(focus, map[e.key]));
    } else if (e.key === "PageUp" || e.key === "PageDown") {
      e.preventDefault();
      const d = new Date(focus.getFullYear(), focus.getMonth() + (e.key === "PageUp" ? -1 : 1), focus.getDate());
      moveFocus(d);
    } else if (e.key === "Escape") {
      setOpen(false);
      rootRef.current?.querySelector<HTMLButtonElement>(`#${CSS.escape(uid)}-trigger`)?.focus();
    }
  };

  const apply = () => {
    const r = draft.from && !draft.to ? { from: draft.from, to: draft.from } : draft;
    if (value === undefined) setApplied(r);
    onChange?.(r);
    setOpen(false);
  };

  const nights = draft.from && draft.to ? diff(draft.from, draft.to) + 1 : draft.from ? 1 : 0;
  const activePreset = today ? presets.find((p) => {
    const r = p.range(today);
    return same(r.from && strip(r.from), draft.from) && same(r.to && strip(r.to), draft.to);
  }) : undefined;

  return (
    <div ref={rootRef} className="relative inline-block" style={{ ["--accent" as string]: accent }}>
      <button
        id={`${uid}-trigger`}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setDraft(current);
          setOpen((o) => !o);
        }}
        className={cn(
          "inline-flex h-10 cursor-pointer items-center gap-2.5 rounded-xl bg-white pl-3 pr-4 text-[13.5px] font-medium text-stone-800 shadow-[0_0_0_1px_rgba(28,25,23,0.1),0_1px_2px_rgba(28,25,23,0.06)] transition-shadow hover:shadow-[0_0_0_1px_rgba(28,25,23,0.18),0_1px_2px_rgba(28,25,23,0.06)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] dark:bg-stone-900 dark:text-stone-100 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)]",
          className
        )}
      >
        <Calendar className="h-4 w-4 text-[var(--accent)]" />
        <span className="tabular-nums">{label(current)}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Choose a date range"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.99, transition: { duration: 0.12 } }}
            transition={{ type: "spring", bounce: 0.15, visualDuration: 0.35 }}
            className={cn("absolute top-12 z-40 flex overflow-hidden", align === "end" ? "right-0 origin-top-right" : "left-0 origin-top-left", " rounded-2xl bg-white shadow-[0_0_0_1px_rgba(28,25,23,0.08),0_24px_60px_-16px_rgba(28,25,23,0.3)] dark:bg-stone-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_30px_70px_-16px_rgba(0,0,0,0.85)]")}
          >
            <ul className="hidden w-40 shrink-0 flex-col gap-0.5 border-r border-stone-100 bg-stone-50/70 p-2 sm:flex dark:border-white/[0.06] dark:bg-white/[0.02]">
              {presets.map((p) => {
                const on = activePreset === p;
                return (
                  <li key={p.label}>
                    <button
                      type="button"
                      onClick={() => {
                        if (!today) return;
                        const r = p.range(today);
                        const next = { from: r.from && strip(r.from), to: r.to && strip(r.to) };
                        setDraft(next);
                        if (next.to) {
                          const target = new Date(next.to.getFullYear(), next.to.getMonth() - 1, 1);
                          setDir(target > view ? 1 : -1);
                          setView(target);
                        }
                      }}
                      className={cn("relative w-full cursor-pointer rounded-lg px-2.5 py-1.5 text-left text-[12.5px] transition-colors", on ? "font-medium text-stone-900 dark:text-stone-50" : "text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-white/[0.05] dark:hover:text-stone-100")}
                    >
                      {on && <motion.span layoutId={`${uid}-preset`} className="absolute inset-0 rounded-lg bg-white shadow-[0_0_0_1px_rgba(28,25,23,0.08),0_1px_2px_rgba(28,25,23,0.06)] dark:bg-white/[0.08] dark:shadow-none" transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }} />}
                      <span className="relative">{p.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="p-4">
              <div className="relative">
                <button type="button" aria-label="Previous month" onClick={() => shift(-1)} className="absolute left-0 top-0 z-10 grid h-7 w-7 cursor-pointer place-items-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100">
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button type="button" aria-label="Next month" onClick={() => shift(1)} className="absolute right-0 top-0 z-10 grid h-7 w-7 cursor-pointer place-items-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100">
                  <ChevronRight className="h-4 w-4" />
                </button>
                <div className="overflow-hidden" onKeyDown={onGridKey} onMouseLeave={() => setHover(null)}>
                  <AnimatePresence mode="popLayout" initial={false} custom={dir}>
                    <motion.div
                      key={view.getTime()}
                      custom={dir}
                      className="flex gap-6"
                      variants={{
                        enter: (d: number) => ({ x: d * 60, opacity: 0 }),
                        center: { x: 0, opacity: 1 },
                        exit: (d: number) => ({ x: d * -60, opacity: 0 }),
                      }}
                      initial="enter"
                      animate="center"
                      exit="exit"
                      transition={reduce ? { duration: 0 } : { type: "spring", bounce: 0, visualDuration: 0.35 }}
                    >
                      {[0, 1].map((k) => (
                        <div key={k} className={cn(k === 1 && "hidden md:block")}>
                          <Month
                            month={addMonths(view, k)}
                            weekStartsOn={weekStartsOn}
                            range={draft}
                            hover={hover}
                            focus={focus}
                            today={today}
                            disabled={disabled}
                            onPick={pick}
                            onHover={setHover}
                            onFocusDay={setFocus}
                            locale={locale}
                            idPrefix={uid}
                          />
                        </div>
                      ))}
                    </motion.div>
                  </AnimatePresence>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between gap-4 border-t border-stone-100 pt-3 dark:border-white/[0.06]">
                <p className="text-[12.5px] text-stone-500" aria-live="polite">
                  {draft.from ? (
                    <>
                      <span className="font-medium tabular-nums text-stone-800 dark:text-stone-200">{label(draft.to ? draft : { from: draft.from, to: null })}</span>
                      {" · "}
                      <span className="tabular-nums">{nights} {nights === 1 ? "day" : "days"}</span>
                    </>
                  ) : (
                    "Pick a start date"
                  )}
                </p>
                <div className="flex gap-2">
                  <button type="button" onClick={() => setOpen(false)} className="h-8 cursor-pointer rounded-lg px-3 text-[12.5px] font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-white/[0.06] dark:hover:text-stone-100">
                    Cancel
                  </button>
                  <button type="button" disabled={!draft.from} onClick={apply} className="h-8 cursor-pointer rounded-lg bg-[var(--accent)] px-3.5 text-[12.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_2px_6px_-2px_var(--accent)] transition-[filter,transform] hover:brightness-110 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50">
                    Apply
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
