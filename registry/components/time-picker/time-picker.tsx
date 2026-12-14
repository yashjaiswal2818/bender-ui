"use client";

import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Clock } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TimePickerProps {
  /** Controlled time as 24-hour `"HH:mm"`, or `null` when empty */
  value?: string | null;
  /** Time to start with when you do not control it */
  defaultValue?: string | null;
  /** Called with `"HH:mm"` once hours and minutes are both set, and with `null` when either is cleared */
  onChange?: (value: string | null) => void;
  /** Show a 12-hour clock with AM and PM, or a 24-hour clock */
  hourCycle?: 12 | 24;
  /** Minutes between the choices on the dial, and the step for the arrow keys on the minutes. Any minute can still be typed. */
  minuteStep?: number;
  /** Earliest time allowed, as `"HH:mm"` */
  min?: string;
  /** Latest time allowed, as `"HH:mm"` */
  max?: string;
  /** Quick picks shown under the dial, as `"HH:mm"` */
  presets?: string[];
  /** Turns the field off */
  disabled?: boolean;
  /** Name for a hidden input, so the time is sent with a form as `"HH:mm"` */
  name?: string;
  /** Accessible name for the field */
  label?: string;
  /** Additional classes */
  className?: string;
}

type Cycle = 12 | 24;
type State = { h: number | null; m: number | null; pm: boolean }; // h is 0–23

const pad = (n: number) => String(n).padStart(2, "0");
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

function parseHM(v: string | null | undefined): { h: number; m: number } | null {
  if (!v) return null;
  const x = /^(\d{1,2}):(\d{2})$/.exec(v.trim());
  if (!x) return null;
  const h = Number(x[1]);
  const m = Number(x[2]);
  return h <= 23 && m <= 59 ? { h, m } : null;
}

function toState(v: string | null | undefined, keepPm: boolean): State {
  const p = parseHM(v);
  return p ? { h: p.h, m: p.m, pm: p.h >= 12 } : { h: null, m: null, pm: keepPm };
}

const toValue = (s: State) => (s.h !== null && s.m !== null ? `${pad(s.h)}:${pad(s.m)}` : null);
const minutesOf = (v: string | undefined, fallback: number) => {
  const p = parseHM(v);
  return p ? p.h * 60 + p.m : fallback;
};

