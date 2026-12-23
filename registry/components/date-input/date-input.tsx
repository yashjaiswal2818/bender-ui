"use client";

import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CalendarDays, ChevronLeft, ChevronRight, CornerDownLeft } from "lucide-react";
import { cn } from "@/lib/utils";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/* ------------------------------------------------------------------ */
/*  Reading a date out of what a person typed. Pure functions, no      */
/*  state, no clock: the caller says what "today" is.                  */
/* ------------------------------------------------------------------ */
// ---- date core start ----

export type DateOrder = "dmy" | "mdy" | "ymd";
export type DatePrefer = "future" | "past" | "closest";

export interface ParseOptions {
  /** How `3/4` and `03/04/2027` are read: day first, month first, or year first. */
  order: DateOrder;
  /** When the year is left out (`dec 25`, `3/4`), which one to pick: the next one, the last one, or the nearest. */
  prefer: DatePrefer;
}

const MONTHS: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};
const WEEKDAYS: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  weds: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};
const NUMBER_WORDS: Record<string, number> = {
  a: 1,
  an: 1,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
};

const alt = (o: Record<string, number>) =>
  Object.keys(o)
    .sort((a, b) => b.length - a.length)
    .join("|");
const MON = alt(MONTHS);
const WKD = alt(WEEKDAYS);
const NUMW = alt(NUMBER_WORDS);

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const daysInMonth = (y: number, m: number) => new Date(y, m + 1, 0).getDate();
export const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
/** Whole days from `b` to `a`, correct across daylight-saving changes. */
export const diffDays = (a: Date, b: Date) => Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / 86400000);
/** Adds months and keeps the day, or the last day of the month when it does not exist (31 Jan + 1 month = 28 Feb). */
export function addMonths(d: Date, n: number): Date {
  const t = new Date(d.getFullYear(), d.getMonth() + n, 1);
  return new Date(t.getFullYear(), t.getMonth(), Math.min(d.getDate(), daysInMonth(t.getFullYear(), t.getMonth())));
}
export const mondayOf = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));
export const iso = (d: Date) => `${String(d.getFullYear()).padStart(4, "0")}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** A real calendar date at local midnight, or null (31 Feb, month 13, year 99999 ...). */
export function makeDate(y: number, m: number, d: number): Date | null {
  if (!Number.isInteger(y) || !Number.isInteger(m) || !Number.isInteger(d) || y < 1000 || y > 9999) return null;
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d ? dt : null;
}

/** Six weeks of days, starting on `weekStart` (0 = Sunday), that contain the whole month. */
export function monthGrid(year: number, month: number, weekStart: number): Date[] {
  const lead = (new Date(year, month, 1).getDay() - weekStart + 7) % 7;
  return Array.from({ length: 42 }, (_, i) => new Date(year, month, 1 - lead + i));
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/(\d)(st|nd|rd|th)\b/g, "$1")
    .replace(/\b(the|of|on)\b/g, " ")
    .replace(/[,;]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function withoutYear(month: number, day: number, today: Date, prefer: DatePrefer): Date | null {
  const found: Date[] = [];
  for (let y = today.getFullYear() - 8; y <= today.getFullYear() + 8; y++) {
    const c = makeDate(y, month, day);
    if (c) found.push(c); // 29 Feb only exists in some years, so look across several
  }
  if (!found.length) return null;
  if (prefer === "future") return found.find((c) => c >= today) ?? null;
  if (prefer === "past") return [...found].reverse().find((c) => c <= today) ?? null;
  return found.reduce((best, c) => (Math.abs(diffDays(c, today)) < Math.abs(diffDays(best, today)) ? c : best));
}

function weekdayDate(today: Date, wd: number, mod: string | undefined, prefer: DatePrefer): Date {
  const offset = (wd + 6) % 7; // Monday = 0
  if (mod === "next") return addDays(mondayOf(today), 7 + offset);
  // "last friday" is the most recent Friday before today (1 to 7 days back), however the week is cut
  if (mod === "last" || mod === "previous") return addDays(today, -(((today.getDay() - wd + 7) % 7) || 7));
  const ahead = addDays(today, (wd - today.getDay() + 7) % 7);
  const behind = addDays(today, -((today.getDay() - wd + 7) % 7));
  if (prefer === "past") return behind;
  if (prefer === "closest") return diffDays(ahead, today) <= diffDays(today, behind) ? ahead : behind;
  return ahead;
}

const year2 = (s: string) => (s.length === 2 ? 2000 + Number(s) : Number(s));

/** The two ways to read `a/b`, the one the locale writes first. When only one of them is a real day (25/12), that one wins. */
const dayMonth = (a: number, b: number, order: DateOrder): [number, number][] => (order === "mdy" ? [[b, a], [a, b]] : [[a, b], [b, a]]);

function calendarDate(t: string, today: Date, opt: ParseOptions): Date | null {
  let m: RegExpMatchArray | null;
  if ((m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/))) return makeDate(+m[1], +m[2], +m[3]);
  if ((m = t.match(/^(\d{4})(\d{2})(\d{2})$/))) return makeDate(+m[1], +m[2], +m[3]);
  if ((m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})$/))) {
    for (const [day, month] of dayMonth(+m[1], +m[2], opt.order)) {
      const d = makeDate(year2(m[3]), month, day);
      if (d) return d;
    }
    return null;
  }
  if ((m = t.match(/^(\d{1,2})[-/.](\d{1,2})$/))) {
    for (const [day, month] of dayMonth(+m[1], +m[2], opt.order)) {
      const d = month >= 1 && month <= 12 ? withoutYear(month, day, today, opt.prefer) : null;
      if (d) return d;
    }
    return null;
  }
  if ((m = t.match(new RegExp(`^(${MON}) (\\d{1,2})(?: (\\d{4}|\\d{2}))?$`)))) {
    return m[3] ? makeDate(year2(m[3]), MONTHS[m[1]], +m[2]) : withoutYear(MONTHS[m[1]], +m[2], today, opt.prefer);
  }
  if ((m = t.match(new RegExp(`^(\\d{1,2}) (${MON})(?: (\\d{4}|\\d{2}))?$`)))) {
    return m[3] ? makeDate(year2(m[3]), MONTHS[m[2]], +m[1]) : withoutYear(MONTHS[m[2]], +m[1], today, opt.prefer);
  }
  return null;
}

const UNIT = "days?|d|weeks?|wks?|w|months?|mos?|years?|yrs?|y";

function shift(today: Date, n: number, unit: string): Date | null {
  const u = unit[0];
  const out = u === "d" ? addDays(today, n) : u === "w" ? addDays(today, n * 7) : u === "m" ? addMonths(today, n) : addMonths(today, n * 12);
  return out.getFullYear() >= 1000 && out.getFullYear() <= 9999 ? out : null;
}

/**
 * Reads a date from free text: `tomorrow`, `next friday`, `in 2 weeks`, `3 days ago`, `dec 25`, `25 dec 2027`,
 * `2027-03-04`, `3/4`, `end of month`. English words only. Returns a date at local midnight, or null when the text
 * is not a date or names a day that does not exist. `ref` is what "today" means.
 */
export function parseDate(input: string, ref: Date, opt: ParseOptions): Date | null {
  if (typeof input !== "string" || !(ref instanceof Date) || Number.isNaN(ref.getTime())) return null;
  const today = startOfDay(ref);
  const t = normalize(input);
  if (!t || t.length > 60) return null;
  let m: RegExpMatchArray | null;

  switch (t) {
    case "today":
    case "now":
      return today;
    case "tomorrow":
    case "tmrw":
    case "tmr":
      return addDays(today, 1);
    case "yesterday":
    case "yday":
      return addDays(today, -1);
    case "day after tomorrow":
      return addDays(today, 2);
    case "day before yesterday":
      return addDays(today, -2);
  }

  if ((m = t.match(/^([+-])\s*(\d{1,4})\s*(d|w|m|y)$/))) return shift(today, (m[1] === "-" ? -1 : 1) * Number(m[2]), m[3]);

  if ((m = t.match(new RegExp(`^(?:in )?(\\d{1,4}|${NUMW}) ?(${UNIT})(?: (ago|from now|later|hence))?$`)))) {
    const sign = m[3] === "ago" ? -1 : 1;
    if (/^in /.test(t) || m[3]) return shift(today, sign * (NUMBER_WORDS[m[1]] ?? Number(m[1])), m[2]);
  }

  if ((m = t.match(/^(this|next|last|previous) (week|month|year)$/))) {
    const sign = m[1] === "next" ? 1 : m[1] === "this" ? 0 : -1;
    return shift(today, sign * (m[2] === "week" ? 7 : 1), m[2] === "week" ? "d" : m[2]);
  }

  if ((m = t.match(new RegExp(`^(?:(this|next|last|previous|coming) )?(${WKD})$`)))) return weekdayDate(today, WEEKDAYS[m[2]], m[1], opt.prefer);

  if ((m = t.match(/^end (week|month|year)$|^eo([wmy])$/))) {
    const k = m[1] ?? { w: "week", m: "month", y: "year" }[m[2] as "w" | "m" | "y"];
    if (k === "week") return addDays(mondayOf(today), 6);
    if (k === "month") return new Date(today.getFullYear(), today.getMonth(), daysInMonth(today.getFullYear(), today.getMonth()));
    return new Date(today.getFullYear(), 11, 31);
  }

  const direct = calendarDate(t, today, opt);
  if (direct) return direct;
  // a weekday in front is allowed and ignored: "fri dec 25 2026" is what the field shows after a pick
  if ((m = t.match(new RegExp(`^(?:${WKD}) (.+)$`)))) return calendarDate(m[1], today, opt);
  return null;
}

/** Which order a locale writes numeric dates in. */
export function orderForLocale(locale: string): DateOrder {
  try {
    const parts = new Intl.DateTimeFormat(locale).formatToParts(new Date(2001, 10, 22));
    const seq = parts.filter((p) => p.type === "day" || p.type === "month" || p.type === "year").map((p) => p.type[0]);
    const s = seq.join("");
    return s === "dmy" || s === "mdy" || s === "ymd" ? s : "mdy";
  } catch {
    return "mdy";
  }
}

/** The first day of the week for a locale as 0 (Sunday) to 6, from the browser when it knows. */
export function weekStartForLocale(locale: string): number {
  try {
    const l = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
    const fd = l.getWeekInfo?.().firstDay ?? l.weekInfo?.firstDay;
    if (typeof fd === "number") return fd % 7;
    return /-US$|^en$|^ja|^pt-BR|^en-CA|^he|^ko|^zh/.test(locale) ? 0 : 1;
  } catch {
    return 0;
  }
}

// ---- date core end ----

/* ------------------------------------------------------------------ */
/*  Display helpers                                                    */
/* ------------------------------------------------------------------ */

interface Fmt {
  short: (d: Date) => string;
  long: (d: Date) => string;
  month: (d: Date) => string;
  narrow: (weekday: number) => string;
  relative: (d: Date, today: Date) => string;
  locale: string;
}

function makeFmt(locale: string): Fmt {
  let loc = locale;
  try {
    new Intl.DateTimeFormat(loc);
  } catch {
    loc = "en-US";
  }
  const short = new Intl.DateTimeFormat(loc, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const long = new Intl.DateTimeFormat(loc, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const month = new Intl.DateTimeFormat(loc, { month: "long", year: "numeric" });
  const narrow = new Intl.DateTimeFormat(loc, { weekday: "narrow" });
  const rtf = new Intl.RelativeTimeFormat(loc, { numeric: "auto" });
  return {
    short: (d) => short.format(d),
    long: (d) => long.format(d),
    month: (d) => month.format(d),
    narrow: (wd) => narrow.format(new Date(2021, 0, 3 + wd)),
    relative: (d, today) => {
      const n = diffDays(d, today);
      const a = Math.abs(n);
      if (a < 14) return rtf.format(n, "day");
      if (a < 70) return rtf.format(Math.round(n / 7), "week");
      if (a < 730) return rtf.format(Math.round(n / 30.44), "month");
      return rtf.format(Math.round(n / 365.25), "year");
    },
    locale: loc,
  };
}

/* ------------------------------------------------------------------ */
/*  The field                                                          */
/* ------------------------------------------------------------------ */

export interface DateInputProps {
  /** The chosen day, for a controlled field. Use `null` for none. */
  value?: Date | null;
  /** The starting day when you do not control the field. Make it with `new Date(2026, 11, 25)`. */
  defaultValue?: Date | null;
  /** Called when a day is committed (Enter, leaving the field, a pick or a quick choice), and with `null` when the field is cleared. */
  onChange?: (date: Date | null) => void;
  /** The earliest day that can be chosen. */
  min?: Date;
  /** The latest day that can be chosen. */
  max?: Date;
  /** Rule out single days, such as weekends or booked dates. */
  isDateDisabled?: (date: Date) => boolean;
  /** Language and region for the way dates are shown and for how `3/4` is read. */
  locale?: string;
  /** How `3/4` is read. Defaults to what the locale writes. */
  order?: DateOrder;
  /** Which year to pick when the text leaves it out: the `future` one (default), the `past` one or the `closest`. */
  prefer?: DatePrefer;
  /** First day of the week, 0 for Sunday. Defaults to what the locale uses. */
  weekStart?: number;
  /** A visible label above the field. */
  label?: string;
  /** Text shown when the field is empty. */
  placeholder?: string;
  /** Shows the quick choices (Today, Tomorrow, Next Monday, In a week, End of month) under the field. */
  suggestions?: boolean;
  disabled?: boolean;
  /** Adds a hidden input with the day as YYYY-MM-DD, so the field works in a plain form. */
  name?: string;
  /** What "today" means. Defaults to the real date; set it to test or to demo a fixed day. */
  now?: Date;
  className?: string;
  "aria-label"?: string;
}

type Draft = { status: "empty" } | { status: "invalid" } | { status: "ok"; date: Date } | { status: "blocked"; date: Date; why: string };

const QUICK: { label: string; text: string }[] = [
  { label: "Today", text: "today" },
  { label: "Tomorrow", text: "tomorrow" },
  { label: "Next Monday", text: "next monday" },
  { label: "In a week", text: "in a week" },
  { label: "End of month", text: "end of month" },
];

export function DateInput({
  value: valueProp,
  defaultValue = null,
  onChange,
  min,
  max,
  isDateDisabled,
  locale = "en-US",
  order,
  prefer = "future",
  weekStart,
  label,
  placeholder = "Try “next friday” or “dec 25”",
  suggestions = true,
  disabled = false,
  name,
  now,
  className,
  "aria-label": ariaLabel,
}: DateInputProps) {
  const controlled = valueProp !== undefined;
  const [inner, setInner] = useState<Date | null>(() => (defaultValue ? startOfDay(defaultValue) : null));
  const value = controlled ? (valueProp ? startOfDay(valueProp) : null) : inner;
  const fmt = useMemo(() => makeFmt(locale), [locale]);
  const ord = order ?? orderForLocale(fmt.locale);
  const ws = weekStart ?? weekStartForLocale(fmt.locale);
  const getNow = () => now ?? new Date();

  const [text, setText] = useState(() => (value ? fmt.short(value) : ""));
  const [dirty, setDirty] = useState(false);
  const [open, setOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [focused, setFocused] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const previewId = useId();
  const popId = useId();
  const valueKey = value ? value.getTime() : null;

  // keep the text in step with a value that changed from outside
  useEffect(() => {
    if (!dirty) setText(value ? fmt.short(value) : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [valueKey, fmt]);

  const blockedWhy = useCallback(
    (d: Date): string | null => {
      if (min && diffDays(d, min) < 0) return `That is before ${fmt.short(startOfDay(min))}`;
      if (max && diffDays(d, max) > 0) return `That is after ${fmt.short(startOfDay(max))}`;
      if (isDateDisabled?.(d)) return "That day is not available";
      return null;
    },
    [min, max, isDateDisabled, fmt],
  );

  const draft: Draft | null = useMemo(() => {
    if (!dirty) return null;
    const t = text.trim();
    if (!t) return { status: "empty" };
    const d = parseDate(t, getNow(), { order: ord, prefer });
    if (!d) return { status: "invalid" };
    const why = blockedWhy(d);
    return why ? { status: "blocked", date: d, why } : { status: "ok", date: d };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dirty, text, ord, prefer, blockedWhy, now]);

  const commit = (d: Date | null) => {
    if (!controlled) setInner(d);
    onChange?.(d ? new Date(d) : null);
    setText(d ? fmt.short(d) : "");
    setDirty(false);
    setNotice(null);
  };

  const finish = () => {
    if (!dirty) return;
    if (draft?.status === "ok") commit(draft.date);
    else if (draft?.status === "empty") commit(null);
    else {
      setNotice(`Couldn’t use “${text.trim()}”${value ? `, kept ${fmt.short(value)}` : ""}`);
      setText(value ? fmt.short(value) : "");
      setDirty(false);
    }
  };

  const quick = (txt: string) => {
    const d = parseDate(txt, getNow(), { order: ord, prefer: "future" });
    if (!d) return;
    const why = blockedWhy(d);
    if (why) {
      setNotice(why);
      return;
    }
    commit(d);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (draft?.status === "ok") commit(draft.date);
      else if (draft?.status === "empty") commit(null);
      else if (draft) setNotice(draft.status === "blocked" ? draft.why : "That doesn’t look like a date yet");
      return;
    }
    if (e.key === "Escape") {
      if (open) {
        setOpen(false);
      } else if (dirty) {
        setText(value ? fmt.short(value) : "");
        setDirty(false);
        setNotice(null);
      }
      return;
    }
    if (e.key === "ArrowDown" && e.altKey) {
      e.preventDefault();
      openCalendar();
      return;
    }
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const base = draft?.status === "ok" || draft?.status === "blocked" ? draft.date : (value ?? startOfDay(getNow()));
      const next = addDays(base, (e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 7 : 1));
      setText(fmt.short(next));
      setDirty(true);
      setNotice(null);
    }
  };

  const [cursor, setCursor] = useState<Date>(() => startOfDay(new Date(2000, 0, 1)));
  const openCalendar = () => {
    if (disabled) return;
    const base = (draft?.status === "ok" || draft?.status === "blocked" ? draft.date : null) ?? value ?? startOfDay(getNow());
    setCursor(base);
    setOpen(true);
  };

  const pick = (d: Date) => {
    const why = blockedWhy(d);
    if (why) return;
    commit(d);
    setOpen(false);
    inputRef.current?.focus();
  };

  // Escape closes the calendar even when focus has dropped to the page (a mouse click on "next month" removes the focused day)
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      inputRef.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const onBlurCapture = (e: React.FocusEvent) => {
    const next = e.relatedTarget as Node | null;
    if (next && (rootRef.current?.contains(next) || popRef.current?.contains(next))) return;
    setFocused(false);
    setOpen(false);
    finish();
  };

  const shown = draft && (draft.status === "ok" || draft.status === "blocked") ? draft.date : value;
  const today = startOfDay(getNow());
  const iso8601 = value ? iso(value) : "";
  const showPreview = draft ? draft.status : value ? "saved" : "hint";

  return (
    <div
      ref={rootRef}
      className={cn("w-full text-left", className)}
      onBlurCapture={onBlurCapture}
      onFocusCapture={() => setFocused(true)}
      onMouseDown={(e) => {
        // Safari and Firefox do not focus a button on click, which would look like the field losing focus
        if ((e.target as HTMLElement).closest("button")) e.preventDefault();
      }}
    >
      {label ? (
        <label htmlFor={`${previewId}-input`} className="mb-1.5 block text-[12px] font-medium text-zinc-500 dark:text-zinc-400">
          {label}
        </label>
      ) : null}
      <div
        ref={fieldRef}
        className={cn(
          "flex h-11 items-center gap-1 rounded-xl bg-white pl-3.5 pr-1.5 ring-1 transition-shadow dark:bg-white/[0.04]",
          showPreview === "invalid" ? "ring-rose-400/60 dark:ring-rose-400/50" : "ring-zinc-200 dark:ring-white/10",
          focused && "ring-2 ring-indigo-500/70 dark:ring-indigo-400/70",
          disabled && "opacity-60",
        )}
      >
        <input
          ref={inputRef}
          id={`${previewId}-input`}
          type="text"
          value={text}
          disabled={disabled}
          autoComplete="off"
          spellCheck={false}
          placeholder={placeholder}
          aria-label={label ? undefined : (ariaLabel ?? "Date")}
          aria-invalid={showPreview === "invalid" || showPreview === "blocked" || undefined}
          aria-describedby={previewId}
          onChange={(e) => {
            setText(e.target.value);
            setDirty(true);
            setNotice(null);
          }}
          onKeyDown={onKeyDown}
          className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-50 dark:placeholder:text-zinc-500"
        />
        <button
          type="button"
          aria-label="Open the calendar"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? popId : undefined}
          disabled={disabled}
          onClick={() => (open ? setOpen(false) : openCalendar())}
          className="grid size-8 shrink-0 place-items-center rounded-lg text-zinc-500 outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-500/70 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50"
        >
          <CalendarDays className="size-[17px]" aria-hidden />
        </button>
      </div>
      {name ? <input type="hidden" name={name} value={iso8601} /> : null}

      <p id={previewId} role="status" aria-live="polite" className="mt-2 flex min-h-[20px] items-center gap-1.5 text-[12.5px] leading-5">
        {notice ? (
          <span className="text-amber-600 dark:text-amber-300">{notice}</span>
        ) : draft?.status === "invalid" ? (
          <span className="text-rose-600 dark:text-rose-300">That doesn’t look like a date. Try “friday”, “in 3 days” or “25 dec”.</span>
        ) : draft?.status === "blocked" ? (
          <span className="text-amber-600 dark:text-amber-300">{draft.why}</span>
        ) : draft?.status === "ok" ? (
          <>
            <span className="font-medium text-zinc-800 dark:text-zinc-100">{fmt.long(draft.date)}</span>
            <span className="text-zinc-400 dark:text-zinc-500">· {fmt.relative(draft.date, today)}</span>
            <span className="ml-auto flex items-center gap-1 text-[11px] text-zinc-400 dark:text-zinc-500">
              <CornerDownLeft className="size-3" aria-hidden />
              Enter
            </span>
          </>
        ) : draft?.status === "empty" ? (
          <span className="text-zinc-400 dark:text-zinc-500">Leave it empty to clear the date</span>
        ) : value ? (
          <>
            <span className="font-medium text-zinc-800 dark:text-zinc-100">{fmt.long(value)}</span>
            <span className="text-zinc-400 dark:text-zinc-500">· {fmt.relative(value, today)}</span>
          </>
        ) : (
          <span className="text-zinc-400 dark:text-zinc-500">Type a day in your own words, or open the calendar</span>
        )}
      </p>

      {suggestions ? (
        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label="Quick choices">
          {QUICK.map((q) => (
            <button
              key={q.label}
              type="button"
              disabled={disabled}
              onClick={() => quick(q.text)}
              className="rounded-lg px-2.5 py-1 text-[12px] font-medium text-zinc-600 outline-none ring-1 ring-zinc-200 transition-colors hover:bg-zinc-50 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-500/70 dark:text-zinc-400 dark:ring-white/10 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100"
            >
              {q.label}
            </button>
          ))}
        </div>
      ) : null}

      {open ? (
        <Calendar
          id={popId}
          popRef={popRef}
          anchor={fieldRef}
          fmt={fmt}
          weekStart={ws}
          today={today}
          selected={shown ?? null}
          cursor={cursor}
          setCursor={setCursor}
          blockedWhy={blockedWhy}
          onPick={pick}
          onToday={() => pick(today)}
          onClear={() => {
            commit(null);
            setOpen(false);
            inputRef.current?.focus();
          }}
          onEscape={() => {
            setOpen(false);
            inputRef.current?.focus();
          }}
        />
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  The calendar that opens under the field                            */
/* ------------------------------------------------------------------ */

interface CalendarProps {
  id: string;
  popRef: React.RefObject<HTMLDivElement | null>;
  anchor: React.RefObject<HTMLDivElement | null>;
  fmt: Fmt;
  weekStart: number;
  today: Date;
  selected: Date | null;
  cursor: Date;
  setCursor: (d: Date) => void;
  blockedWhy: (d: Date) => string | null;
  onPick: (d: Date) => void;
  onToday: () => void;
  onClear: () => void;
  onEscape: () => void;
}

function Calendar({ id, popRef, anchor, fmt, weekStart, today, selected, cursor, setCursor, blockedWhy, onPick, onToday, onClear, onEscape }: CalendarProps) {
  const reduce = Boolean(useReducedMotion());
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const [dark, setDark] = useState(false);
  const [dir, setDir] = useState(1);
  const gridRef = useRef<HTMLDivElement>(null);
  const wantFocus = useRef<string | null>(iso(cursor));
  const view = { y: cursor.getFullYear(), m: cursor.getMonth() };
  const days = useMemo(() => monthGrid(view.y, view.m, weekStart), [view.y, view.m, weekStart]);

  useIsoLayoutEffect(() => {
    const place = () => {
      const el = anchor.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const h = popRef.current?.offsetHeight ?? 380;
      const below = r.bottom + 8 + h <= window.innerHeight || r.top - 8 - h < 0;
      setPos({ top: below ? r.bottom + 8 : r.top - 8 - h, left: Math.max(8, Math.min(r.left, window.innerWidth - 320 - 8)), width: r.width });
    };
    place();
    setDark(Boolean(anchor.current?.closest(".dark")));
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [anchor, popRef]);

  useEffect(() => {
    const t = wantFocus.current;
    if (!t) return;
    const el = gridRef.current?.querySelector<HTMLButtonElement>(`[data-day="${t}"]`);
    if (el) {
      el.focus();
      // the popover is hidden until it has been placed, and a hidden button cannot take focus: keep trying on the next render
      if (document.activeElement === el) wantFocus.current = null;
    }
  });

  const move = (next: Date) => {
    setDir(next.getTime() >= cursor.getTime() ? 1 : -1);
    wantFocus.current = iso(next);
    setCursor(next);
  };
  const stepMonth = (n: number, byMouse: boolean) => {
    const next = addMonths(cursor, n);
    setDir(n);
    // the focused day goes away with its month; after a mouse click keep focus inside the dialog, after a key press leave it on the button
    if (byMouse) wantFocus.current = iso(next);
    setCursor(next);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      onEscape();
      return;
    }
    if (!(e.target as HTMLElement).closest("[data-day]")) return;
    const k = e.key;
    let next: Date | null = null;
    if (k === "ArrowLeft") next = addDays(cursor, -1);
    else if (k === "ArrowRight") next = addDays(cursor, 1);
    else if (k === "ArrowUp") next = addDays(cursor, -7);
    else if (k === "ArrowDown") next = addDays(cursor, 7);
    else if (k === "Home") next = addDays(cursor, -((cursor.getDay() - weekStart + 7) % 7));
    else if (k === "End") next = addDays(cursor, 6 - ((cursor.getDay() - weekStart + 7) % 7));
    else if (k === "PageUp") next = addMonths(cursor, e.shiftKey ? -12 : -1);
    else if (k === "PageDown") next = addMonths(cursor, e.shiftKey ? 12 : 1);
    if (next) {
      e.preventDefault();
      move(next);
    }
  };

  const slide = reduce ? { initial: false as const } : { initial: { opacity: 0, x: dir * 26 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: dir * -26 } };

  if (typeof document === "undefined") return null;
  return createPortal(
    <div className={dark ? "dark" : undefined}>
      <div
        ref={popRef}
        id={id}
        role="dialog"
        aria-label="Choose a date"
        onKeyDown={onKeyDown}
        style={{ position: "fixed", top: pos?.top ?? -9999, left: pos?.left ?? -9999, width: 320, zIndex: 80, visibility: pos ? "visible" : "hidden" }}
        className="rounded-2xl bg-white p-3 shadow-[0_24px_60px_-18px_rgba(15,15,25,0.35),0_0_0_1px_rgba(15,15,25,0.08)] dark:bg-[#15151a] dark:shadow-[0_24px_60px_-18px_rgba(0,0,0,0.9),0_0_0_1px_rgba(255,255,255,0.09)]"
      >
        <div className="flex items-center justify-between px-1 pb-2">
          <button
            type="button"
            aria-label="Previous month"
            onClick={(e) => stepMonth(-1, e.detail > 0)}
            className="grid size-8 place-items-center rounded-lg text-zinc-500 outline-none hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-500/70 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          <p aria-live="polite" className="font-display text-[14px] font-semibold tracking-[-0.01em] text-zinc-900 dark:text-zinc-50">
            {fmt.month(new Date(view.y, view.m, 1))}
          </p>
          <button
            type="button"
            aria-label="Next month"
            onClick={(e) => stepMonth(1, e.detail > 0)}
            className="grid size-8 place-items-center rounded-lg text-zinc-500 outline-none hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-500/70 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50"
          >
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </div>

        <div className="grid grid-cols-7 px-0.5 pb-1" aria-hidden>
          {Array.from({ length: 7 }, (_, i) => (
            <span key={i} className="grid h-7 place-items-center text-[11px] font-medium text-zinc-400 dark:text-zinc-500">
              {fmt.narrow((weekStart + i) % 7)}
            </span>
          ))}
        </div>

        <div className="relative overflow-hidden" style={{ height: 6 * 38 }}>
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              key={`${view.y}-${view.m}`}
              ref={gridRef}
              role="grid"
              aria-label={fmt.month(new Date(view.y, view.m, 1))}
              {...slide}
              transition={{ type: "spring", stiffness: 520, damping: 40 }}
              className="grid grid-cols-7 gap-y-0.5"
            >
              {Array.from({ length: 6 }, (_, row) => (
                <div key={row} role="row" className="contents">
                  {days.slice(row * 7, row * 7 + 7).map((d) => {
                    const inMonth = d.getMonth() === view.m;
                    const isSel = selected ? sameDay(d, selected) : false;
                    const isToday = sameDay(d, today);
                    const off = Boolean(blockedWhy(d));
                    const isCur = sameDay(d, cursor);
                    return (
                      <button
                        key={iso(d)}
                        type="button"
                        role="gridcell"
                        data-day={iso(d)}
                        tabIndex={isCur ? 0 : -1}
                        aria-selected={isSel}
                        aria-disabled={off || undefined}
                        aria-current={isToday ? "date" : undefined}
                        aria-label={fmt.long(d)}
                        onClick={() => !off && onPick(d)}
                        className={cn(
                          "relative mx-auto grid size-9 place-items-center rounded-xl text-[13px] tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-500/70",
                          inMonth ? "text-zinc-800 dark:text-zinc-100" : "text-zinc-300 dark:text-zinc-600",
                          off
                            ? "cursor-not-allowed text-zinc-300 line-through decoration-zinc-300/70 dark:text-zinc-600 dark:decoration-zinc-700"
                            : "hover:bg-zinc-100 dark:hover:bg-white/[0.08]",
                          isSel && "font-semibold text-white hover:bg-transparent dark:text-white dark:hover:bg-transparent",
                        )}
                      >
                        {isSel ? (
                          <motion.span
                            layoutId={`${id}-sel`}
                            aria-hidden
                            className="absolute inset-0 rounded-xl bg-indigo-500 shadow-[0_6px_16px_-6px_rgba(99,102,241,0.8)]"
                            transition={{ type: "spring", stiffness: 520, damping: 38 }}
                          />
                        ) : null}
                        {isToday && !isSel ? (
                          <span aria-hidden className="absolute inset-0 rounded-xl ring-1 ring-inset ring-indigo-500/50 dark:ring-indigo-400/50" />
                        ) : null}
                        <span className="relative">{d.getDate()}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-2 flex items-center justify-between border-t border-zinc-100 pt-2 dark:border-white/[0.07]">
          <button
            type="button"
            onClick={onToday}
            disabled={Boolean(blockedWhy(today))}
            className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-indigo-600 outline-none hover:bg-indigo-50 focus-visible:ring-2 focus-visible:ring-indigo-500/70 disabled:cursor-not-allowed disabled:text-zinc-300 dark:text-indigo-300 dark:hover:bg-indigo-400/10 dark:disabled:text-zinc-600"
          >
            Today
          </button>
          <button
            type="button"
            onClick={onClear}
            className="rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium text-zinc-500 outline-none hover:bg-zinc-100 hover:text-zinc-800 focus-visible:ring-2 focus-visible:ring-indigo-500/70 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
          >
            Clear
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
