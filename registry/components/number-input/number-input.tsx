"use client";

import React, { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/* ------------------------------------------------------------------ */
/*  Number formatting that follows the locale, and parsing that        */
/*  follows it back. Pure functions, no state.                         */
/* ------------------------------------------------------------------ */
// ---- number logic start ----

interface Fmt {
  prefix: string;
  suffix: string;
  decimal: string;
  group: string;
  minus: string;
  /** Most digits allowed after the decimal point. */
  maxFrac: number;
  /** Digits shown after the decimal point when the field is at rest. */
  restFrac: number;
  locale: string;
}

interface Typed {
  neg: boolean;
  int: string;
  frac: string;
  dec: boolean;
}

const MAX_DIGITS = 15; // beyond this a JavaScript number stops being exact

const grouping = { useGrouping: "always" } as Intl.NumberFormatOptions;

export function decimalsOf(n: number): number {
  if (!Number.isFinite(n)) return 0;
  const s = String(n);
  const e = s.match(/e-(\d+)$/);
  const mantissa = (e ? s.slice(0, e.index) : s).split(".")[1]?.length ?? 0;
  return Math.min(20, mantissa + (e ? parseInt(e[1], 10) : 0));
}

/** Round to a number of decimals without the 0.1 + 0.2 problem. */
export function roundTo(n: number, decimals: number): number {
  const out = Number(n.toFixed(Math.max(0, Math.min(20, decimals))));
  return Object.is(out, -0) ? 0 : out;
}

function makeFmt(locale: string, currency: string | undefined, prefix: string | undefined, suffix: string | undefined, fractionDigits: number | undefined, step: number): Fmt {
  const opts: Intl.NumberFormatOptions = { ...(currency ? { style: "currency", currency, currencyDisplay: "narrowSymbol" } : {}), ...grouping };
  let nf: Intl.NumberFormat;
  try {
    nf = new Intl.NumberFormat(locale, opts);
  } catch {
    // an unknown locale tag falls back to en-US; an unknown currency code to a plain number
    locale = "en-US";
    try {
      nf = new Intl.NumberFormat(locale, opts);
    } catch {
      currency = undefined;
      nf = new Intl.NumberFormat(locale, grouping);
    }
  }
  let pre = "";
  let suf = "";
  let decimal = ".";
  let group = ",";
  let minus = "-";
  let seen = false;
  for (const p of nf.formatToParts(-1234567.5)) {
    if (p.type === "minusSign") minus = p.value;
    else if (p.type === "decimal") decimal = p.value;
    else if (p.type === "group") group = p.value;
    else if (p.type === "integer" || p.type === "fraction") seen = true;
    else if (seen) suf += p.value;
    else pre += p.value;
  }
  const currencyDigits = currency ? nf.resolvedOptions().maximumFractionDigits ?? 2 : 0;
  const restFrac = fractionDigits ?? Math.max(currencyDigits, decimalsOf(step));
  return { prefix: prefix ?? pre, suffix: suffix ?? suf, decimal, group, minus, maxFrac: restFrac, restFrac, locale };
}

function fmtInt(digits: string, f: Fmt): string {
  const clean = digits.replace(/^0+(?=\d)/, "") || "0";
  return new Intl.NumberFormat(f.locale, { maximumFractionDigits: 0, ...grouping }).format(Number(clean));
}

/** Read what a person typed or pasted: any mix of digits, the locale's decimal mark, a minus and stray symbols. */
function parseTyped(text: string, f: Fmt, allowNeg: boolean): Typed {
  let neg = false;
  let int = "";
  let frac = "";
  let dec = false;
  for (const ch of text) {
    if (ch >= "0" && ch <= "9") {
      if (int.length + frac.length >= MAX_DIGITS) continue;
      if (dec) {
        if (frac.length < f.maxFrac) frac += ch;
      } else int += ch;
    } else if (ch === f.minus || ch === "-" || ch === "−") {
      if (allowNeg && int === "" && frac === "" && !dec) neg = true;
    } else if (ch === f.decimal || (ch === "." && f.group !== ".")) {
      if (!dec && f.maxFrac > 0) dec = true;
    }
  }
  return { neg, int, frac, dec };
}

/** What the field shows while it is being edited: grouped digits, with the decimal part exactly as typed. */
function compose(p: Typed, f: Fmt): string {
  const hasBody = p.int !== "" || p.dec || p.frac !== "";
  if (!hasBody) return p.neg ? f.minus : "";
  return (p.neg ? f.minus : "") + f.prefix + fmtInt(p.int || "0", f) + (p.dec ? f.decimal + p.frac : "") + f.suffix;
}

function typedToNumber(p: Typed): number | null {
  // a lone decimal point reads as 0 (the field shows "0."), a lone minus as nothing yet
  if (p.int === "" && p.frac === "" && !p.dec) return null;
  const n = Number(`${p.neg ? "-" : ""}${p.int || "0"}${p.frac ? "." + p.frac : ""}`);
  if (!Number.isFinite(n)) return null;
  return Object.is(n, -0) ? 0 : n;
}

/** What the field shows at rest: fixed decimals, grouping, symbol. */
function formatRest(v: number | null, f: Fmt): string {
  if (v === null || !Number.isFinite(v)) return "";
  const abs = Math.abs(v);
  const maxF = Math.max(f.restFrac, Math.min(8, decimalsOf(abs)));
  const body = new Intl.NumberFormat(f.locale, { minimumFractionDigits: f.restFrac, maximumFractionDigits: maxF, ...grouping }).format(abs);
  return (v < 0 ? f.minus : "") + f.prefix + body + f.suffix;
}

/** How many digits and decimal marks sit before the caret. A leading "." counts the "0" the field puts in front of it. */
function typedCount(p: Typed): number {
  return p.int.length + p.frac.length + (p.dec ? 1 : 0) + (p.int === "" && p.dec ? 1 : 0);
}

/** Where the caret belongs in `text` after `count` digits and decimal marks. */
function caretAfter(text: string, count: number, f: Fmt): number {
  const lo = text.startsWith(f.minus) ? f.minus.length + f.prefix.length : f.prefix.length;
  const hi = f.suffix && text.endsWith(f.suffix) ? text.length - f.suffix.length : text.length;
  if (count <= 0) return Math.min(Math.max(lo, 0), text.length);
  let seen = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if ((ch >= "0" && ch <= "9") || ch === f.decimal) seen++;
    if (seen === count) return Math.min(i + 1, hi);
  }
  return hi;
}

