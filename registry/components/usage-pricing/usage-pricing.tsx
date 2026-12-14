"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { animate, motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface PricingTier {
  /** Highest usage this tier covers. Leave it out on the last tier, which runs to the end of the slider */
  upTo?: number;
  /** Price for each `rateUnit` units that fall inside this tier */
  price: number;
}

export interface PricingEstimate {
  /** Usage the visitor picked */
  usage: number;
  /** Whether yearly billing was on */
  yearly: boolean;
  /** What they pay each month, after any yearly discount */
  monthly: number;
  /** What is charged per billing period: the monthly amount, or twelve months of it */
  total: number;
}

export interface UsagePricingProps {
  /** Pricing tiers from the first units upward. Each tier only bills the units that fall inside it, and each gets an equal slice of the slider */
  tiers: PricingTier[];
  /** Flat monthly fee added to every bill */
  base?: number;
  /** Highest usage on the slider */
  max?: number;
  /** Usage is rounded to a multiple of this */
  step?: number;
  /** The number the tier prices are quoted for, so 1000 means "per 1,000 units" */
  rateUnit?: number;
  /** What is counted, in the plural, such as `requests` */
  unit?: string;
  /** Usage the slider opens on */
  defaultValue?: number;
  /** Percent taken off when billing yearly. 0 hides the billing switch */
  yearlyDiscount?: number;
  /** ISO currency code */
  currency?: string;
  /** Text on the button */
  cta?: string;
  /** Called with the estimate when the button is pressed */
  onSelect?: (estimate: PricingEstimate) => void;
  /** Additional classes */
  className?: string;
}

const compact = (n: number) => {
  const f = (v: number) => String(Math.round(v * 10) / 10).replace(/\.0$/, "");
  const a = Math.abs(n);
  return a >= 1e9 ? `${f(n / 1e9)}B` : a >= 1e6 ? `${f(n / 1e6)}M` : a >= 1e3 ? `${f(n / 1e3)}k` : String(Math.round(n));
};

const money = (v: number, currency: string, digits?: number) => {
  const d = digits ?? (v < 100 ? 2 : 0);
  return new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: d, maximumFractionDigits: d }).format(v);
};

/** "250k", "2.4M" and "1,200,000" all read as numbers. */
function parseUsage(text: string) {
  const m = /^([\d,]*\.?\d+)\s*([kmb])?$/i.exec(text.trim());
  if (!m) return null;
  const n = Number(m[1].replace(/,/g, ""));
  const mult = { k: 1e3, m: 1e6, b: 1e9 }[(m[2] ?? "").toLowerCase() as "k" | "m" | "b"] ?? 1;
  return Number.isFinite(n) ? n * mult : null;
}

/** From the first tier's amber to the last tier's red: a deeper colour for each step up. */
const heat = (i: number, n: number) => {
  const t = n <= 1 ? 0 : i / (n - 1);
  const from = [251, 191, 119];
  const to = [220, 74, 38];
  return `rgb(${from.map((c, k) => Math.round(c + (to[k] - c) * t)).join(",")})`;
};

