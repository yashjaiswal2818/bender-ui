"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Copy, Pipette } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ColorValue {
  /** `#rrggbb`, or `#rrggbbaa` when the colour is not fully opaque */
  hex: string;
  /** Channels 0–255, alpha 0–1 */
  rgb: { r: number; g: number; b: number; a: number };
  /** Hue 0–360, saturation and lightness 0–100, alpha 0–1 */
  hsl: { h: number; s: number; l: number; a: number };
  /** Hue 0–360, saturation and value 0–100, alpha 0–1 */
  hsv: { h: number; s: number; v: number; a: number };
}

export interface ColorPickerProps {
  /** Controlled colour as a hex string: `#rgb`, `#rgba`, `#rrggbb` or `#rrggbbaa` */
  value?: string;
  /** Starting colour when you do not control it */
  defaultValue?: string;
  /** Called on every change with the colour in every format */
  onChange?: (color: ColorValue) => void;
  /** Colours offered as one-click swatches */
  swatches?: string[];
  /** Show the opacity slider and the alpha fields */
  alpha?: boolean;
  /** Show how readable white and black text are on this colour (WCAG contrast) */
  contrast?: boolean;
  /** Show the screen eyedropper button, in browsers that have one */
  eyeDropper?: boolean;
  /** Which format the fields open in */
  defaultFormat?: "hex" | "rgb" | "hsl";
  /** Accessible name for the picker */
  label?: string;
  /** Additional classes */
  className?: string;
}

type Hsva = { h: number; s: number; v: number; a: number }; // s, v, a in 0–1
type Format = "hex" | "rgb" | "hsl";

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

const DEFAULT_SWATCHES = ["#dc2626", "#ea580c", "#ca8a04", "#16a34a", "#0d9488", "#2563eb", "#4f46e5", "#9333ea", "#db2777", "#18181b"];
const FALLBACK: Hsva = { h: 243.4, s: 0.69, v: 0.9, a: 1 }; // #4f46e5

/* ─────────────── colour maths ─────────────── */

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const c = v * s;
  const hh = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hh % 2) - 1));
  const m = v - c;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hh < 1) [r, g, b] = [c, x, 0];
  else if (hh < 2) [r, g, b] = [x, c, 0];
  else if (hh < 3) [r, g, b] = [0, c, x];
  else if (hh < 4) [r, g, b] = [0, x, c];
  else if (hh < 5) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
}

