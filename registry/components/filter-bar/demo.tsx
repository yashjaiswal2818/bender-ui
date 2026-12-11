"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleDashed, CircleDot, Flag, Moon, Sun, Tag, Type, User } from "lucide-react";
import { cn } from "@/lib/utils";
import { applyFilters, FilterBar, type Filter, type FilterField } from "./filter-bar";

const dot = (c: string) => <span className="block h-2 w-2 rounded-full" style={{ background: c }} />;
const face = (initials: string, c: string) => (
  <span className="grid h-4 w-4 place-items-center rounded-full text-[7px] font-bold text-white" style={{ background: c }}>
    {initials}
  </span>
);
const bars = (n: number) => (
  <span className="flex h-3 items-end gap-[1.5px]">
    {[1, 2, 3].map((i) => (
      <span key={i} className={cn("w-[3px] rounded-[1px]", i <= n ? "bg-stone-600 dark:bg-stone-300" : "bg-stone-300 dark:bg-stone-600")} style={{ height: `${i * 4}px` }} />
    ))}
  </span>
);

const STATUS = [
  { value: "backlog", label: "Backlog", icon: <CircleDashed className="text-stone-400" /> },
  { value: "todo", label: "Todo", icon: dot("#a8a29e") },
  { value: "progress", label: "In progress", icon: dot("#d69e2e") },
  { value: "review", label: "In review", icon: dot("#2f5fd0") },
  { value: "done", label: "Done", icon: dot("#2f6f4f") },
];
const PRIORITY = [
  { value: "1", label: "Urgent", icon: <Flag className="text-[#b4412c]" /> },
  { value: "2", label: "High", icon: bars(3) },
  { value: "3", label: "Medium", icon: bars(2) },
  { value: "4", label: "Low", icon: bars(1) },
];
const PEOPLE = [
  { value: "mc", label: "Maya Chen", icon: face("MC", "#b7791f") },
  { value: "dk", label: "Daniel Kim", icon: face("DK", "#2f6f4f") },
  { value: "rs", label: "Rosa Silva", icon: face("RS", "#b4412c") },
  { value: "ta", label: "Tom Adeyemi", icon: face("TA", "#2f5fd0") },
];
const LABELS = [
  { value: "bug", label: "Bug", icon: dot("#b4412c") },
  { value: "feature", label: "Feature", icon: dot("#7c6a4f") },
  { value: "perf", label: "Performance", icon: dot("#b7791f") },
  { value: "design", label: "Design", icon: dot("#2f6f4f") },
];

const FIELDS: FilterField[] = [
  { key: "status", label: "Status", icon: <CircleDot />, type: "option", options: STATUS },
  { key: "priority", label: "Priority", icon: <Flag />, type: "option", options: PRIORITY },
  { key: "assignee", label: "Assignee", icon: <User />, type: "option", options: PEOPLE },
  { key: "labels", label: "Labels", icon: <Tag />, type: "option", options: LABELS },
  { key: "title", label: "Title", icon: <Type />, type: "text" },
];

type Issue = { id: string; title: string; status: string; priority: string; assignee: string; labels: string[] };
const ISSUES: Issue[] = [
  { id: "NB-214", title: "Checkout fails when the coupon field is left empty", status: "progress", priority: "1", assignee: "dk", labels: ["bug"] },
  { id: "NB-213", title: "Add CSV export to the invoices table", status: "todo", priority: "3", assignee: "mc", labels: ["feature"] },
  { id: "NB-211", title: "Dashboard takes 4s to load for large workspaces", status: "review", priority: "2", assignee: "ta", labels: ["perf"] },
  { id: "NB-209", title: "Redesign the empty state for new projects", status: "progress", priority: "3", assignee: "rs", labels: ["design"] },
  { id: "NB-207", title: "Session expires while typing a long comment", status: "todo", priority: "2", assignee: "dk", labels: ["bug"] },
  { id: "NB-205", title: "Keyboard shortcut to duplicate an issue", status: "backlog", priority: "4", assignee: "mc", labels: ["feature"] },
  { id: "NB-204", title: "Avatar images are blurry on retina screens", status: "done", priority: "4", assignee: "rs", labels: ["bug", "design"] },
  { id: "NB-201", title: "Cache search results between page loads", status: "review", priority: "3", assignee: "ta", labels: ["perf"] },
  { id: "NB-198", title: "Weekly digest email for project owners", status: "backlog", priority: "3", assignee: "mc", labels: ["feature"] },
  { id: "NB-196", title: "Timezone shown wrong on scheduled reports", status: "done", priority: "2", assignee: "dk", labels: ["bug"] },
];

