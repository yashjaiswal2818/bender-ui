"use client";

import React, { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, Minus, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** true = included, false = missing, "partial" = limited, or a short text value */
export type VersusCell = boolean | "partial" | string;

export interface VersusRow {
  label: string;
  /** Short explanation under the label */
  hint?: string;
  /** Your product's value */
  us: VersusCell;
  /** Each competitor's value, keyed by competitor id */
  them: Record<string, VersusCell>;
}

export interface VersusGroup {
  label: string;
  rows: VersusRow[];
}

export interface VersusTableProps {
  /** Your product */
  product: { name: string; logo?: ReactNode };
  /** Competitors to switch between */
  competitors: { id: string; name: string }[];
  /** Grouped rows */
  groups: VersusGroup[];
  /** Initially selected competitor id */
  defaultCompetitor?: string;
  /** Button under your column */
  cta?: { label: string; href?: string; onClick?: () => void };
  /** Accent colour, any CSS colour */
  accent?: string;
  /** Additional classes */
  className?: string;
}

const score = (c: VersusCell) => (c === true ? 1 : c === "partial" ? 0.5 : c === false ? 0 : 1);

function Cell({ v, ours }: { v: VersusCell; ours?: boolean }) {
  if (v === true)
    return (
      <span className={cn("grid h-6 w-6 place-items-center rounded-full", ours ? "bg-[var(--accent)] text-white shadow-[0_2px_6px_-2px_var(--accent)]" : "bg-stone-200/70 text-stone-700 dark:bg-white/10 dark:text-stone-200")}>
        <Check className="h-3.5 w-3.5" strokeWidth={3} />
        <span className="sr-only">Included</span>
      </span>
    );
  if (v === false)
    return (
      <span className="grid h-6 w-6 place-items-center text-stone-300 dark:text-stone-600">
        <X className="h-4 w-4" strokeWidth={2.5} />
        <span className="sr-only">Not included</span>
      </span>
    );
  if (v === "partial")
    return (
      <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-amber-700 dark:text-amber-400">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-amber-500/12 ring-1 ring-inset ring-amber-600/20">
          <Minus className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
        Limited
      </span>
    );
  return <span className={cn("text-[13px] font-medium", ours ? "text-stone-900 dark:text-stone-50" : "text-stone-600 dark:text-stone-400")}>{v}</span>;
}

export function VersusTable({ product, competitors, groups, defaultCompetitor, cta, accent = "#2f5fd0", className }: VersusTableProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const [rival, setRival] = useState(defaultCompetitor ?? competitors[0].id);
  const [closed, setClosed] = useState<Set<string>>(new Set());
  const rivalName = competitors.find((c) => c.id === rival)?.name ?? "";

  const all = groups.flatMap((g) => g.rows);
  const usScore = all.reduce((a, r) => a + score(r.us), 0);
  const themScore = all.reduce((a, r) => a + score(r.them[rival] ?? false), 0);
  const swap = reduce ? { duration: 0 } : { type: "spring" as const, bounce: 0, visualDuration: 0.35 };
  let rowIndex = 0;

  return (
    <div className={cn("w-full", className)} style={{ ["--accent" as string]: accent }}>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13px] text-stone-500">Compare with</p>
        <div role="radiogroup" aria-label="Competitor" className="flex flex-wrap rounded-full bg-stone-100 p-1 dark:bg-white/[0.05]">
          {competitors.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={rival === c.id}
              onClick={() => setRival(c.id)}
              className={cn("relative h-8 cursor-pointer rounded-full px-3.5 text-[12.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent)]", rival === c.id ? "text-stone-900 dark:text-stone-50" : "text-stone-500 hover:text-stone-800 dark:hover:text-stone-200")}
            >
              {rival === c.id && <motion.span layoutId={`${uid}-rival`} className="absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(28,25,23,0.1),0_0_0_1px_rgba(28,25,23,0.04)] dark:bg-white/[0.1] dark:shadow-none" transition={{ type: "spring", bounce: 0.15, visualDuration: 0.3 }} />}
              <span className="relative">{c.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl bg-white shadow-[0_0_0_1px_rgba(28,25,23,0.08),0_12px_40px_-16px_rgba(28,25,23,0.18)] dark:bg-stone-950 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]">
        {/* Our column glow, sitting behind the middle column */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-[46%] w-[27%] bg-[color-mix(in_oklab,var(--accent)_5%,transparent)] shadow-[inset_1px_0_0_color-mix(in_oklab,var(--accent)_25%,transparent),inset_-1px_0_0_color-mix(in_oklab,var(--accent)_25%,transparent)]" />
        <table className="relative w-full table-fixed border-separate border-spacing-0 text-left text-[13.5px]">
          <colgroup>
            <col className="w-[46%]" />
            <col className="w-[27%]" />
            <col className="w-[27%]" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className="px-5 pb-4 pt-5 text-[12px] font-medium uppercase tracking-[0.06em] text-stone-400">Feature</th>
              <th scope="col" className="px-4 pb-4 pt-5">
                <span className="mb-1.5 inline-block rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-white">Recommended</span>
                <span className="flex items-center gap-2 text-[15px] font-semibold tracking-[-0.015em] text-stone-900 dark:text-stone-50">
                  {product.logo}
                  {product.name}
                </span>
              </th>
              <th scope="col" className="px-4 pb-4 pt-5 align-bottom">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span key={rival} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={swap} className="block text-[15px] font-semibold tracking-[-0.015em] text-stone-700 dark:text-stone-300">
                    {rivalName}
                  </motion.span>
                </AnimatePresence>
              </th>
            </tr>
          </thead>
          {groups.map((g) => {
            const isClosed = closed.has(g.label);
            return (
              <tbody key={g.label}>
                <tr>
                  <th colSpan={3} scope="colgroup" className="border-t border-stone-100 p-0 dark:border-white/[0.06]">
                    <button
                      type="button"
                      aria-expanded={!isClosed}
                      onClick={() =>
                        setClosed((s) => {
                          const n = new Set(s);
                          if (n.has(g.label)) n.delete(g.label);
                          else n.add(g.label);
                          return n;
                        })
                      }
                      className="flex w-full cursor-pointer items-center gap-2 bg-stone-50/70 px-5 py-2.5 text-left text-[12.5px] font-semibold text-stone-800 transition-colors hover:bg-stone-100/70 dark:bg-white/[0.02] dark:text-stone-200 dark:hover:bg-white/[0.04]"
                    >
                      <motion.span animate={{ rotate: isClosed ? -90 : 0 }} transition={swap}>
                        <ChevronDown className="h-3.5 w-3.5 text-stone-400" />
                      </motion.span>
                      {g.label}
                      <span className="font-normal text-stone-400">{g.rows.length}</span>
                    </button>
                  </th>
                </tr>
                {!isClosed &&
                  g.rows.map((r) => {
                    const i = rowIndex++;
                    return (
                      <motion.tr key={r.label} initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
                        <th scope="row" className="border-t border-stone-100 px-5 py-3 font-normal dark:border-white/[0.05]">
                          <span className="block font-medium text-stone-800 dark:text-stone-200">{r.label}</span>
                          {r.hint && <span className="mt-0.5 block text-[12px] text-stone-500">{r.hint}</span>}
                        </th>
                        <td className="border-t border-stone-100 px-4 py-3 dark:border-white/[0.05]">
                          <Cell v={r.us} ours />
                        </td>
                        <td className="border-t border-stone-100 px-4 py-3 dark:border-white/[0.05]">
                          <AnimatePresence mode="popLayout" initial={false}>
                            <motion.span
                              key={`${rival}-${String(r.them[rival])}`}
                              className="inline-flex"
                              initial={{ opacity: 0, scale: 0.8, filter: "blur(3px)" }}
                              animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                              exit={{ opacity: 0, scale: 0.8, transition: { duration: 0.1 } }}
                              transition={{ ...swap, delay: reduce ? 0 : Math.min(0.3, i * 0.025) }}
                            >
                              <Cell v={r.them[rival] ?? false} />
                            </motion.span>
                          </AnimatePresence>
                        </td>
                      </motion.tr>
                    );
                  })}
              </tbody>
            );
          })}
          <tfoot>
            <tr>
              <th scope="row" className="border-t border-stone-100 px-5 py-4 text-[12.5px] font-medium text-stone-500 dark:border-white/[0.06]">
                Coverage
              </th>
              {[usScore, themScore].map((s, k) => (
                <td key={k} className="border-t border-stone-100 px-4 py-4 dark:border-white/[0.06]">
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-100 dark:bg-white/[0.06]">
                      <motion.div className={cn("h-full rounded-full", k === 0 ? "bg-[var(--accent)]" : "bg-stone-400 dark:bg-stone-500")} animate={{ width: `${(s / all.length) * 100}%` }} transition={swap} />
                    </div>
                    <span className="w-12 text-right text-[12px] font-semibold tabular-nums text-stone-700 dark:text-stone-300">
                      {Math.round((s / all.length) * 100)}%
                    </span>
                  </div>
                  {k === 0 && cta && (
                    <a
                      href={cta.href ?? "#"}
                      onClick={cta.onClick}
                      className="mt-3 flex h-9 items-center justify-center rounded-full bg-[var(--accent)] text-[12.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      {cta.label}
                    </a>
                  )}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}