function rgbToHsv(r: number, g: number, b: number, keepHue = 0): { h: number; s: number; v: number } {
  const rr = r / 255;
  const gg = g / 255;
  const bb = b / 255;
  const max = Math.max(rr, gg, bb);
  const min = Math.min(rr, gg, bb);
  const d = max - min;
  let h = keepHue;
  if (d > 0) {
    if (max === rr) h = 60 * (((gg - bb) / d) % 6);
    else if (max === gg) h = 60 * ((bb - rr) / d + 2);
    else h = 60 * ((rr - gg) / d + 4);
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

function hsvToHsl(h: number, s: number, v: number) {
  const l = v * (1 - s / 2);
  const sl = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l);
  return { h, s: sl, l };
}

function hslToHsv(h: number, s: number, l: number) {
  const v = l + s * Math.min(l, 1 - l);
  return { h, s: v === 0 ? 0 : 2 * (1 - l / v), v };
}

const hex2 = (n: number) => n.toString(16).padStart(2, "0");

function toHex({ h, s, v, a }: Hsva, withAlpha = true) {
  const [r, g, b] = hsvToRgb(h, s, v);
  const base = `#${hex2(r)}${hex2(g)}${hex2(b)}`;
  return withAlpha && a < 1 ? base + hex2(Math.round(a * 255)) : base;
}

function toValue(c: Hsva): ColorValue {
  const [r, g, b] = hsvToRgb(c.h, c.s, c.v);
  const l = hsvToHsl(c.h, c.s, c.v);
  return {
    hex: toHex(c),
    rgb: { r, g, b, a: round(c.a, 3) },
    hsl: { h: Math.round(l.h), s: Math.round(l.s * 100), l: Math.round(l.l * 100), a: round(c.a, 3) },
    hsv: { h: Math.round(c.h), s: Math.round(c.s * 100), v: Math.round(c.v * 100), a: round(c.a, 3) },
  };
}

function round(n: number, digits: number) {
  const f = 10 ** digits;
  return Math.round(n * f) / f;
}

/** Reads `#rgb`, `#rgba`, `#rrggbb` or `#rrggbbaa` (the `#` is optional). Returns `null` for anything else. */
export function parseColor(input: string): ColorValue | null {
  const p = parseHsva(input);
  return p ? toValue(p) : null;
}

function parseHsva(input: string, keepHue = 0): Hsva | null {
  const m = /^#?([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(input.trim());
  if (!m) return null;
  let hex = m[1];
  if (hex.length <= 4) hex = hex.split("").map((c) => c + c).join("");
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
  return { ...rgbToHsv(r, g, b, keepHue), a };
}

function luminance(r: number, g: number, b: number) {
  const lin = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** WCAG contrast ratio between two `#rrggbb` colours, from 1 to 21. */
export function contrastRatio(a: string, b: string): number {
  const pa = parseHsva(a);
  const pb = parseHsva(b);
  if (!pa || !pb) return 1;
  const [r1, g1, b1] = hsvToRgb(pa.h, pa.s, pa.v);
  const [r2, g2, b2] = hsvToRgb(pb.h, pb.s, pb.v);
  const l1 = luminance(r1, g1, b1);
  const l2 = luminance(r2, g2, b2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function grade(ratio: number) {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA large";
  return "Fails";
}

function cssString(c: Hsva, format: Format) {
  const v = toValue(c);
  const a = c.a < 1 ? ` / ${Math.round(c.a * 100)}%` : "";
  if (format === "rgb") return `rgb(${v.rgb.r} ${v.rgb.g} ${v.rgb.b}${a})`;
  if (format === "hsl") return `hsl(${v.hsl.h} ${v.hsl.s}% ${v.hsl.l}%${a})`;
  return v.hex;
}

/* ─────────────── small pieces ─────────────── */

const CHECKER =
  "conic-gradient(#d4d4d8 25%, #ffffff 0 50%, #d4d4d8 0 75%, #ffffff 0) 0 0 / 10px 10px";
const CHECKER_DARK =
  "conic-gradient(#3f3f46 25%, #27272a 0 50%, #3f3f46 0 75%, #27272a 0) 0 0 / 10px 10px";

/** Drag handling shared by the colour field and both sliders. */
function useDrag(onPoint: (x: number, y: number, rect: DOMRect) => void) {
  const dragging = useRef(false);
  const [active, setActive] = useState(false);
  const read = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    onPoint(clamp(e.clientX - rect.left, 0, rect.width), clamp(e.clientY - rect.top, 0, rect.height), rect);
  };
  return {
    active,
    handlers: {
      onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        dragging.current = true;
        setActive(true);
        read(e);
      },
      onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
        if (dragging.current) read(e);
      },
      onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
        if (!dragging.current) return;
        dragging.current = false;
        setActive(false);
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      },
      onPointerCancel: () => {
        dragging.current = false;
        setActive(false);
      },
    },
  };
}

function Thumb({ x, y, color, active }: { x: string; y?: string; color: string; active: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "pointer-events-none absolute z-10 h-[18px] w-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[2.5px] border-white shadow-[0_0_0_1px_rgba(0,0,0,0.28),0_3px_8px_rgba(0,0,0,0.35)] transition-transform duration-150",
        active ? "scale-125" : "scale-100",
      )}
      style={{ left: x, top: y ?? "50%", background: color }}
    />
  );
}