// ---- number logic end ----

export interface NumberInputProps {
  /** The number, for a controlled field. `null` means empty. */
  value?: number | null;
  /** The starting number for an uncontrolled field. */
  defaultValue?: number | null;
  /** Called with the new number (or `null` when the field is emptied) on every keystroke, step and drag. */
  onChange?: (value: number | null) => void;
  /** Smallest allowed number. Typing past it is fine until you leave the field, then it snaps back. */
  min?: number;
  /** Largest allowed number. */
  max?: number;
  /** How far the arrow keys, the buttons and a drag move the number. */
  step?: number;
  /** Move for Shift + arrow and Page Up / Page Down. Defaults to ten steps. */
  largeStep?: number;
  /** Digits after the decimal point when the field rests. Defaults to what the currency or the step needs. */
  fractionDigits?: number;
  /** A currency code such as "USD" or "INR". The right symbol goes in the right place for the locale. */
  currency?: string;
  /** A BCP 47 tag such as "en-IN" or "de-DE". Default "en-US", so the server and the browser agree. */
  locale?: string;
  /** Text before the number, such as "~". Replaces the currency symbol if you set both. */
  prefix?: string;
  /** Text after the number, such as "%" or " kg". */
  suffix?: string;
  /** A word at the left of the field. Drag it sideways to change the number. */
  label?: string;
  /** Let people drag the label to scrub the number. Needs a label. */
  scrub?: boolean;
  /** Show the − and + buttons. Hold one to repeat. */
  controls?: boolean;
  /** Mark the field as wrong from outside (for example after a failed submit). */
  invalid?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  placeholder?: string;
  /** Adds a hidden input with the plain number, so the field works in a normal form. */
  name?: string;
  id?: string;
  "aria-label"?: string;
  className?: string;
}