export function UsagePricing({
  tiers,
  base = 0,
  max = 10_000_000,
  step = 1000,
  rateUnit = 1000,
  unit = "requests",
  defaultValue,
  yearlyDiscount = 20,
  currency = "USD",
  cta = "Start building",
  onSelect,
  className,
}: UsagePricingProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId().replace(/:/g, "");
  const T = tiers.length;
  const caps = tiers.map((t, i) => (i === T - 1 ? max : Math.min(t.upTo ?? max, max)));

  const clampUsage = (n: number) => Math.min(max, Math.max(0, Math.round(n / step) * step));
  const fromPos = (p: number) => {
    const i = Math.min(T - 1, Math.floor(p * T));
    const f = Math.min(1, p * T - i);
    const lo = i === 0 ? 0 : caps[i - 1];
    return lo + f * (caps[i] - lo);
  };
  const toPos = (u: number) => {
    const i = Math.max(0, caps.findIndex((c) => u <= c));
    const lo = i === 0 ? 0 : caps[i - 1];
    return Math.min(1, (i + (u - lo) / Math.max(1, caps[i] - lo)) / T);
  };

  const [usage, setUsage] = useState(() => clampUsage(defaultValue ?? caps[Math.min(1, T - 1)] * 0.4));
  const [yearly, setYearly] = useState(false);
  const [text, setText] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  const pos = T ? toPos(usage) : 0;
  let before = 0;
  let cost = 0;
  const rows = tiers.map((t, i) => {
    const units = Math.max(0, Math.min(usage, caps[i]) - before);
    const c = (units / rateUnit) * t.price;
    const row = { i, from: before, to: caps[i], units, cost: c, price: t.price };
    before = caps[i];
    cost += c;
    return row;
  });
  const active = Math.min(T - 1, Math.max(0, Math.floor(pos * T - 1e-9)));
  const monthlyFull = base + cost;
  const discount = yearlyDiscount > 0 && yearly ? 1 - yearlyDiscount / 100 : 1;
  const monthly = monthlyFull * discount;

  // The big number counts to its new value instead of jumping.
  const [shown, setShown] = useState(monthly);
  const shownRef = useRef(monthly);
  useEffect(() => {
    if (reduce) {
      shownRef.current = monthly;
      setShown(monthly);
      return;
    }
    const controls = animate(shownRef.current, monthly, {
      duration: 0.45,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => {
        shownRef.current = v;
        setShown(v);
      },
    });
    return () => controls.stop();
  }, [monthly, reduce]);

  if (T === 0) return null;

  const commit = () => {
    const n = text === null ? null : parseUsage(text);
    if (n !== null) setUsage(clampUsage(n));
    setText(null);
  };
  const tierLabel = (r: { i: number; from: number; to: number }) => (r.i === 0 ? `First ${compact(r.to)}` : r.i === T - 1 ? `${compact(r.from)}+` : `${compact(r.from)} to ${compact(r.to)}`);
  const rate = (p: number) => `${money(p, currency, p < 0.01 ? 4 : 2)} / ${compact(rateUnit)}`;
  const THUMB = 28;

  return (
    <div className={cn("w-full rounded-[28px] bg-white p-6 text-zinc-900 shadow-[0_0_0_1px_rgba(24,24,27,0.07),0_30px_80px_-30px_rgba(0,0,0,0.55)] sm:p-8 dark:bg-zinc-900 dark:text-zinc-50 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_30px_80px_-30px_rgba(0,0,0,0.9)]", className)}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[12.5px] font-medium text-zinc-500 dark:text-zinc-400">Estimated bill</p>
          <p className="mt-2 flex items-baseline gap-2">
            <span className="font-display text-[52px] font-semibold leading-none tracking-[-0.045em] tabular-nums">{money(shown, currency, shown < 100 ? 2 : 0)}</span>
            <span className="text-[14px] text-zinc-500 dark:text-zinc-400">/ month</span>
          </p>
          <p className="mt-2 h-5 text-[12.5px] text-zinc-500 dark:text-zinc-400">
            {yearly && yearlyDiscount > 0 ? (
              <>
                Billed {money(monthly * 12, currency, 0)} a year <span className="text-emerald-600 dark:text-emerald-400">· you save {money(monthlyFull * 12 - monthly * 12, currency, 0)}</span>
              </>
            ) : (
              <>Includes a {money(base, currency, 0)} platform fee</>
            )}
          </p>
        </div>
        {yearlyDiscount > 0 && (
          <div role="radiogroup" aria-label="Billing period" className="flex rounded-full bg-zinc-100 p-1 dark:bg-white/[0.06]">
            {[
              { y: false, label: "Monthly" },
              { y: true, label: "Yearly" },
            ].map((o) => (
              <button
                key={o.label}
                type="button"
                role="radio"
                aria-checked={yearly === o.y}
                onClick={() => setYearly(o.y)}
                className={cn("relative cursor-pointer rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors", yearly === o.y ? "text-white dark:text-zinc-900" : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-50")}
              >
                {yearly === o.y && <motion.span layoutId={`${uid}-bill`} transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }} className="absolute inset-0 rounded-full bg-zinc-900 dark:bg-white" />}
                <span className="relative flex items-center gap-1.5">
                  {o.label}
                  {o.y && <span className={cn("rounded-full px-1.5 text-[10.5px] font-semibold", yearly ? "bg-emerald-400/90 text-emerald-950" : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300")}>-{yearlyDiscount}%</span>}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-8">
        <div className="flex items-center justify-between gap-3">
          <label htmlFor={`${uid}-usage`} className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300">
            {unit.charAt(0).toUpperCase() + unit.slice(1)} per month
          </label>
          <input
            id={`${uid}-usage`}
            inputMode="decimal"
            value={text ?? usage.toLocaleString("en-US")}
            onFocus={(e) => {
              setText(String(usage));
              e.currentTarget.select();
            }}
            onChange={(e) => setText(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              else if (e.key === "Escape") {
                setText(null);
                e.currentTarget.blur();
              }
            }}
            aria-describedby={`${uid}-hint`}
            className="h-9 w-[148px] rounded-lg bg-zinc-100 px-3 text-right text-[14px] font-medium tabular-nums outline-none ring-1 ring-inset ring-transparent transition-shadow focus:bg-white focus:ring-2 focus:ring-zinc-900 dark:bg-white/[0.06] dark:focus:bg-transparent dark:focus:ring-white/70"
          />
        </div>
        <p id={`${uid}-hint`} className="sr-only">
          Type a number, or something like 250k or 2.4M, and press Enter.
        </p>

        <div className="relative mt-3 h-[44px] select-none">
          {/* tier segments, each an equal slice, filling up to the thumb */}
          <div className="absolute inset-x-0 top-1/2 flex h-2.5 -translate-y-1/2 gap-[3px]">
            {rows.map((r) => {
              const fill = Math.min(1, Math.max(0, pos * T - r.i));
              return (
                <div key={r.i} className="relative flex-1 overflow-hidden rounded-full bg-zinc-200 dark:bg-white/10">
                  <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${fill * 100}%`, background: heat(r.i, T) }} />
                </div>
              );
            })}
          </div>
          <input
            type="range"
            min={0}
            max={1000}
            step={1}
            value={Math.round(pos * 1000)}
            onChange={(e) => setUsage(clampUsage(fromPos(Number(e.target.value) / 1000)))}
            onPointerDown={() => setDragging(true)}
            onPointerUp={() => setDragging(false)}
            onPointerCancel={() => setDragging(false)}
            onKeyDown={() => setDragging(false)}
            aria-label={`${unit} per month`}
            aria-valuetext={`${usage.toLocaleString("en-US")} ${unit} per month, ${money(monthly, currency)} a month`}
            className="peer absolute inset-0 h-full w-full cursor-grab opacity-0 active:cursor-grabbing"
          />
          {/* our own thumb, so it can grow and carry the value; it follows the real input above */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 rounded-full peer-focus-visible:ring-4 peer-focus-visible:ring-zinc-900/25 dark:peer-focus-visible:ring-white/40"
            style={{ left: `calc(${pos * 100}% + ${(0.5 - pos) * THUMB}px - ${THUMB / 2}px)`, width: THUMB, height: THUMB }}
          >
            <motion.div
              animate={{ scale: dragging ? 1.18 : 1 }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 500, damping: 26 }}
              className="h-full w-full rounded-full bg-white shadow-[0_0_0_1px_rgba(24,24,27,0.12),0_6px_16px_-4px_rgba(24,24,27,0.4)] dark:bg-zinc-100"
            >
              <span className="absolute inset-[9px] rounded-full" style={{ background: heat(active, T) }} />
            </motion.div>
            <motion.span
              animate={{ opacity: dragging ? 1 : 0, y: dragging ? 0 : 4 }}
              transition={{ duration: reduce ? 0 : 0.15 }}
              className="absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-zinc-900 px-2.5 py-1 text-[12px] font-semibold tabular-nums text-white dark:bg-white dark:text-zinc-900"
            >
              {compact(usage)}
            </motion.span>
          </motion.div>
        </div>

        <div className="mt-1 flex gap-[3px]">
          {rows.map((r) => (
            <div key={r.i} className={cn("flex-1 text-center transition-colors", r.i === active ? "text-zinc-900 dark:text-zinc-50" : "text-zinc-400 dark:text-zinc-500")}>
              <p className="text-[12.5px] font-semibold tabular-nums">{rate(r.price)}</p>
              <p className="mt-0.5 text-[11px]">{tierLabel(r)}</p>
            </div>
          ))}
        </div>
      </div>

      <dl className="mt-6 divide-y divide-zinc-100 rounded-2xl bg-zinc-50 px-4 py-1 text-[13px] dark:divide-white/[0.06] dark:bg-white/[0.04]">
        {rows.map((r) => (
          <div key={r.i} className={cn("flex items-center justify-between gap-3 py-2.5 transition-opacity", r.units > 0 ? "opacity-100" : "opacity-40")}>
            <dt className="flex items-center gap-2 text-zinc-600 dark:text-zinc-300">
              <span className="h-2 w-2 rounded-full" style={{ background: heat(r.i, T) }} />
              {tierLabel(r)}
              <span className="text-zinc-400 dark:text-zinc-500">· {compact(r.units)}</span>
            </dt>
            <dd className="font-medium tabular-nums">{money(r.cost, currency, 2)}</dd>
          </div>
        ))}
        {base > 0 && (
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt className="text-zinc-600 dark:text-zinc-300">Platform fee</dt>
            <dd className="font-medium tabular-nums">{money(base, currency, 2)}</dd>
          </div>
        )}
      </dl>

      <button
        type="button"
        onClick={() => onSelect?.({ usage, yearly, monthly, total: yearly ? monthly * 12 : monthly })}
        className="group mt-6 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-zinc-900 text-[15px] font-semibold text-white transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200 dark:focus-visible:outline-white"
      >
        {cta}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </button>
      <p role="status" aria-live="polite" className="sr-only">
        {`${compact(usage)} ${unit} a month is ${money(monthly, currency)} a month`}
      </p>
    </div>
  );
}