function SliderTrack({
  label,
  value,
  max,
  onChange,
  background,
  thumbColor,
  valueText,
  checker,
}: {
  label: string;
  value: number;
  max: number;
  onChange: (v: number) => void;
  background: string;
  thumbColor: string;
  valueText: string;
  checker?: boolean;
}) {
  const { handlers, active } = useDrag((x, _y, rect) => onChange((x / rect.width) * max));
  const onKeyDown = (e: React.KeyboardEvent) => {
    const big = max / 10;
    const small = max / 100;
    const step = e.shiftKey ? big : small;
    let next: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") next = value + step;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = value - step;
    else if (e.key === "PageUp") next = value + big;
    else if (e.key === "PageDown") next = value - big;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = max;
    if (next === null) return;
    e.preventDefault();
    onChange(clamp(next, 0, max));
  };
  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.round(value)}
      aria-valuetext={valueText}
      onKeyDown={onKeyDown}
      {...handlers}
      className="relative h-3 cursor-pointer touch-none rounded-full outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-900"
    >
      {checker ? (
        <>
          <span className="absolute inset-0 rounded-full dark:hidden" style={{ background: CHECKER }} />
          <span className="absolute inset-0 hidden rounded-full dark:block" style={{ background: CHECKER_DARK }} />
        </>
      ) : null}
      <span className="absolute inset-0 rounded-full shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)]" style={{ background }} />
      <Thumb x={`${(value / max) * 100}%`} color={thumbColor} active={active} />
    </div>
  );
}

function NumField({
  label,
  caption,
  value,
  min,
  max,
  onCommit,
}: {
  label: string;
  caption: string;
  value: number;
  min: number;
  max: number;
  onCommit: (n: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const n = Number(draft);
    if (draft.trim() !== "" && Number.isFinite(n)) onCommit(clamp(Math.round(n), min, max));
    setDraft(null);
  };
  return (
    <label className="block min-w-0 flex-1 text-center">
      <input
        aria-label={label}
        inputMode="numeric"
        value={draft ?? String(value)}
        onChange={(e) => setDraft(e.target.value.replace(/[^\d-]/g, ""))}
        onFocus={(e) => e.currentTarget.select()}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            commit();
          } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            onCommit(clamp(value + (e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 10 : 1), min, max));
            setDraft(null);
          } else if (e.key === "Escape") {
            setDraft(null);
          }
        }}
        className="h-8 w-full rounded-lg bg-zinc-100 text-center text-[13px] font-medium tabular-nums text-zinc-900 outline-none ring-1 ring-transparent transition-shadow focus:ring-indigo-400/80 dark:bg-white/[0.06] dark:text-zinc-100"
      />
      <span className="mt-1 block text-[10.5px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-zinc-500">{caption}</span>
    </label>
  );
}

/* ─────────────── the picker ─────────────── */

