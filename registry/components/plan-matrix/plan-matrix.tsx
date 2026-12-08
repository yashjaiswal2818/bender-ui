"use client";

import React, { useId, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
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

export function PlanMatrix({
  plans,
  rows,
  variant = "highlighted",
  className,
}: PlanMatrixProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const [billing, setBilling] = useState<"monthly" | "yearly">("yearly");
  const [diffOnly, setDiffOnly] = useState(false);

  const visibleRows = useMemo(() => {
    if (!diffOnly) return rows;
    return rows.filter((row) => {
      const vals = plans.map((p) => row.values[p.id]);
      return new Set(vals).size > 1;
    });
  }, [diffOnly, plans, rows]);

  const formatPrice = (val: number | string) =>
    typeof val === "number" ? `$${val}` : val;

  return (
    <section
      aria-label="Plan comparison"
      className={cn(
        "relative w-full max-w-[640px] overflow-hidden rounded-2xl border border-indigo-200/80 bg-white text-zinc-900 shadow-[0_14px_38px_rgba(79,70,229,0.08)] dark:border-indigo-400/18 dark:bg-[#0d1019] dark:text-zinc-100 dark:shadow-[0_20px_50px_rgba(0,0,0,0.55),0_0_36px_rgba(99,102,241,0.08)]",
        className
      )}
    >
      {/* Ambient top gradient wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-indigo-500/[0.08] via-violet-500/[0.04] to-transparent dark:from-indigo-500/[0.12] dark:via-violet-500/[0.05]"
      />

      {/* Top toolbar */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 px-4 py-3 dark:border-white/10">
        <div
          role="group"
          aria-label="Billing interval"
          className="inline-flex items-center rounded-xl border border-zinc-200/80 bg-zinc-100/90 p-0.5 dark:border-white/10 dark:bg-[#141826]"
        >
          {(["monthly", "yearly"] as const).map((mode) => {
            const active = billing === mode;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                onClick={() => setBilling(mode)}
                className={cn(
                  "relative inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 text-[12px] font-medium capitalize transition-colors",
                  active
                    ? "text-white"
                    : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                )}
              >
                {active && (
                  <motion.span
                    layoutId={`${uid}-billing`}
                    transition={
                      reduce
                        ? { duration: 0.08 }
                        : { type: "spring", stiffness: 480, damping: 34 }
                    }
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-lg bg-gradient-to-b from-indigo-500 to-violet-600 shadow-[0_2px_10px_rgba(99,102,241,0.45)]"
                  />
                )}
                <span className="relative z-10">{mode}</span>
                {mode === "yearly" && (
                  <span
                    className={cn(
                      "relative z-10 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                      active
                        ? "bg-emerald-400/25 text-emerald-100 ring-1 ring-emerald-300/35"
                        : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    )}
                  >
                    -20%
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          aria-pressed={diffOnly}
          onClick={() => setDiffOnly((d) => !d)}
          className={cn(
            "inline-flex h-7.5 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-medium transition-colors",
            diffOnly
              ? "border-violet-400/45 bg-violet-500/18 text-violet-700 dark:text-violet-200"
              : "border-zinc-200 bg-zinc-50 text-zinc-600 hover:text-zinc-950 dark:border-white/10 dark:bg-[#141826] dark:text-zinc-400 dark:hover:text-white"
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full transition-colors",
              diffOnly ? "bg-violet-400" : "bg-zinc-400 dark:bg-zinc-600"
            )}
          />
          Differences only
        </button>
      </div>

      {/* Semantic comparison table */}
      <div className="relative z-10 overflow-x-auto">
        <table className="w-full border-collapse text-left text-[13px]">
          <thead>
            <tr className="border-b border-zinc-200/80 dark:border-white/10">
              <th
                scope="col"
                className="w-[38%] px-4 py-4 text-[11px] font-semibold uppercase tracking-[0.06em] text-zinc-400 dark:text-indigo-200/55"
              >
                Capability
              </th>
              {plans.map((plan) => {
                const isFeatured = variant === "highlighted" && plan.featured;
                const price =
                  billing === "yearly" ? plan.yearly : plan.monthly;
                return (
                  <th
                    key={plan.id}
                    scope="col"
                    className={cn(
                      "relative px-3 py-4 text-center font-medium",
                      isFeatured &&
                        "bg-gradient-to-b from-indigo-500/[0.14] to-violet-500/[0.06] shadow-[inset_0_2px_0_0_#818cf8]"
                    )}
                  >
                    <div className="flex items-center justify-center gap-1.5">
                      <span
                        className={cn(
                          "text-[13px] font-semibold",
                          isFeatured
                            ? "text-indigo-700 dark:text-indigo-100"
                            : "text-zinc-950 dark:text-white"
                        )}
                      >
                        {plan.name}
                      </span>
                      {isFeatured && (
                        <span className="rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-wide text-white shadow-[0_2px_8px_rgba(99,102,241,0.4)]">
                          Popular
                        </span>
                      )}
                    </div>
                    <div
                      className={cn(
                        "mt-1 font-mono text-[13px] font-semibold tabular-nums",
                        isFeatured
                          ? "text-indigo-600 dark:text-indigo-300"
                          : "text-zinc-600 dark:text-zinc-300"
                      )}
                    >
                      {formatPrice(price)}
                      {typeof price === "number" && (
                        <span className="text-[10.5px] font-normal opacity-75">
                          /mo
                        </span>
                      )}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-zinc-200/70 dark:divide-white/8">
            {visibleRows.map((row) => (
              <tr
                key={row.label}
                className="transition-colors hover:bg-indigo-500/[0.03] dark:hover:bg-white/[0.025]"
              >
                <th
                  scope="row"
                  className="px-4 py-3 font-medium text-zinc-700 dark:text-zinc-300"
                >
                  {row.label}
                </th>
                {plans.map((plan) => {
                  const isFeatured = variant === "highlighted" && plan.featured;
                  const val = row.values[plan.id];
                  return (
                    <td
                      key={plan.id}
                      className={cn(
                        "px-3 py-3 text-center",
                        isFeatured &&
                          "bg-indigo-500/[0.06] dark:bg-indigo-500/[0.08]"
                      )}
                    >
                      {typeof val === "boolean" ? (
                        val ? (
                          <span
                            aria-label="Included"
                            className={cn(
                              "mx-auto inline-grid h-5 w-5 place-items-center rounded-full ring-1",
                              isFeatured
                                ? "bg-indigo-500/20 text-indigo-600 ring-indigo-400/40 dark:text-indigo-300"
                                : "bg-emerald-500/15 text-emerald-600 ring-emerald-500/30 dark:text-emerald-400"
                            )}
                          >
                            <Check className="h-3 w-3 stroke-[2.75]" />
                          </span>
                        ) : (
                          <Minus
                            aria-label="Not included"
                            className="mx-auto h-4 w-4 text-zinc-300 dark:text-zinc-600"
                          />
                        )
                      ) : (
                        <span
                          className={cn(
                            "inline-block rounded-md px-2 py-0.5 font-mono text-[11.5px] tabular-nums",
                            isFeatured
                              ? "bg-indigo-500/15 font-medium text-indigo-700 ring-1 ring-indigo-400/25 dark:text-indigo-200"
                              : "text-zinc-700 dark:text-zinc-300"
                          )}
                        >
                          {val}
                        </span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