function format(h: number, m: number, cycle: Cycle) {
  if (cycle === 24) return `${pad(h)}:${pad(m)}`;
  return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? "PM" : "AM"}`;
}

/** Reads "2:30 pm", "14:05", "930", "9am" and similar. Without am or pm the hour is taken as written, on a 24-hour clock. */
function parseLoose(text: string): { h: number; m: number } | null {
  const x = /^\s*(\d{1,2})(?::?(\d{2}))?\s*([ap])?\.?m?\.?\s*$/i.exec(text);
  if (!x) return null;
  let h = Number(x[1]);
  const m = x[2] ? Number(x[2]) : 0;
  if (m > 59 || h > 23) return null;
  if (x[3]) {
    if (h > 12 || h === 0) return null;
    h = (h % 12) + (x[3].toLowerCase() === "p" ? 12 : 0);
  }
  return { h, m };
}

export function TimePicker({
  value,
  defaultValue = null,
  onChange,
  hourCycle = 12,
  minuteStep = 5,
  min,
  max,
  presets,
  disabled = false,
  name,
  label = "Time",
  className,
}: TimePickerProps) {
  const cycle = hourCycle;
  const [state, setState] = useState<State>(() => toState(value === undefined ? defaultValue : value, false));
  const emitted = useRef<string | null>(toValue(state));
  const stateRef = useRef(state);
  stateRef.current = state;
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"hour" | "minute">("hour");
  const rootRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialRef = useRef<HTMLDivElement>(null);
  const segs = useRef<(HTMLSpanElement | null)[]>([]);
  const typing = useRef<{ seg: number; text: string; timer: number }>({
    seg: -1,
    text: "",
    timer: 0,
  });
  const popId = useId();
  const step = clamp(Math.round(minuteStep) || 1, 1, 30);

  // follow a controlled value, but only when it really differs from what we last reported
  useEffect(() => {
    if (value === undefined) return;
    const incoming = value ?? null;
    if (incoming === emitted.current) return;
    emitted.current = incoming;
    setState((s) => toState(incoming, s.pm));
  }, [value]);

  const minM = minutesOf(min, 0);
  const maxM = minutesOf(max, 24 * 60 - 1);
  const allowed = (h: number, m: number) => h * 60 + m >= minM && h * 60 + m <= maxM;
  const hourOk = (h: number) => h * 60 + 59 >= minM && h * 60 <= maxM;
  const current = toValue(state);
  const invalid = current !== null && !allowed(state.h as number, state.m as number);

  const commit = (next: State) => {
    stateRef.current = next;
    setState(next);
    const v = toValue(next);
    if (v !== emitted.current) {
      emitted.current = v;
      onChange?.(v);
    }
  };

  /* ---- setting the parts ---- */
  const displayHour = state.h === null ? null : cycle === 12 ? state.h % 12 || 12 : state.h;
  const withHour = (d: number, s: State = stateRef.current): State => {
    const h = cycle === 12 ? (d % 12) + (s.pm ? 12 : 0) : d;
    return { ...s, h, pm: h >= 12 };
  };
  const withMinute = (m: number, s: State = stateRef.current): State => ({
    ...s,
    m,
  });
  const withMeridiem = (pm: boolean, s: State = stateRef.current): State =>
    s.h === null ? { ...s, pm } : { ...s, h: (s.h % 12) + (pm ? 12 : 0), pm };

  const focusSeg = (i: number) => {
    const last = cycle === 12 ? 2 : 1;
    segs.current[clamp(i, 0, last)]?.focus();
  };
  const resetTyping = () => {
    window.clearTimeout(typing.current.timer);
    typing.current = { seg: -1, text: "", timer: 0 };
  };

  const typeDigit = (seg: 0 | 1, digit: string) => {
    const t = typing.current;
    let text = t.seg === seg ? t.text + digit : digit;
    let n = parseInt(text, 10);
    const hi = seg === 0 ? (cycle === 12 ? 12 : 23) : 59;
    const lo = seg === 0 && cycle === 12 ? 1 : 0;
    if (n > hi) {
      text = digit;
      n = parseInt(digit, 10);
    }
    const done = text.length >= 2 || n * 10 > hi;
    if (n >= lo) commit(seg === 0 ? withHour(n) : withMinute(n));
    window.clearTimeout(t.timer);
    if (done) {
      typing.current = { seg: -1, text: "", timer: 0 };
      focusSeg(seg + 1);
    } else {
      typing.current = {
        seg,
        text,
        timer: window.setTimeout(resetTyping, 1400),
      };
    }
  };

  const nudge = (seg: number, dir: 1 | -1) => {
    const s = stateRef.current;
    if (seg === 0) {
      const d = s.h === null ? null : cycle === 12 ? s.h % 12 || 12 : s.h;
      const next =
        d === null
          ? dir > 0
            ? cycle === 12
              ? 12
              : 0
            : cycle === 12
              ? 11
              : 23
          : cycle === 12
            ? ((d - 1 + dir + 12) % 12) + 1
            : (d + dir + 24) % 24;
      commit(withHour(next, s));
    } else if (seg === 1) {
      const m = s.m;
      const lastStep = Math.floor(59 / step) * step;
      const next =
        m === null
          ? dir > 0
            ? 0
            : lastStep
          : dir > 0
            ? (m % step === 0 ? m + step : Math.ceil(m / step) * step) % 60
            : (m % step === 0 ? m - step : Math.floor(m / step) * step + 60) % 60;
      commit(withMinute(next < 0 ? lastStep : next, s));
    } else {
      commit(withMeridiem(!s.pm, s));
    }
  };

  const onSegKey = (e: React.KeyboardEvent, seg: number) => {
    if (disabled || e.ctrlKey || e.metaKey) return;
    const k = e.key;
    if (k.startsWith("Arrow")) resetTyping(); // digits typed before an arrow key do not carry over
    if (k === "ArrowRight") focusSeg(seg + 1);
    else if (k === "ArrowLeft") focusSeg(seg - 1);
    else if (k === "ArrowUp") nudge(seg, 1);
    else if (k === "ArrowDown" && e.altKey) openPopover();
    else if (k === "ArrowDown") nudge(seg, -1);
    else if (k === "Backspace" || k === "Delete") {
      resetTyping();
      if (seg === 0) commit({ ...stateRef.current, h: null });
      else if (seg === 1) commit({ ...stateRef.current, m: null });
    } else if (/^\d$/.test(k) && seg < 2) typeDigit(seg as 0 | 1, k);
    else if (seg === 2 && /^[ap]$/i.test(k)) commit(withMeridiem(k.toLowerCase() === "p"));
    else return;
    e.preventDefault();
  };

  const onPaste = (e: React.ClipboardEvent) => {
    const t = parseLoose(e.clipboardData.getData("text"));
    if (!t) return;
    e.preventDefault();
    commit({ h: t.h, m: t.m, pm: t.h >= 12 });
  };

  /* ---- the popover ---- */
  const openPopover = () => {
    if (disabled) return;
    setMode("hour");
    setOpen(true);
  };
  const closePopover = (returnFocus: boolean) => {
    setOpen(false);
    if (returnFocus) triggerRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      // the popover lives in document.body, so it is checked on its own
      if (!rootRef.current?.contains(t) && !popRef.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pickHour = (h24: number) => {
    const s = stateRef.current;
    const next = { ...s, h: h24, pm: h24 >= 12 };
    commit(next);
  };
  const pickMinute = (m: number) => commit(withMinute(m));

  const bounds = useMemo(
    () => ({
      min: min && parseHM(min) ? format(parseHM(min)!.h, parseHM(min)!.m, cycle) : null,
      max: max && parseHM(max) ? format(parseHM(max)!.h, parseHM(max)!.m, cycle) : null,
    }),
    [min, max, cycle],
  );

  const seg = (i: number, label: string, shown: string, now: number | undefined, lo: number, hi: number, valueText: string) => (
    <span
      ref={(el) => {
        segs.current[i] = el;
      }}
      role="spinbutton"
      tabIndex={disabled ? -1 : 0}
      aria-label={label}
      aria-valuemin={lo}
      aria-valuemax={hi}
      aria-valuenow={now}
      aria-valuetext={valueText}
      aria-disabled={disabled || undefined}
      onKeyDown={(e) => onSegKey(e, i)}
      onBlur={resetTyping}
      onFocus={() => {
        if (typing.current.seg !== i) resetTyping();
      }}
      className={cn(
        "min-w-[1.6em] cursor-text select-none rounded-md px-1 py-0.5 text-center text-[15px] font-medium tabular-nums outline-none transition-colors",
        "focus:bg-indigo-500 focus:text-white",
        now === undefined ? "text-zinc-400 dark:text-zinc-500" : "text-zinc-900 dark:text-zinc-100",
        disabled && "cursor-not-allowed opacity-50",
      )}
    >
      {shown}
    </span>
  );

  return (
    <div ref={rootRef} className={cn("relative inline-block", className)}>
      <div
        ref={groupRef}
        role="group"
        aria-label={label}
        onPaste={onPaste}
        className={cn(
          "inline-flex h-11 items-center gap-0.5 rounded-xl bg-white pl-2.5 pr-1.5 ring-1 transition-shadow dark:bg-white/[0.05]",
          invalid ? "ring-red-400/80" : "ring-zinc-200 focus-within:ring-2 focus-within:ring-indigo-400/80 dark:ring-white/10",
          invalid && "focus-within:ring-2",
          disabled && "opacity-60",
        )}
      >
        {seg(
          0,
          "Hours",
          displayHour === null ? "––" : pad(displayHour),
          displayHour ?? undefined,
          cycle === 12 ? 1 : 0,
          cycle === 12 ? 12 : 23,
          displayHour === null ? "empty" : String(displayHour),
        )}
        <span aria-hidden className="select-none text-[15px] font-medium text-zinc-400 dark:text-zinc-500">
          :
        </span>
        {seg(1, "Minutes", state.m === null ? "––" : pad(state.m), state.m ?? undefined, 0, 59, state.m === null ? "empty" : String(state.m))}
        {cycle === 12 ? (
          <span className="ml-0.5">{seg(2, "AM or PM", state.pm ? "PM" : "AM", state.pm ? 1 : 0, 0, 1, state.pm ? "PM" : "AM")}</span>
        ) : null}
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          aria-label="Open the time picker"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? popId : undefined}
          onClick={() => (open ? closePopover(false) : openPopover())}
          className="ml-1.5 grid h-8 w-8 place-items-center rounded-lg text-zinc-500 outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-400/80 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
        >
          <Clock className="h-4 w-4" />
        </button>
      </div>

      {name ? <input type="hidden" name={name} value={current ?? ""} /> : null}

      {invalid ? (
        <p role="alert" className="mt-1.5 text-[12px] text-red-500 dark:text-red-400">
          {bounds.min && bounds.max
            ? `Pick a time from ${bounds.min} to ${bounds.max}`
            : bounds.min
              ? `Pick a time from ${bounds.min}`
              : `Pick a time up to ${bounds.max}`}
        </p>
      ) : null}

      <AnimatePresence>
        {open ? (
          <Popover
            key="pop"
            id={popId}
            popRef={popRef}
            dialRef={dialRef}
            anchorRef={groupRef}
            cycle={cycle}
            step={step}
            mode={mode}
            setMode={setMode}
            state={state}
            displayHour={displayHour}
            presets={presets}
            allowed={allowed}
            hourOk={hourOk}
            onPickHour={pickHour}
            onPickMinute={pickMinute}
            onMeridiem={(pm) => commit(withMeridiem(pm))}
            onPreset={(v) => {
              const p = parseHM(v);
              if (p) commit({ h: p.h, m: p.m, pm: p.h >= 12 });
            }}
            onClose={closePopover}
          />
        ) : null}
      </AnimatePresence>
    </div>
  );
}

/* ─────────────── the popover with the dial ─────────────── */

const SIZE = 232;
const C = SIZE / 2;
const R_OUT = 92;
const R_IN = 60;
const DISC = 36;

function polar(angleDeg: number, r: number) {
  const a = (angleDeg * Math.PI) / 180;
  return { x: C + r * Math.sin(a), y: C - r * Math.cos(a) };
}

function Popover({
  id,
  popRef,
  dialRef,
  anchorRef,
  cycle,
  step,
  mode,
  setMode,
  state,
  displayHour,
  presets,
  allowed,
  hourOk,
  onPickHour,
  onPickMinute,
  onMeridiem,
  onPreset,
  onClose,
}: {
  id: string;
  popRef: React.RefObject<HTMLDivElement | null>;
  dialRef: React.RefObject<HTMLDivElement | null>;
  anchorRef: React.RefObject<HTMLDivElement | null>;
  cycle: Cycle;
  step: number;
  mode: "hour" | "minute";
  setMode: (m: "hour" | "minute") => void;
  state: State;
  displayHour: number | null;
  presets?: string[];
  allowed: (h: number, m: number) => boolean;
  hourOk: (h: number) => boolean;
  onPickHour: (h24: number) => void;
  onPickMinute: (m: number) => void;
  onMeridiem: (pm: boolean) => void;
  onPreset: (v: string) => void;
  onClose: (returnFocus: boolean) => void;
}) {
  const reduce = Boolean(useReducedMotion());
  const dragging = useRef(false);
  const spin = useRef(0);

  /* The popover is drawn in document.body, so no card or modal can clip it. It sits under the field, or above it when there is more room
     there, and follows the field while the page scrolls or resizes. */
  const [pos, setPos] = useState<{
    left: number;
    top: number;
    above: boolean;
  } | null>(null);
  useLayoutEffect(() => {
    let raf = 0;
    const tick = () => {
      const a = anchorRef.current;
      const p = popRef.current;
      if (a && p) {
        const r = a.getBoundingClientRect();
        const h = p.offsetHeight;
        const w = p.offsetWidth;
        const below = window.innerHeight - r.bottom - 8;
        const room = r.top - 8;
        const above = below < h + 8 && room > below;
        const top = clamp(above ? r.top - h - 8 : r.bottom + 8, 8, Math.max(8, window.innerHeight - h - 8));
        const left = clamp(r.left, 8, Math.max(8, window.innerWidth - w - 8));
        setPos((prev) => (prev && prev.left === left && prev.top === top && prev.above === above ? prev : { left, top, above }));
      }
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [anchorRef, popRef]);
  const placed = pos !== null;
  useEffect(() => {
    if (placed) dialRef.current?.focus({ preventScroll: true });
  }, [placed, dialRef]);
  // a portal leaves the `dark` scope behind, so carry it over
  const dark = Boolean(anchorRef.current?.closest(".dark"));

  /* the hand: where it points and how long it is */
  let angle: number | null = null;
  let radius = R_OUT;
  if (mode === "hour" && state.h !== null) {
    angle = (state.h % 12) * 30;
    radius = cycle === 24 && (state.h === 0 || state.h > 12) ? R_IN : R_OUT;
  } else if (mode === "minute" && state.m !== null) {
    angle = state.m * 6;
  }
  // always take the short way round
  if (angle !== null) {
    const d = ((((angle - spin.current) % 360) + 540) % 360) - 180;
    spin.current = spin.current + d;
  }
  const rot = spin.current;
  const label =
    mode === "hour"
      ? cycle === 24
        ? state.h === null
          ? ""
          : pad(state.h)
        : displayHour === null
          ? ""
          : String(displayHour)
      : state.m === null
        ? ""
        : pad(state.m);

  const hourItems = useMemo(() => {
    const out: { h24: number; text: string; angle: number; r: number }[] = [];
    for (let i = 0; i < 12; i++) {
      const shown = i === 0 ? 12 : i;
      out.push({
        h24: cycle === 12 ? (shown % 12) + (state.pm ? 12 : 0) : shown,
        text: String(shown),
        angle: i * 30,
        r: R_OUT,
      });
    }
    // 24-hour clock: the inner ring holds the afternoon, with 00 where 12 is on the outer ring
    if (cycle === 24) {
      for (let i = 0; i < 12; i++)
        out.push({
          h24: i === 0 ? 0 : i + 12,
          text: i === 0 ? "00" : String(i + 12),
          angle: i * 30,
          r: R_IN,
        });
    }
    return out;
  }, [cycle, state.pm]);

  const pointTo = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360;
    if (mode === "hour") {
      const idx = Math.round(deg / 30) % 12;
      let h24: number;
      if (cycle === 12) {
        const d = idx === 0 ? 12 : idx;
        h24 = (d % 12) + (state.pm ? 12 : 0);
      } else {
        const inner = Math.hypot(dx, dy) / (r.width / 2) < (R_IN + R_OUT) / 2 / C;
        h24 = inner ? (idx === 0 ? 0 : idx + 12) : idx === 0 ? 12 : idx;
      }
      if (hourOk(h24)) onPickHour(h24);
    } else {
      const m = (Math.round(Math.round(deg / 6) / step) * step) % 60;
      if (state.h === null || allowed(state.h, m)) onPickMinute(m);
    }
  };

  const onDialKey = (e: React.KeyboardEvent) => {
    const k = e.key;
    const dir = k === "ArrowUp" || k === "ArrowRight" ? 1 : k === "ArrowDown" || k === "ArrowLeft" ? -1 : 0;
    if (dir) {
      e.preventDefault();
      if (mode === "hour") {
        // the hours on this dial, in the order they sit round it: 12, 1 … 11 (this half of the day), or 0 … 23
        const list = cycle === 12 ? Array.from({ length: 12 }, (_, i) => i + (state.pm ? 12 : 0)) : Array.from({ length: 24 }, (_, i) => i);
        let at = state.h === null ? (dir > 0 ? -1 : 0) : list.indexOf(state.h);
        for (let n = 0; n < list.length; n++) {
          at = (at + dir + list.length) % list.length;
          if (hourOk(list[at])) {
            onPickHour(list[at]);
            break;
          }
        }
      } else {
        const base = state.m ?? 0;
        let next = (base + dir * step + 60) % 60;
        for (let n = 0; n < 60 && state.h !== null && !allowed(state.h, next); n++) next = (next + dir * step + 60) % 60;
        onPickMinute(next);
      }
    } else if (k === "Home" || k === "End") {
      e.preventDefault();
      if (mode === "minute") onPickMinute(k === "Home" ? 0 : Math.floor(59 / step) * step);
    } else if (k === "Enter" || k === " ") {
      e.preventDefault();
      if (mode === "hour") setMode("minute");
      else onClose(true);
    } else if (k === "Tab") {
      // let Tab walk through the popover's own buttons
    }
  };

  const hour12 = (h: number | null) => (h === null ? "––" : cycle === 12 ? pad(h % 12 || 12) : pad(h));

  return createPortal(
    <div className={dark ? "dark" : undefined}>
      <motion.div
        ref={popRef}
        id={id}
        role="dialog"
        aria-label="Choose a time"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            onClose(true);
          } else if (e.key === "Tab") {
            // the popover is not next to the field in the page, so Tab stays inside it
            const els = Array.from(popRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex="0"]') ?? []);
            if (els.length === 0) return;
            const at = els.indexOf(document.activeElement as HTMLElement);
            if (e.shiftKey && at <= 0) {
              e.preventDefault();
              els[els.length - 1].focus();
            } else if (!e.shiftKey && at === els.length - 1) {
              e.preventDefault();
              els[0].focus();
            }
          }
        }}
        initial={{
          opacity: 0,
          scale: reduce ? 1 : 0.96,
          y: reduce ? 0 : pos?.above ? 6 : -6,
        }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{
          opacity: 0,
          scale: reduce ? 1 : 0.97,
          transition: { duration: reduce ? 0 : 0.1 },
        }}
        transition={{ duration: reduce ? 0 : 0.16, ease: [0.22, 1, 0.36, 1] }}
        style={{
          left: pos?.left ?? 0,
          top: pos?.top ?? 0,
          visibility: pos ? "visible" : "hidden",
          transformOrigin: pos?.above ? "bottom left" : "top left",
        }}
        className="fixed z-[9999] w-[272px] rounded-[22px] bg-white p-3.5 text-zinc-900 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.5)] ring-1 ring-black/5 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-white/10"
      >
        {/* the time as big numbers: press one to switch between hours and minutes */}
        <div className="flex items-center justify-between gap-3 px-1">
          <div className="flex items-center gap-1 font-display text-[34px] font-semibold leading-none tracking-[-0.03em] tabular-nums">
            {(["hour", "minute"] as const).map((m, i) => (
              <React.Fragment key={m}>
                {i === 1 ? <span className="text-zinc-300 dark:text-zinc-600">:</span> : null}
                <button
                  type="button"
                  aria-pressed={mode === m}
                  aria-label={m === "hour" ? "Set hours" : "Set minutes"}
                  onClick={() => setMode(m)}
                  className={cn(
                    "rounded-xl px-2 py-1 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/80",
                    mode === m
                      ? "bg-indigo-500/12 text-indigo-600 dark:bg-indigo-400/15 dark:text-indigo-200"
                      : "text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-white/[0.06]",
                  )}
                >
                  {m === "hour" ? hour12(state.h) : state.m === null ? "––" : pad(state.m)}
                </button>
              </React.Fragment>
            ))}
          </div>
          {cycle === 12 ? (
            <div role="radiogroup" aria-label="AM or PM" className="flex flex-col overflow-hidden rounded-xl ring-1 ring-zinc-200 dark:ring-white/10">
              {([false, true] as const).map((pm) => (
                <button
                  key={String(pm)}
                  type="button"
                  role="radio"
                  aria-checked={state.pm === pm}
                  onClick={() => onMeridiem(pm)}
                  className={cn(
                    "px-3 py-1.5 text-[12.5px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-400/80",
                    state.pm === pm ? "bg-indigo-500 text-white" : "text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-white/[0.06]",
                  )}
                >
                  {pm ? "PM" : "AM"}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* the dial */}
        <div className="mt-3 flex justify-center">
          <div
            ref={dialRef}
            role="slider"
            tabIndex={0}
            aria-label={mode === "hour" ? "Hours" : "Minutes"}
            aria-valuemin={mode === "hour" ? (cycle === 12 ? 1 : 0) : 0}
            aria-valuemax={mode === "hour" ? (cycle === 12 ? 12 : 23) : 59}
            aria-valuenow={mode === "hour" ? (cycle === 12 ? (displayHour ?? undefined) : (state.h ?? undefined)) : (state.m ?? undefined)}
            aria-valuetext={label ? (mode === "hour" ? `${label} o'clock` : `${label} minutes`) : "not set"}
            onKeyDown={onDialKey}
            onPointerDown={(e) => {
              if (e.button > 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              dragging.current = true;
              pointTo(e);
            }}
            onPointerMove={(e) => dragging.current && pointTo(e)}
            onPointerUp={(e) => {
              if (!dragging.current) return;
              dragging.current = false;
              if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
              if (mode === "hour" && state.h !== null) setMode("minute");
            }}
            onPointerCancel={() => (dragging.current = false)}
            className="relative cursor-pointer touch-none rounded-full bg-zinc-100 outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:bg-white/[0.05] dark:focus-visible:ring-offset-zinc-900"
            style={{ width: SIZE, height: SIZE }}
          >
            {/* the hand and its disc turn together; the number on the disc is turned back so it stays upright */}
            <motion.div
              aria-hidden
              className="pointer-events-none absolute w-[2px] bg-indigo-500"
              style={{ left: C - 1, bottom: C, transformOrigin: "50% 100%" }}
              initial={false}
              animate={{
                rotate: rot,
                height: radius,
                opacity: angle === null ? 0 : 1,
              }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 34, mass: 0.7 }}
            >
              <motion.span
                className="absolute grid place-items-center rounded-full bg-indigo-500 text-[14px] font-semibold text-white shadow-[0_4px_12px_-2px_rgba(99,102,241,0.6)]"
                style={{
                  width: DISC,
                  height: DISC,
                  left: -(DISC / 2) + 1,
                  top: -(DISC / 2),
                }}
                initial={false}
                animate={{ rotate: -rot }}
                transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 34, mass: 0.7 }}
              >
                <span className="tabular-nums">{label}</span>
              </motion.span>
            </motion.div>
            <span aria-hidden className="pointer-events-none absolute h-2 w-2 rounded-full bg-indigo-500" style={{ left: C - 4, top: C - 4 }} />

            {mode === "hour"
              ? hourItems.map((it) => {
                  const p = polar(it.angle, it.r);
                  const sel = state.h === it.h24;
                  const ok = hourOk(it.h24);
                  return (
                    <span
                      key={`${it.r}-${it.h24}`}
                      aria-hidden
                      className={cn(
                        "pointer-events-none absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center tabular-nums",
                        it.r === R_IN ? "text-[12px]" : "text-[14px]",
                        sel ? "text-transparent" : ok ? "text-zinc-700 dark:text-zinc-300" : "text-zinc-300 line-through dark:text-zinc-600",
                      )}
                      style={{ left: p.x, top: p.y, width: 30, height: 30 }}
                    >
                      {it.text}
                    </span>
                  );
                })
              : Array.from({ length: 12 }, (_, i) => {
                  const m = i * 5;
                  const p = polar(m * 6, R_OUT);
                  const sel = state.m !== null && state.m === m;
                  const ok = state.h === null || allowed(state.h, m);
                  return (
                    <span
                      key={m}
                      aria-hidden
                      className={cn(
                        "pointer-events-none absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center text-[14px] tabular-nums",
                        sel ? "text-transparent" : ok ? "text-zinc-700 dark:text-zinc-300" : "text-zinc-300 line-through dark:text-zinc-600",
                      )}
                      style={{ left: p.x, top: p.y, width: 30, height: 30 }}
                    >
                      {pad(m)}
                    </span>
                  );
                })}
            {mode === "minute" && step < 5
              ? Array.from({ length: Math.floor(60 / step) }, (_, i) => {
                  const m = i * step;
                  if (m % 5 === 0) return null;
                  const p = polar(m * 6, R_OUT + 4);
                  return (
                    <span
                      key={`t${m}`}
                      aria-hidden
                      className="pointer-events-none absolute h-[3px] w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-zinc-300 dark:bg-zinc-600"
                      style={{ left: p.x, top: p.y }}
                    />
                  );
                })
              : null}
          </div>
        </div>

        <div className="mt-3 flex items-end justify-between gap-2">
          <div className="flex min-w-0 flex-wrap gap-1.5">
            {presets?.map((v) => {
              const p = parseHM(v);
              if (!p) return null;
              const ok = allowed(p.h, p.m);
              return (
                <button
                  key={v}
                  type="button"
                  disabled={!ok}
                  onClick={() => onPreset(v)}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[12px] font-medium outline-none ring-1 transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/80 disabled:opacity-35",
                    state.h === p.h && state.m === p.m
                      ? "bg-indigo-500/12 text-indigo-700 ring-indigo-300 dark:bg-indigo-400/15 dark:text-indigo-100 dark:ring-indigo-400/40"
                      : "text-zinc-600 ring-zinc-200 hover:bg-zinc-50 dark:text-zinc-300 dark:ring-white/10 dark:hover:bg-white/[0.06]",
                  )}
                >
                  {format(p.h, p.m, cycle)}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => onClose(true)}
            className="ml-auto inline-flex h-8 shrink-0 items-center rounded-full bg-zinc-900 px-4 text-[13px] font-semibold text-white outline-none transition-transform hover:bg-zinc-800 focus-visible:ring-2 focus-visible:ring-indigo-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-white active:scale-[0.97] dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-white dark:focus-visible:ring-offset-zinc-900"
          >
            Done
          </button>
        </div>
      </motion.div>
    </div>,
    document.body,
  );
}