const S = new Map(STATUS.map((s) => [s.value, s]));
const P = new Map(PRIORITY.map((s) => [s.value, s]));
const U = new Map(PEOPLE.map((s) => [s.value, s]));
const L = new Map(LABELS.map((s) => [s.value, s]));

export default function FilterBarDemo() {
  const [dark, setDark] = useState(false);
  const [filters, setFilters] = useState<Filter[]>([
    { id: "seed", field: "status", operator: "is", values: ["progress", "review"] },
  ]);
  const shown = useMemo(
    () => applyFilters(ISSUES, filters, (it, k) => (it as unknown as Record<string, string | string[]>)[k]),
    [filters],
  );

  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div className="relative w-full max-w-[860px] rounded-[20px] bg-[#f6f5f2] p-2 shadow-[0_0_0_1px_rgba(28,25,23,0.07)] dark:bg-[#0f0f0e] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.07)]">
        <div className="flex items-center justify-between px-3 pb-2 pt-1.5">
          <p className="text-[13px] font-semibold text-stone-800 dark:text-stone-200">
            Issues <span className="ml-1 font-normal text-stone-400">Northbeam</span>
          </p>
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            aria-label={dark ? "Light mode" : "Dark mode"}
            className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg text-stone-500 transition-colors hover:bg-black/5 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100"
          >
            {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>

        <div className="overflow-visible rounded-[14px] bg-white shadow-[0_0_0_1px_rgba(28,25,23,0.07),0_1px_2px_rgba(28,25,23,0.04)] dark:bg-stone-900/70 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.07)]">
          <div className="border-b border-stone-900/[0.06] px-3 py-2.5 dark:border-white/[0.06]">
            <FilterBar
              fields={FIELDS}
              value={filters}
              onChange={setFilters}
              trailing={
                <span className="whitespace-nowrap text-[12px] tabular-nums text-stone-400">
                  {shown.length} of {ISSUES.length}
                </span>
              }
            />
          </div>

          <ul className="relative min-h-[330px]">
            <AnimatePresence initial={false} mode="popLayout">
              {shown.map((it) => (
                <motion.li
                  key={it.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.12 } }}
                  transition={{ type: "spring", bounce: 0, visualDuration: 0.25 }}
                  className="flex h-11 items-center gap-3 border-b border-stone-900/[0.045] px-4 text-[13px] last:border-0 dark:border-white/[0.045]"
                >
                  <span className="grid w-4 place-items-center [&_svg]:h-3.5 [&_svg]:w-3.5">{P.get(it.priority)?.icon}</span>
                  <span className="w-[54px] shrink-0 font-mono text-[11.5px] text-stone-400">{it.id}</span>
                  <span className="grid w-4 place-items-center [&_svg]:h-3.5 [&_svg]:w-3.5">{S.get(it.status)?.icon}</span>
                  <span className="min-w-0 flex-1 truncate text-stone-800 dark:text-stone-200">{it.title}</span>
                  <span className="hidden gap-1 sm:flex">
                    {it.labels.map((l) => (
                      <span key={l} className="flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] text-stone-500 ring-1 ring-stone-900/[0.08] dark:text-stone-400 dark:ring-white/10">
                        {L.get(l)?.icon}
                        {L.get(l)?.label}
                      </span>
                    ))}
                  </span>
                  {U.get(it.assignee)?.icon}
                </motion.li>
              ))}
            </AnimatePresence>
            {shown.length === 0 && (
              <li className="absolute inset-0 grid place-items-center text-center">
                <span>
                  <span className="block text-[13.5px] font-medium text-stone-700 dark:text-stone-300">No issues match these filters</span>
                  <button
                    type="button"
                    onClick={() => setFilters([])}
                    className="mt-1 cursor-pointer text-[12.5px] text-[#2f5fd0] hover:underline"
                  >
                    Clear filters
                  </button>
                </span>
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
}
