"use client";

import React, { useId, useMemo, useState } from "react";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export type PlanMatrixVariant = "highlighted" | "flat";

export interface PlanColumn {
  /** Unique plan identifier */
  id: string;
  /** Plan display name */
  name: string;
  /** Monthly price in USD (or custom string like "Custom") */
  monthly: number | string;
  /** Yearly-billed monthly price in USD (or custom string) */
  yearly: number | string;
  /** Highlight this tier as recommended */
  featured?: boolean;
}

export interface PlanFeatureRow {
  /** Feature label */
  label: string;
  /** Cell values keyed by PlanColumn.id (boolean renders check/dash, string renders text) */
  values: Record<string, boolean | string>;
}

export interface PlanMatrixProps {
  /** Plan columns (typically 3) */
  plans: PlanColumn[];
  /** Feature comparison rows */
  rows: PlanFeatureRow[];
  /** Visual table variation */
  variant?: PlanMatrixVariant;
  /** Additional CSS classes */
  className?: string;
}

/** Price that rolls vertically when it changes. */
function RollingPrice({ value, direction }: { value: number | string; direction: 1 | -1 }) {
  if (typeof value !== "number") {
    return <span className="font-display text-[26px] font-semibold leading-none tracking-[-0.04em]">{value}</span>;
  }
  return (
    <span className="inline-flex items-baseline">
      <span className="mr-0.5 self-start pt-1 text-[12px] font-medium text-zinc-500">$</span>
      <span className="relative inline-flex overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={direction}>
          <motion.span
            key={value}
            custom={direction}
            variants={{
              enter: (d: number) => ({ y: d * 18, opacity: 0, filter: "blur(4px)" }),
              center: { y: 0, opacity: 1, filter: "blur(0px)" },
              exit: (d: number) => ({ y: d * -18, opacity: 0, filter: "blur(4px)" }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            className="font-display text-[26px] font-semibold tabular-nums leading-none tracking-[-0.04em]"
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className="ml-1 text-[11px] text-zinc-500">/mo</span>
    </span>
  );
}

export function PlanMatrix({ plans, rows, variant = "highlighted", className }: PlanMatrixProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const [billing, setBilling] = useState<"monthly" | "yearly">("yearly");
  const [diffOnly, setDiffOnly] = useState(false);

  const visibleRows = useMemo(() => {
    if (!diffOnly) return rows;
    return rows.filter((row) => new Set(plans.map((p) => row.values[p.id])).size > 1);
  }, [diffOnly, plans, rows]);

  const direction: 1 | -1 = billing === "yearly" ? 1 : -1;
  const hidden = rows.length - visibleRows.length;

  return (
    <MotionConfig transition={reduce ? { duration: 0 } : { type: "spring", bounce: 0.15, visualDuration: 0.4 }}>
      <section
        aria-label="Plan comparison"
        className={cn(
          "relative w-full max-w-[660px] overflow-hidden rounded-[22px] bg-white text-zinc-900 shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_20px_50px_-16px_rgba(0,0,0,0.15)]",
          "dark:bg-[#0b0b0d] dark:text-zinc-100 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)]",
          className
        )}
      >
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-2 pt-4">
          <div
            role="radiogroup"
            aria-label="Billing interval"
            className="inline-flex items-center rounded-full bg-black/[0.04] p-0.5 ring-1 ring-inset ring-black/[0.05] dark:bg-white/[0.04] dark:ring-white/[0.06]"
          >
            {(["monthly", "yearly"] as const).map((mode) => {
              const active = billing === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setBilling(mode)}
                  className={cn(
                    "relative inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-zinc-400",
                    active ? "text-zinc-950" : "text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId={`${uid}-billing`}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.12),0_0_0_1px_rgba(0,0,0,0.04)] dark:bg-zinc-100"
                    />
                  )}
                  <span className="relative">{mode}</span>
                  {mode === "yearly" && (
                    <span className="relative rounded-full bg-emerald-500/15 px-1.5 font-mono text-[9.5px] font-semibold leading-[16px] text-emerald-600">
                      −20%
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={diffOnly}
            onClick={() => setDiffOnly((d) => !d)}
            className="group inline-flex cursor-pointer items-center gap-2 text-[12px] font-medium text-zinc-500 transition-colors hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-zinc-400 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <span
              className={cn(
                "relative h-[18px] w-[30px] rounded-full transition-colors duration-300",
                diffOnly ? "bg-emerald-500" : "bg-black/10 dark:bg-white/10"
              )}
            >
              <motion.span
                layout
                className="absolute top-[2px] h-[14px] w-[14px] rounded-full bg-white shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
                style={{ left: diffOnly ? 14 : 2 }}
              />
            </span>
            Differences only
            <AnimatePresence>
              {diffOnly && hidden > 0 && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="rounded-full bg-black/[0.05] px-1.5 font-mono text-[10px] tabular-nums leading-[16px] text-zinc-500 dark:bg-white/[0.06]"
                >
                  −{hidden}
                </motion.span>
              )}
            </AnimatePresence>
          </button>
        </div>

        <div className="overflow-x-auto px-2 pb-2">
          <table className="w-full border-separate border-spacing-0 text-left text-[13px]">
            <thead>
              <tr>
                <th scope="col" className="w-[36%] px-3 pb-4 pt-5 align-bottom font-mono text-[9.5px] font-medium uppercase tracking-[0.16em] text-zinc-500">
                  Compare plans
                </th>
                {plans.map((plan) => {
                  const featured = variant === "highlighted" && plan.featured;
                  const price = billing === "yearly" ? plan.yearly : plan.monthly;
                  return (
                    <th
                      key={plan.id}
                      scope="col"
                      className={cn(
                        "relative px-3 pb-4 pt-5 text-left align-bottom font-normal",
                        featured && "rounded-t-[16px] bg-black/[0.025] dark:bg-white/[0.035]"
                      )}
                    >
                      {featured && (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-zinc-900/40 to-transparent dark:via-white/50"
                        />
                      )}
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-semibold tracking-[-0.01em]">{plan.name}</span>
                        {featured && (
                          <span className="rounded-full bg-zinc-900 px-1.5 font-mono text-[8.5px] font-semibold uppercase leading-[15px] tracking-[0.1em] text-white dark:bg-zinc-100 dark:text-zinc-950">
                            Popular
                          </span>
                        )}
                      </div>
                      <div className="mt-2 text-zinc-950 dark:text-zinc-50">
                        <RollingPrice value={price} direction={direction} />
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody>
              <AnimatePresence initial={false} mode="popLayout">
                {visibleRows.map((row, ri) => {
                  const last = ri === visibleRows.length - 1;
                  return (
                    <motion.tr
                      key={row.label}
                      layout="position"
                      initial={{ opacity: 0, y: -6, filter: "blur(4px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0, y: -4, filter: "blur(4px)", transition: { duration: 0.15 } }}
                      className="group/row"
                    >
                      <th
                        scope="row"
                        className="border-t border-black/[0.05] px-3 py-3 font-medium text-zinc-600 transition-colors group-hover/row:text-zinc-950 dark:border-white/[0.05] dark:text-zinc-400 dark:group-hover/row:text-zinc-100"
                      >
                        {row.label}
                      </th>
                      {plans.map((plan) => {
                        const featured = variant === "highlighted" && plan.featured;
                        const val = row.values[plan.id];
                        return (
                          <td
                            key={plan.id}
                            className={cn(
                              "border-t border-black/[0.05] px-3 py-3 dark:border-white/[0.05]",
                              featured && "bg-black/[0.025] dark:bg-white/[0.035]",
                              featured && last && "rounded-b-[16px]"
                            )}
                          >
                            {typeof val === "boolean" ? (
                              val ? (
                                <span
                                  aria-label="Included"
                                  className={cn(
                                    "inline-grid h-5 w-5 place-items-center rounded-full",
                                    featured
                                      ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                                      : "bg-black/[0.06] text-zinc-700 dark:bg-white/[0.08] dark:text-zinc-200"
                                  )}
                                >
                                  <Check className="h-3 w-3" strokeWidth={3} />
                                </span>
                              ) : (
                                <Minus aria-label="Not included" className="h-4 w-4 text-zinc-300 dark:text-zinc-700" />
                              )
                            ) : (
                              <span
                                className={cn(
                                  "text-[12.5px] tabular-nums",
                                  featured ? "font-semibold text-zinc-950 dark:text-zinc-50" : "text-zinc-600 dark:text-zinc-300"
                                )}
                              >
                                {val}
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </motion.tr>
                  );
                })}
              </AnimatePresence>
            </tbody>
          </table>
        </div>
      </section>
    </MotionConfig>
  );
}
