"use client";

import React, { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface ProductVariant {
  /** Unique id */
  id: string;
  /** Colour name shown to shoppers */
  name: string;
  /** Swatch colour as a 6-digit hex */
  color: string;
  /** Optional price override for this variant */
  price?: string;
  /** Sold out: shown crossed through and not selectable */
  soldOut?: boolean;
}

export interface VariantPickerProps {
  /** Colour variants */
  variants: ProductVariant[];
  /** Draw the product for a variant: an <img> or an SVG tinted with variant.color */
  renderProduct: (variant: ProductVariant) => ReactNode;
  /** Product name */
  title: string;
  /** Line under the title */
  subtitle?: string;
  /** Default price */
  price: string;
  /** Controlled variant id */
  value?: string;
  /** Initial variant id */
  defaultValue?: string;
  /** Called with the chosen variant */
  onChange?: (variant: ProductVariant) => void;
  /** Called by the add button */
  onAdd?: (variant: ProductVariant) => void;
  /** Add button label */
  addLabel?: string;
  /** Additional classes */
  className?: string;
}

/** Mix a hex colour toward white (amount > 0) or black (amount < 0). */
function shade(hex: string, amount: number) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(amount > 0 ? c + (255 - c) * amount : c * (1 + amount)));
  return `rgb(${ch.join(",")})`;
}

function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function VariantPicker({
  variants,
  renderProduct,
  title,
  subtitle,
  price,
  value,
  defaultValue,
  onChange,
  onAdd,
  addLabel = "Add to bag",
  className,
}: VariantPickerProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const [inner, setInner] = useState(defaultValue ?? variants.find((v) => !v.soldOut)?.id ?? variants[0].id);
  const currentId = value ?? inner;
  const index = Math.max(0, variants.findIndex((v) => v.id === currentId));
  const current = variants[index];
  const [dir, setDir] = useState(1);
  const [added, setAdded] = useState(0);

  const choose = (v: ProductVariant) => {
    if (v.soldOut || v.id === currentId) return;
    setDir(variants.indexOf(v) > index ? 1 : -1);
    if (value === undefined) setInner(v.id);
    onChange?.(v);
  };

  const onKey = (e: React.KeyboardEvent, i: number) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    let j = i;
    for (let k = 0; k < variants.length; k++) {
      j = (j + step + variants.length) % variants.length;
      if (!variants[j].soldOut) break;
    }
    choose(variants[j]);
    (e.currentTarget.parentElement?.children[j] as HTMLElement | undefined)?.focus();
  };

  const light = luminance(current.color) > 0.45;
  const fade = reduce ? { duration: 0 } : { type: "spring" as const, bounce: 0, visualDuration: 0.6 };

  return (
    <div className={cn("overflow-hidden rounded-[28px] bg-white text-zinc-900 shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_30px_70px_-24px_rgba(0,0,0,0.35)] dark:bg-zinc-950 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_30px_80px_-24px_rgba(0,0,0,0.85)]", className)}>
      {/* Stage: the backdrop takes on the colour, the product slides in from the side you moved toward */}
      <motion.div
        className="relative aspect-[5/4] overflow-hidden"
        animate={{ backgroundColor: shade(current.color, 0.78) }}
        transition={fade}
      >
        <motion.div
          aria-hidden="true"
          className="absolute inset-0"
          animate={{ background: `radial-gradient(60% 55% at 50% 58%, ${shade(current.color, 0.35)}, transparent 70%)` }}
          transition={fade}
        />
        <AnimatePresence initial={false} mode="popLayout" custom={dir}>
          <motion.div
            key={current.id}
            custom={dir}
            className="absolute inset-0 grid place-items-center p-8"
            variants={{
              enter: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, x: `${d * 18}%`, rotate: d * 6, filter: "blur(6px)" }),
              center: { opacity: 1, x: "0%", rotate: 0, filter: "blur(0px)" },
              exit: (d: number) => (reduce ? { opacity: 0 } : { opacity: 0, x: `${d * -18}%`, rotate: d * -6, filter: "blur(6px)" }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={reduce ? { duration: 0.15 } : { type: "spring", bounce: 0.22, visualDuration: 0.55 }}
          >
            {renderProduct(current)}
          </motion.div>
        </AnimatePresence>
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={current.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="absolute left-5 top-5 rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-semibold text-zinc-800 backdrop-blur"
          >
            {current.name}
          </motion.span>
        </AnimatePresence>
      </motion.div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="truncate text-[17px] font-semibold tracking-[-0.02em]">{title}</h3>
            {subtitle && <p className="mt-0.5 text-[13px] text-zinc-500">{subtitle}</p>}
          </div>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={current.price ?? price}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="shrink-0 text-[17px] font-semibold tabular-nums tracking-[-0.02em]"
            >
              {current.price ?? price}
            </motion.span>
          </AnimatePresence>
        </div>

        <div className="mt-4">
          <p id={`${uid}-label`} className="text-[12px] text-zinc-500">
            Colour · <span className="font-medium text-zinc-900 dark:text-zinc-100">{current.name}</span>
          </p>
          <div role="radiogroup" aria-labelledby={`${uid}-label`} className="mt-2.5 flex flex-wrap gap-2.5">
            {variants.map((v, i) => {
              const on = v.id === currentId;
              return (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={v.soldOut ? `${v.name}, sold out` : v.name}
                  aria-disabled={v.soldOut || undefined}
                  tabIndex={on ? 0 : -1}
                  onClick={() => choose(v)}
                  onKeyDown={(e) => onKey(e, i)}
                  className={cn(
                    "relative grid h-9 w-9 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950",
                    v.soldOut ? "cursor-not-allowed" : "cursor-pointer"
                  )}
                >
                  {on && (
                    <motion.span
                      layoutId={`${uid}-ring`}
                      className="absolute inset-0 rounded-full ring-2 ring-zinc-900 dark:ring-zinc-100"
                      transition={{ type: "spring", bounce: 0.3, visualDuration: 0.35 }}
                    />
                  )}
                  <motion.span
                    className="h-[26px] w-[26px] rounded-full shadow-[inset_0_-3px_6px_rgba(0,0,0,0.18),inset_0_2px_3px_rgba(255,255,255,0.45),0_0_0_1px_rgba(0,0,0,0.08)]"
                    style={{ background: `radial-gradient(circle at 35% 30%, ${shade(v.color, 0.25)}, ${v.color} 60%, ${shade(v.color, -0.2)})` }}
                    whileHover={v.soldOut || reduce ? undefined : { scale: 1.1 }}
                    whileTap={v.soldOut || reduce ? undefined : { scale: 0.92 }}
                  />
                  {v.soldOut && <span aria-hidden="true" className="absolute h-[2px] w-8 rotate-45 rounded-full bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.15)]" />}
                </button>
              );
            })}
          </div>
        </div>

        <motion.button
          type="button"
          onClick={() => {
            setAdded((n) => n + 1);
            onAdd?.(current);
          }}
          whileTap={reduce ? undefined : { scale: 0.98 }}
          animate={{ backgroundColor: current.color, color: light ? "#18181b" : "#ffffff" }}
          transition={fade}
          className="relative mt-5 flex h-12 w-full cursor-pointer items-center justify-center overflow-hidden rounded-full text-[14px] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_8px_20px_-8px_rgba(0,0,0,0.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={added}
              initial={added ? { y: 18, opacity: 0 } : false}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -18, opacity: 0 }}
              transition={{ type: "spring", bounce: 0.3, visualDuration: 0.35 }}
            >
              {added ? `Added · ${added} in bag` : addLabel}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </div>
    </div>
  );
}
