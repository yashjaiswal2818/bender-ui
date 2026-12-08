"use client";

import React, { useId, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type ChangelogTag = "Feature" | "Improvement" | "Fix";

export interface ChangelogEntry {
  /** Unique release identifier */
  id: string;
  /** Semantic version pill (e.g. "v2.4") */
  version: string;
  /** Human-readable release date */
  date: string;
  /** Release category tag */
  tag: ChangelogTag;
  /** Short headline */
  title: string;
  /** Concise summary line */
  summary: string;
  /** Optional detailed bullet points shown when expanded */
  details?: string[];
}

export interface ChangelogFeedProps {
  /** Ordered list of release entries (newest first) */
  entries: ChangelogEntry[];
  /** Optional section heading */
  heading?: string;
  /** Additional CSS classes */
  className?: string;
}

const TAG_BADGE: Record<ChangelogTag, string> = {
  Feature:
    "bg-sky-500/12 text-sky-600 ring-sky-500/25 dark:bg-sky-400/15 dark:text-sky-300 dark:ring-sky-400/25",
  Improvement:
    "bg-emerald-500/12 text-emerald-700 ring-emerald-500/25 dark:bg-emerald-400/15 dark:text-emerald-300 dark:ring-emerald-400/25",
  Fix: "bg-amber-500/12 text-amber-700 ring-amber-500/25 dark:bg-amber-400/15 dark:text-amber-300 dark:ring-amber-400/25",
};

const FILTERS: readonly ("All" | ChangelogTag)[] = [
  "All",
  "Feature",
  "Improvement",
  "Fix",
];

export function ChangelogFeed({
  entries,
  heading = "Changelog",
  className,
}: ChangelogFeedProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const [filter, setFilter] = useState<"All" | ChangelogTag>("All");
  const [openId, setOpenId] = useState<string | null>(entries[0]?.id ?? null);

  const visible = useMemo(
    () =>
      filter === "All"
        ? entries
        : entries.filter((entry) => entry.tag === filter),
    [entries, filter]
  );

  return (
    <section
      aria-label={heading}
      className={cn(
        "w-full max-w-[580px] overflow-hidden rounded-2xl border border-zinc-200/90 bg-white text-zinc-900 shadow-[0_14px_36px_rgba(0,0,0,0.08)] dark:border-white/12 dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_18px_46px_rgba(0,0,0,0.5)]",
        className
      )}
    >
      {/* Header + filter tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200/80 px-5 py-3.5 dark:border-white/10">
        <h3 className="font-display text-[15.5px] font-semibold tracking-[-0.015em]">
          {heading}
        </h3>

        <div
          role="group"
          aria-label="Filter releases"
          className="inline-flex items-center gap-0.5 rounded-xl bg-zinc-100 p-0.5 dark:bg-zinc-800/80"
        >
          {FILTERS.map((tag) => {
            const active = filter === tag;
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(tag)}
                className={cn(
                  "relative cursor-pointer rounded-lg px-2.5 py-1 text-[11.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400",
                  active
                    ? "text-zinc-950 dark:text-white"
                    : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                )}
              >
                {active && (
                  <motion.span
                    layoutId={`${uid}-filter`}
                    transition={
                      reduce
                        ? { duration: 0.08 }
                        : { type: "spring", stiffness: 480, damping: 34 }
                    }
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-lg bg-white shadow-2xs dark:bg-zinc-700"
                  />
                )}
                <span className="relative z-10">{tag}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Timeline list */}
      <div className="divide-y divide-zinc-200/80 dark:divide-white/10">
        <AnimatePresence initial={false}>
          {visible.map((entry) => {
            const hasDetails = Boolean(entry.details && entry.details.length);
            const isOpen = openId === entry.id;

            return (
              <motion.article
                key={entry.id}
                layout
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="px-5 py-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200">
                        {entry.version}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10.5px] font-medium ring-1 ring-inset",
                          TAG_BADGE[entry.tag]
                        )}
                      >
                        {entry.tag}
                      </span>
                      <span className="text-[11.5px] text-zinc-400 dark:text-zinc-500">
                        {entry.date}
                      </span>
                    </div>

                    <h4 className="mt-2 text-[14px] font-semibold tracking-[-0.01em] text-zinc-950 dark:text-white">
                      {entry.title}
                    </h4>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                      {entry.summary}
                    </p>
                  </div>

                  {hasDetails && (
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-label={isOpen ? "Hide release details" : "Show release details"}
                      onClick={() => setOpenId(isOpen ? null : entry.id)}
                      className="mt-1 grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:hover:bg-white/10 dark:hover:text-zinc-200"
                    >
                      <motion.span
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={{ duration: 0.2 }}
                      >
                        <ChevronDown className="h-4 w-4" />
                      </motion.span>
                    </button>
                  )}
                </div>

                <AnimatePresence initial={false}>
                  {hasDetails && isOpen && (
                    <motion.ul
                      initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                      exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="mt-3 space-y-1.5 overflow-hidden border-l border-zinc-200 pl-3.5 text-[12.5px] text-zinc-600 dark:border-white/12 dark:text-zinc-400"
                    >
                      {entry.details!.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </div>
    </section>
  );
}