export function ColorPicker({
  value,
  defaultValue = "#4f46e5",
  onChange,
  swatches = DEFAULT_SWATCHES,
  alpha = true,
  contrast = true,
  eyeDropper = true,
  defaultFormat = "hex",
  label = "Colour picker",
  className,
}: ColorPickerProps) {
  const [color, setColor] = useState<Hsva>(() => parseHsva(value ?? defaultValue) ?? FALLBACK);
  const colorRef = useRef(color);
  colorRef.current = color;
  const [format, setFormat] = useState<Format>(defaultFormat);
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [canPick, setCanPick] = useState(false);

  useEffect(() => {
    setCanPick("EyeDropper" in window);
  }, []);

  // Follow a controlled value, but only when it really differs from what we show,
  // and keep the hue when the new colour is grey or black (its hue is meaningless).
  useEffect(() => {
    if (value === undefined) return;
    const next = parseHsva(value, colorRef.current.h);
    if (next && toHex(next) !== toHex(colorRef.current)) setColor(next);
  }, [value]);

  const emit = (next: Hsva) => {
    setColor(next);
    onChange?.(toValue(next));
  };

  const [r, g, b] = hsvToRgb(color.h, color.s, color.v);
  const hsl = hsvToHsl(color.h, color.s, color.v);
  const solid = `rgb(${r} ${g} ${b})`;
  const hueColor = `hsl(${color.h} 100% 50%)`;
  const hex = toHex(color);
  const shownAlpha = Math.round(color.a * 100);

  const field = useDrag((x, y, rect) => emit({ ...color, s: clamp(x / rect.width, 0, 1), v: 1 - clamp(y / rect.height, 0, 1) }));
  const onFieldKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 0.1 : 0.01;
    let { s, v } = color;
    if (e.key === "ArrowRight") s += step;
    else if (e.key === "ArrowLeft") s -= step;
    else if (e.key === "ArrowUp") v += step;
    else if (e.key === "ArrowDown") v -= step;
    else return;
    e.preventDefault();
    emit({ ...color, s: clamp(s, 0, 1), v: clamp(v, 0, 1) });
  };

  const commitHex = () => {
    if (hexDraft === null) return;
    const parsed = parseHsva(hexDraft, color.h);
    if (parsed) emit({ ...parsed, a: alpha ? parsed.a : 1 });
    setHexDraft(null);
  };

  const setRgb = (nr: number, ng: number, nb: number) => emit({ ...rgbToHsv(nr, ng, nb, color.h), a: color.a });
  const setHsl = (h: number, s: number, l: number) => emit({ ...hslToHsv(h, s, l), a: color.a });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(cssString(color, format));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      /* clipboard can be blocked; nothing to do */
    }
  };

  const pick = async () => {
    try {
      const Dropper = (window as unknown as { EyeDropper?: new () => { open(): Promise<{ sRGBHex: string }> } }).EyeDropper;
      if (!Dropper) return;
      const result = await new Dropper().open();
      const parsed = parseHsva(result.sRGBHex, color.h);
      if (parsed) emit({ ...parsed, a: color.a });
    } catch {
      /* the user pressed Escape */
    }
  };

  // Contrast of text on this colour; a see-through colour is judged as it looks over white.
  const flat = color.a < 1 ? flatten([r, g, b], color.a) : [r, g, b];
  const flatHex = `#${hex2(flat[0])}${hex2(flat[1])}${hex2(flat[2])}`;
  const onWhite = contrastRatio(flatHex, "#ffffff");
  const onBlack = contrastRatio(flatHex, "#000000");

  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        "w-full max-w-[300px] select-none rounded-[20px] bg-white p-3 text-zinc-900 shadow-[0_20px_50px_-20px_rgba(24,24,27,0.35)] ring-1 ring-zinc-200 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-white/10",
        className,
      )}
    >
      {/* saturation / brightness field */}
      <div
        role="slider"
        tabIndex={0}
        aria-label="Saturation and brightness"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(color.s * 100)}
        aria-valuetext={`Saturation ${Math.round(color.s * 100)} percent, brightness ${Math.round(color.v * 100)} percent`}
        onKeyDown={onFieldKey}
        {...field.handlers}
        className="relative aspect-[16/11] w-full cursor-crosshair touch-none overflow-hidden rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-zinc-900"
        style={{ background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${hueColor})` }}
      >
        <Thumb x={`${color.s * 100}%`} y={`${(1 - color.v) * 100}%`} color={solid} active={field.active} />
      </div>

      {/* sliders + preview */}
      <div className="mt-3 flex items-center gap-3">
        <div
          className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full ring-1 ring-black/10 dark:ring-white/15"
          aria-hidden
        >
          <span className="absolute inset-0 dark:hidden" style={{ background: CHECKER }} />
          <span className="absolute inset-0 hidden dark:block" style={{ background: CHECKER_DARK }} />
          <motion.span
            className="absolute inset-0"
            initial={false}
            animate={{ backgroundColor: `rgb(${r} ${g} ${b} / ${color.a})` }}
            transition={{ duration: 0.08 }}
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <SliderTrack
            label="Hue"
            value={color.h}
            max={360}
            onChange={(h) => emit({ ...color, h })}
            valueText={`${Math.round(color.h)} degrees`}
            thumbColor={hueColor}
            background="linear-gradient(to right,#f00 0%,#ff0 16.66%,#0f0 33.33%,#0ff 50%,#00f 66.66%,#f0f 83.33%,#f00 100%)"
          />
          {alpha ? (
            <SliderTrack
              checker
              label="Opacity"
              value={color.a * 100}
              max={100}
              onChange={(a) => emit({ ...color, a: round(a / 100, 2) })}
              valueText={`${shownAlpha} percent`}
              thumbColor={`rgb(${r} ${g} ${b} / ${Math.max(color.a, 0.35)})`}
              background={`linear-gradient(to right, rgb(${r} ${g} ${b} / 0), rgb(${r} ${g} ${b}))`}
            />
          ) : null}
        </div>
        {canPick && eyeDropper ? (
          <button
            type="button"
            onClick={pick}
            aria-label="Pick a colour from the screen"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-zinc-500 outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-400/80 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
          >
            <Pipette className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {/* format switch + copy */}
      <div className="mt-3.5 flex items-center justify-between">
        <div role="radiogroup" aria-label="Colour format" className="relative flex rounded-full bg-zinc-100 p-0.5 dark:bg-white/[0.06]">
          {(["hex", "rgb", "hsl"] as Format[]).map((f) => (
            <button
              key={f}
              type="button"
              role="radio"
              aria-checked={format === f}
              onClick={() => setFormat(f)}
              className={cn(
                "relative rounded-full px-3 py-1 text-[11.5px] font-semibold uppercase tracking-[0.06em] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/80",
                format === f ? "text-zinc-900 dark:text-zinc-50" : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200",
              )}
            >
              {format === f ? (
                <motion.span
                  layoutId={`cp-format-${label}`}
                  className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.12)] dark:bg-white/[0.12]"
                  transition={{ type: "spring", stiffness: 520, damping: 38 }}
                />
              ) : null}
              <span className="relative">{f}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={copy}
          aria-label={`Copy ${format} value`}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2 text-[12px] font-medium text-zinc-500 outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-400/80 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={copied ? "done" : "copy"}
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.6 }}
              transition={{ duration: 0.12 }}
              className="grid place-items-center"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            </motion.span>
          </AnimatePresence>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>

      {/* fields */}
      <div className="mt-2.5 flex items-start gap-1.5">
        {format === "hex" ? (
          <label className="block min-w-0 flex-[3] text-center">
            <div className="relative">
              <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] font-medium text-zinc-400 dark:text-zinc-500">
                #
              </span>
              <input
                aria-label="Hex colour"
                spellCheck={false}
                autoComplete="off"
                value={hexDraft ?? hex.slice(1)}
                aria-invalid={hexDraft !== null && !parseHsva(hexDraft)}
                onChange={(e) => setHexDraft(e.target.value.replace(/^#/, "").slice(0, 8))}
                onFocus={(e) => e.currentTarget.select()}
                onBlur={commitHex}
                onKeyDown={(e) => {
                  if (e.key === "Enter") commitHex();
                  else if (e.key === "Escape") setHexDraft(null);
                }}
                className={cn(
                  "h-8 w-full rounded-lg bg-zinc-100 pl-6 pr-2 text-left font-mono text-[13px] font-medium uppercase tracking-wide text-zinc-900 outline-none ring-1 ring-transparent transition-shadow focus:ring-indigo-400/80 dark:bg-white/[0.06] dark:text-zinc-100",
                  hexDraft !== null && !parseHsva(hexDraft) && "ring-red-400/80 focus:ring-red-400/80",
                )}
              />
            </div>
            <span className="mt-1 block text-[10.5px] font-semibold uppercase tracking-[0.08em] text-zinc-400 dark:text-zinc-500">Hex</span>
          </label>
        ) : null}
        {format === "rgb" ? (
          <>
            <NumField label="Red" caption="R" value={r} min={0} max={255} onCommit={(n) => setRgb(n, g, b)} />
            <NumField label="Green" caption="G" value={g} min={0} max={255} onCommit={(n) => setRgb(r, n, b)} />
            <NumField label="Blue" caption="B" value={b} min={0} max={255} onCommit={(n) => setRgb(r, g, n)} />
          </>
        ) : null}
        {format === "hsl" ? (
          <>
            <NumField label="Hue" caption="H" value={Math.round(hsl.h)} min={0} max={360} onCommit={(n) => setHsl(n, hsl.s, hsl.l)} />
            <NumField label="Saturation" caption="S %" value={Math.round(hsl.s * 100)} min={0} max={100} onCommit={(n) => setHsl(hsl.h, n / 100, hsl.l)} />
            <NumField label="Lightness" caption="L %" value={Math.round(hsl.l * 100)} min={0} max={100} onCommit={(n) => setHsl(hsl.h, hsl.s, n / 100)} />
          </>
        ) : null}
        {alpha ? (
          <NumField label="Opacity percent" caption="A %" value={shownAlpha} min={0} max={100} onCommit={(n) => emit({ ...color, a: n / 100 })} />
        ) : null}
      </div>

      {/* swatches */}
      {swatches.length > 0 ? (
        <div className="mt-3 grid grid-cols-10 gap-1.5 px-0.5" role="group" aria-label="Swatches">
          {swatches.map((s) => {
            const p = parseHsva(s);
            const on = p ? toHex(p, false) === toHex(color, false) && color.a === 1 : false;
            return (
              <button
                key={s}
                type="button"
                aria-label={`Use ${s}`}
                aria-pressed={on}
                onClick={() => p && emit({ ...p, a: 1 })}
                className={cn(
                  "aspect-square w-full rounded-full outline-none ring-1 ring-black/10 transition-transform hover:scale-110 focus-visible:ring-2 focus-visible:ring-indigo-400/80 dark:ring-white/15",
                  on && "scale-110 ring-2 ring-offset-2 ring-offset-white dark:ring-offset-zinc-900",
                )}
                style={{ background: s, ...(on ? { boxShadow: `0 0 0 2px ${s}` } : null) }}
              />
            );
          })}
        </div>
      ) : null}

      {/* contrast */}
      {contrast ? (
        <div className="mt-3 grid grid-cols-2 gap-1.5">
          {[
            { name: "White text", ratio: onWhite, text: "#ffffff" },
            { name: "Black text", ratio: onBlack, text: "#000000" },
          ].map((c) => {
            const g2 = grade(c.ratio);
            return (
              <div
                key={c.name}
                className="flex items-center justify-between rounded-xl px-2.5 py-2 ring-1 ring-black/10 dark:ring-white/10"
                style={{ background: flatHex, color: c.text }}
                aria-label={`${c.name} on this colour: contrast ${c.ratio.toFixed(1)} to 1, ${g2}`}
              >
                <span className="text-[15px] font-semibold leading-none">Aa</span>
                <span className="text-right text-[10.5px] font-semibold leading-tight tabular-nums">
                  {c.ratio.toFixed(1)}
                  <span className="block opacity-80">{g2}</span>
                </span>
              </div>
            );
          })}
        </div>
      ) : null}

      <p className="sr-only" aria-live="polite">
        {`Colour ${cssString(color, format)}`}
      </p>
    </div>
  );
}

function flatten([r, g, b]: number[], a: number): number[] {
  return [r, g, b].map((c) => Math.round(c * a + 255 * (1 - a)));
}
