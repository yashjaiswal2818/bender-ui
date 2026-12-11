"use client";

import React, { useEffect, useRef } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";

export type WheelItem = { value: string; label: string };

export type WheelColumnProps = {
  items: WheelItem[];
  value: string;
  onChange: (value: string) => void;
  /** Accessible name, e.g. "Hour". */
  label: string;
  /** Column width in px. Default 64. */
  width?: number;
  /** Text alignment within the column. Default "center". */
  align?: "left" | "center" | "right";
};

export interface WheelPickerProps {
  columns: WheelColumnProps[];
  /** Height of one row in px. Default 36. */
  itemHeight?: number;
  /** Rows visible at once (odd). Default 5. */
  visible?: number;
  className?: string;
}

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

function Row({ y, index, h, label, onPick, align }: { y: MotionValue<number>; index: number; h: number; label: string; onPick: () => void; align: string }) {
  // Distance from the centre row, in rows. Rows tilt away and fade as they leave the centre, like a drum.
  const d = useTransform(y, (v) => index + v / h);
  const rotateX = useTransform(d, (v) => clamp(-v * 22, -80, 80));
  const opacity = useTransform(d, (v) => clamp(1 - Math.abs(v) * 0.3, 0.12, 1));
  const scale = useTransform(d, (v) => 1 - Math.min(Math.abs(v) * 0.04, 0.12));
  return (
    <motion.div
      onClick={onPick}
      style={{ top: index * h, height: h, rotateX, opacity, scale, textAlign: align as "center" }}
      className="absolute inset-x-0 flex cursor-pointer select-none items-center justify-center px-2 text-[19px] tabular-nums text-stone-900 [backface-visibility:hidden] dark:text-stone-100"
    >
      <span className="w-full">{label}</span>
    </motion.div>
  );
}

function Column({ items, value, onChange, label, width = 64, align = "center", h, visible }: WheelColumnProps & { h: number; visible: number }) {
  const reduce = useReducedMotion();
  const index = Math.max(0, items.findIndex((i) => i.value === value));
  const y = useMotionValue(-index * h);
  const drag = useRef<{ startY: number; startOffset: number; samples: { t: number; y: number }[] } | null>(null);
  const wheelAcc = useRef(0);
  const maxY = 0;
  const minY = -(items.length - 1) * h;

  const settle = (i: number, velocity = 0) => {
    const target = clamp(i, 0, items.length - 1);
    animate(y, -target * h, reduce ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 34, velocity });
    if (items[target].value !== value) onChange(items[target].value);
  };

  // Follow outside changes to the value.
  useEffect(() => {
    if (drag.current || y.isAnimating()) return;
    if (Math.abs(y.get() + index * h) > 0.5) animate(y, -index * h, reduce ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 34 });
  }, [index, h, y, reduce]);

  const onPointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    y.stop();
    drag.current = { startY: e.clientY, startOffset: y.get(), samples: [{ t: performance.now(), y: e.clientY }] };
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    let next = g.startOffset + (e.clientY - g.startY);
    // Rubber-band past either end.
    if (next > maxY) next = maxY + (next - maxY) * 0.35;
    if (next < minY) next = minY + (next - minY) * 0.35;
    y.set(next);
    g.samples.push({ t: performance.now(), y: e.clientY });
    if (g.samples.length > 5) g.samples.shift();
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const g = drag.current;
    drag.current = null;
    if (!g) return;
    const moved = Math.abs(e.clientY - g.startY);
    if (moved < 4) return; // a tap; the row's onClick handles it
    const a = g.samples[0];
    const b = g.samples[g.samples.length - 1];
    const v = b.t > a.t ? ((b.y - a.y) / (b.t - a.t)) * 1000 : 0;
    // Project where a flick would coast to, then snap to the nearest row.
    const projected = y.get() + v * 0.22;
    settle(Math.round(-projected / h), v);
  };

  const pad = ((visible - 1) / 2) * h;
  return (
    <div
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuenow={index}
      aria-valuemin={0}
      aria-valuemax={items.length - 1}
      aria-valuetext={items[index]?.label}
      onKeyDown={(e) => {
        const step: Record<string, number> = { ArrowUp: -1, ArrowDown: 1, PageUp: -5, PageDown: 5, Home: -items.length, End: items.length };
        if (!(e.key in step)) return;
        e.preventDefault();
        settle(index + step[e.key]);
      }}
      onWheel={(e) => {
        wheelAcc.current += e.deltaY;
        if (Math.abs(wheelAcc.current) >= 28) {
          settle(index + Math.sign(wheelAcc.current));
          wheelAcc.current = 0;
        }
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      style={{ width, height: visible * h }}
      className="relative cursor-grab touch-none overflow-hidden rounded-lg outline-none [perspective:420px] focus-visible:bg-stone-900/[0.04] active:cursor-grabbing dark:focus-visible:bg-white/[0.05]"
    >
      <motion.div style={{ y, top: pad }} className="absolute inset-x-0 [transform-style:preserve-3d]">
        {items.map((it, i) => (
          <Row key={it.value} y={y} index={i} h={h} label={it.label} align={align} onPick={() => settle(i)} />
        ))}
      </motion.div>
    </div>
  );
}

/**
 * An iOS-style wheel for picking from short lists, like a time or a quantity. Drag a column
 * and flick it; it coasts and settles on the nearest row with a spring, and rubber-bands
 * at the ends. The mouse wheel and arrow keys step one row at a time, Page Up/Down step five,
 * and clicking a row brings it to the centre. Rows tilt and fade away from the centre band
 * like a drum.
 */
export function WheelPicker({ columns, itemHeight = 36, visible = 5, className }: WheelPickerProps) {
  const h = itemHeight;
  return (
    <div className={cn("relative inline-flex items-stretch gap-1", className)} style={{ height: visible * h }}>
      <div
        aria-hidden
        style={{ top: ((visible - 1) / 2) * h, height: h }}
        className="pointer-events-none absolute inset-x-0 rounded-[10px] bg-stone-900/[0.06] dark:bg-white/[0.08]"
      />
      {columns.map((c) => (
        <Column key={c.label} {...c} h={h} visible={visible} />
      ))}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background:linear-gradient(to_bottom,var(--wheel-fade,white)_0%,transparent_32%,transparent_68%,var(--wheel-fade,white)_100%)] opacity-60"
      />
    </div>
  );
}