export function NumberInput({
  value,
  defaultValue = null,
  onChange,
  min,
  max,
  step = 1,
  largeStep,
  fractionDigits,
  currency,
  locale = "en-US",
  prefix,
  suffix,
  label,
  scrub = true,
  controls = true,
  invalid = false,
  disabled = false,
  readOnly = false,
  placeholder,
  name,
  id,
  "aria-label": ariaLabel,
  className,
}: NumberInputProps) {
  const autoId = useId();
  const inputId = id ?? `num-${autoId.replace(/:/g, "")}`;
  const inputRef = useRef<HTMLInputElement>(null);
  const f = useMemo(() => makeFmt(locale, currency, prefix, suffix, fractionDigits, step), [locale, currency, prefix, suffix, fractionDigits, step]);
  const allowNeg = min === undefined || min < 0;
  const big = largeStep ?? step * 10;

  const controlled = value !== undefined;
  const [inner, setInner] = useState<number | null>(defaultValue);
  const cur = controlled ? (value as number | null) : inner;
  const [text, setText] = useState(() => formatRest(cur, f));
  const [scrubbing, setScrubbing] = useState(false);
  const [delta, setDelta] = useState(0);

  // Everything the handlers need, kept current without re-binding them.
  const live = useRef({ cur, f, min, max, step, big, controlled, onChange, allowNeg });
  live.current = { cur, f, min, max, step, big, controlled, onChange, allowNeg };
  const focused = useRef(false);
  const startValue = useRef<number | null>(cur);
  const caret = useRef<number | null>(null);

  const clamp = useCallback((n: number) => {
    const { min: lo, max: hi } = live.current;
    if (lo !== undefined && n < lo) n = lo;
    if (hi !== undefined && n > hi) n = hi;
    return n;
  }, []);

  const emit = useCallback((n: number | null) => {
    if (!live.current.controlled) setInner(n);
    live.current.onChange?.(n);
    live.current.cur = n;
  }, []);

  // Outside changes (a controlled value, a new locale) redraw the text, unless the person is mid-sentence on the same number.
  useEffect(() => {
    const mine = typedToNumber(parseTyped(text, f, allowNeg));
    if (!focused.current || mine !== cur) setText(formatRest(cur, f));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cur, f]);

  useIsoLayoutEffect(() => {
    const el = inputRef.current;
    if (caret.current !== null && el && document.activeElement === el) {
      el.setSelectionRange(caret.current, caret.current);
    }
    caret.current = null;
  }, [text]);

  const setNumber = useCallback(
    (n: number | null) => {
      emit(n);
      setText(formatRest(n, live.current.f));
    },
    [emit],
  );

  const stepBy = useCallback(
    (dir: 1 | -1, size: number) => {
      const { cur: c, f: ff, step: st } = live.current;
      const decimals = Math.max(decimalsOf(st), decimalsOf(size), c === null ? 0 : decimalsOf(c));
      const base = c ?? 0;
      const next = clamp(roundTo(base + dir * size, Math.min(decimals, ff.maxFrac)));
      if (next !== c) setNumber(next);
      else setText(formatRest(next, ff));
    },
    [clamp, setNumber],
  );

  const commit = useCallback(() => {
    const { f: ff, allowNeg: neg } = live.current;
    const n = typedToNumber(parseTyped(inputRef.current?.value ?? "", ff, neg));
    if (n === null) {
      setText("");
      if (live.current.cur !== null) emit(null);
      return;
    }
    const fixed = clamp(roundTo(n, ff.maxFrac));
    setText(formatRest(fixed, ff));
    if (fixed !== live.current.cur) emit(fixed);
  }, [clamp, emit]);

  const onInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = e.target;
    const before = parseTyped(el.value.slice(0, el.selectionStart ?? el.value.length), f, allowNeg);
    const count = typedCount(before);
    const p = parseTyped(el.value, f, allowNeg);
    const next = compose(p, f);
    caret.current = caretAfter(next, count, f);
    setText(next);
    const n = typedToNumber(p);
    if (n !== live.current.cur) emit(n);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled || readOnly) return;
    const el = e.currentTarget;
    const k = e.key;
    const mult = e.shiftKey ? 10 : e.altKey ? 0.1 : 1;
    if (k === "ArrowUp" || k === "ArrowDown") {
      e.preventDefault();
      stepBy(k === "ArrowUp" ? 1 : -1, step * mult);
    } else if (k === "PageUp" || k === "PageDown") {
      e.preventDefault();
      stepBy(k === "PageUp" ? 1 : -1, big);
    } else if (k === "Home" && min !== undefined && !e.shiftKey) {
      e.preventDefault();
      setNumber(min);
    } else if (k === "End" && max !== undefined && !e.shiftKey) {
      e.preventDefault();
      setNumber(max);
    } else if (k === "Enter") {
      commit();
    } else if (k === "Escape") {
      if (startValue.current !== live.current.cur) setNumber(startValue.current);
    } else if ((k === "Backspace" || k === "Delete") && el.selectionStart === el.selectionEnd) {
      // A separator or symbol is not a character the person typed: step over it so the next press removes a digit.
      const pos = el.selectionStart ?? 0;
      const ch = k === "Backspace" ? el.value[pos - 1] : el.value[pos];
      if (ch !== undefined && !(ch >= "0" && ch <= "9") && ch !== f.decimal && ch !== f.minus) {
        e.preventDefault();
        const to = k === "Backspace" ? pos - 1 : pos + 1;
        el.setSelectionRange(to, to);
      }
    }
  };

  // The wheel changes the number only while the field has focus, so scrolling past it never edits it.
  useEffect(() => {
    const el = inputRef.current;
    if (!el || disabled || readOnly) return;
    const wheel = (e: WheelEvent) => {
      if (document.activeElement !== el || e.ctrlKey || e.deltaY === 0) return;
      e.preventDefault();
      stepBy(e.deltaY < 0 ? 1 : -1, live.current.step * (e.shiftKey ? 10 : 1));
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [disabled, readOnly, stepBy]);

  // Hold − or + to repeat: a pause, then steady steps that speed up.
  const hold = useRef<{ t?: ReturnType<typeof setTimeout>; n: number }>({ n: 0 });
  const stopHold = useCallback(() => {
    if (hold.current.t) clearTimeout(hold.current.t);
    hold.current = { n: 0 };
  }, []);
  useEffect(() => stopHold, [stopHold]);
  const startHold = (dir: 1 | -1) => (e: React.PointerEvent) => {
    if (disabled || readOnly || e.button !== 0) return;
    e.preventDefault();
    inputRef.current?.focus({ preventScroll: true });
    stepBy(dir, live.current.step);
    hold.current.n = 0;
    const tick = () => {
      stepBy(dir, live.current.step);
      hold.current.n++;
      hold.current.t = setTimeout(tick, hold.current.n > 10 ? 40 : 85);
    };
    hold.current.t = setTimeout(tick, 380);
  };

  // Drag the label sideways to scrub: every 6 pixels is one step, Shift is ten times faster, Alt ten times finer.
  const drag = useRef<{ x: number; acc: number; from: number } | null>(null);
  const onScrubDown = (e: React.PointerEvent<HTMLLabelElement>) => {
    if (!scrub || disabled || readOnly || e.button !== 0) return;
    drag.current = { x: e.clientX, acc: 0, from: live.current.cur ?? 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    setScrubbing(true);
    setDelta(0);
  };
  const onScrubMove = (e: React.PointerEvent<HTMLLabelElement>) => {
    const d = drag.current;
    if (!d) return;
    d.acc += e.clientX - d.x;
    d.x = e.clientX;
    const whole = Math.trunc(d.acc / 6);
    if (whole === 0) return;
    d.acc -= whole * 6;
    const size = live.current.step * (e.shiftKey ? 10 : e.altKey ? 0.1 : 1);
    stepBy(whole > 0 ? 1 : -1, size * Math.abs(whole));
    setDelta(roundTo((live.current.cur ?? 0) - d.from, Math.max(f.maxFrac, decimalsOf(step))));
  };
  const onScrubEnd = (e: React.PointerEvent<HTMLLabelElement>) => {
    if (!drag.current) return;
    drag.current = null;
    setScrubbing(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
    inputRef.current?.focus({ preventScroll: true });
  };

  const outOfRange = cur !== null && ((min !== undefined && cur < min) || (max !== undefined && cur > max));
  const bad = invalid || outOfRange;
  const atMin = cur !== null && min !== undefined && cur <= min;
  const atMax = cur !== null && max !== undefined && cur >= max;
  const inputMode = f.maxFrac === 0 && !allowNeg ? "numeric" : allowNeg ? "text" : "decimal";

  return (
    <div
      data-scrubbing={scrubbing || undefined}
      data-invalid={bad || undefined}
      className={cn(
        "group/num relative flex h-11 w-full items-stretch rounded-xl bg-white text-zinc-900 ring-1 ring-zinc-200 transition-shadow dark:bg-white/[0.04] dark:text-zinc-100 dark:ring-white/[0.09]",
        "focus-within:ring-2 focus-within:ring-indigo-500 dark:focus-within:ring-indigo-400/80",
        bad && "ring-red-500/70 focus-within:ring-red-500 dark:ring-red-400/70 dark:focus-within:ring-red-400",
        scrubbing && "ring-2 ring-indigo-500 dark:ring-indigo-400/80",
        disabled && "opacity-50",
        className,
      )}
    >
      {label && (
        <label
          htmlFor={inputId}
          onPointerDown={onScrubDown}
          onPointerMove={onScrubMove}
          onPointerUp={onScrubEnd}
          onPointerCancel={onScrubEnd}
          className={cn(
            "flex select-none items-center rounded-l-xl pl-3.5 pr-1 text-[12.5px] font-medium text-zinc-500 dark:text-zinc-500",
            scrub && !disabled && !readOnly && "cursor-ew-resize touch-none hover:text-zinc-800 dark:hover:text-zinc-300",
            scrubbing && "text-indigo-600 dark:text-indigo-300",
          )}
        >
          {label}
        </label>
      )}

      <input
        ref={inputRef}
        id={inputId}
        type="text"
        role="spinbutton"
        inputMode={inputMode}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        value={text}
        placeholder={placeholder}
        disabled={disabled}
        readOnly={readOnly}
        aria-label={label ? undefined : ariaLabel}
        aria-invalid={bad || undefined}
        aria-valuenow={cur ?? undefined}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuetext={text || undefined}
        onChange={onInput}
        onKeyDown={onKeyDown}
        onFocus={(e) => {
          focused.current = true;
          startValue.current = live.current.cur;
          if (e.currentTarget.matches(":focus-visible")) e.currentTarget.select();
        }}
        onBlur={() => {
          focused.current = false;
          commit();
        }}
        className={cn(
          "min-w-0 flex-1 bg-transparent px-2.5 text-[14px] font-medium tabular-nums outline-none placeholder:font-normal placeholder:text-zinc-400 dark:placeholder:text-zinc-600",
          !label && "pl-3.5",
          !controls && "pr-3.5",
          label && "text-right",
        )}
      />
      {name && <input type="hidden" name={name} value={cur ?? ""} />}

      {controls && (
        <div className="flex items-stretch divide-x divide-zinc-200 overflow-hidden rounded-r-xl border-l border-zinc-200 dark:divide-white/[0.07] dark:border-white/[0.07]">
          {(
            [
              ["Decrease", -1, <Minus key="m" className="size-3.5" />, atMin],
              ["Increase", 1, <Plus key="p" className="size-3.5" />, atMax],
            ] as const
          ).map(([lab, dir, icon, stop]) => (
            <button
              key={lab}
              type="button"
              tabIndex={-1}
              aria-label={lab}
              disabled={disabled || readOnly || stop}
              onPointerDown={startHold(dir)}
              onPointerUp={stopHold}
              onPointerLeave={stopHold}
              onPointerCancel={stopHold}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  stepBy(dir, step);
                }
              }}
              className="flex w-9 items-center justify-center text-zinc-500 outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-900 active:bg-zinc-200 disabled:pointer-events-none disabled:opacity-35 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100 dark:active:bg-white/[0.1]"
            >
              {icon}
            </button>
          ))}
        </div>
      )}

      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute -top-8 left-2 rounded-md bg-indigo-500 px-1.5 py-0.5 text-[11.5px] font-semibold tabular-nums text-white shadow-lg transition-opacity duration-150 motion-reduce:transition-none",
          scrubbing && delta !== 0 ? "opacity-100" : "opacity-0",
        )}
      >
        {delta > 0 ? "+" : ""}
        {delta}
      </span>
    </div>
  );
}

export default NumberInput;
