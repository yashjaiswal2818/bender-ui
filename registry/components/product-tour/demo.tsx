"use client";

import React, { useState } from "react";
import { Bell, FolderKanban, Inbox, LayoutDashboard, Layers, Play, Plus, RotateCcw, Search, Settings } from "lucide-react";
import { cn } from "@/lib/utils";
import { ProductTour, type TourStep } from "./product-tour";

const STEPS: TourStep[] = [
  {
    title: "Welcome aboard",
    body: "Four quick stops and you will know your way around. It takes about thirty seconds.",
  },
  {
    target: '[data-tour="pt-sidebar"]',
    side: "right",
    title: "Everything lives here",
    body: "Jump between your dashboard, projects, inbox and settings. The sidebar stays put while you work.",
  },
  {
    target: '[data-tour="pt-search"]',
    title: "Find anything",
    body: (
      <>
        Press{" "}
        <kbd className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[11.5px] text-zinc-700 dark:bg-white/10 dark:text-zinc-300">⌘ K</kbd> from any screen to search projects, people and settings.
      </>
    ),
  },
  {
    target: '[data-tour="pt-new"]',
    title: "Start something new",
    body: "Create a project from a template or from a blank page. You can rename and move it later.",
  },
  {
    target: '[data-tour="pt-chart"]',
    padding: 10,
    title: "Watch it grow",
    body: "Revenue updates as it happens. Hover a bar to see the exact figure for that week.",
  },
  {
    title: "You are all set",
    body: "You can replay this tour whenever you like from the help menu.",
  },
];

const BARS = [38, 52, 44, 61, 58, 72, 66, 81, 74, 90, 84, 100];

export default function ProductTourDemo() {
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="w-full max-w-[780px]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[12px] font-medium text-zinc-500">First visit</p>
            <p className="font-display text-[20px] font-semibold tracking-[-0.025em] text-zinc-50">A tour that points at the real thing</p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-9 items-center gap-2 rounded-full bg-zinc-50 pl-3.5 pr-4 text-[13px] font-semibold text-zinc-900 outline-none transition-transform hover:bg-white focus-visible:ring-2 focus-visible:ring-indigo-400/80 active:scale-[0.97]"
          >
            {done ? <RotateCcw className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {done ? "Replay the tour" : "Take the tour"}
          </button>
        </div>

        {/* a stand-in product screen for the tour to point at */}
        <div className="flex overflow-hidden rounded-[22px] bg-[#0d0d10] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)]">
          <aside className="flex w-[68px] shrink-0 flex-col items-center gap-5 border-r border-white/[0.06] py-4">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-500 text-white">
              <Layers className="h-[18px] w-[18px]" />
            </span>
            <nav data-tour="pt-sidebar" aria-label="Main" className="flex flex-col gap-1.5 rounded-2xl p-1.5">
              {[LayoutDashboard, FolderKanban, Inbox, Settings].map((Icon, i) => (
                <span key={i} className={cn("grid h-9 w-9 place-items-center rounded-xl", i === 0 ? "bg-white/[0.09] text-zinc-50" : "text-zinc-500")}>
                  <Icon className="h-[18px] w-[18px]" />
                </span>
              ))}
            </nav>
          </aside>

          <div className="min-w-0 flex-1 p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <div data-tour="pt-search" className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-xl bg-white/[0.05] px-3 text-[13px] text-zinc-500 ring-1 ring-white/[0.06]">
                <Search className="h-4 w-4 shrink-0" />
                <span className="truncate">Search projects, people…</span>
                <kbd className="ml-auto hidden rounded-md bg-white/[0.07] px-1.5 py-0.5 font-mono text-[10.5px] text-zinc-400 sm:block">⌘ K</kbd>
              </div>
              <button data-tour="pt-new" type="button" tabIndex={-1} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl bg-indigo-500 px-3.5 text-[13px] font-semibold text-white">
                <Plus className="h-4 w-4" />
                New project
              </button>
              <Bell className="hidden h-[18px] w-[18px] shrink-0 text-zinc-500 sm:block" />
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-zinc-700 text-[11px] font-semibold text-zinc-100">AR</span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-3">
              {[
                ["Revenue", "$48.2k"],
                ["Active users", "2,431"],
                ["Conversion", "3.8%"],
              ].map(([k, v]) => (
                <div key={k} className="rounded-2xl bg-white/[0.03] p-3 ring-1 ring-white/[0.06]">
                  <p className="text-[11.5px] text-zinc-500">{k}</p>
                  <p className="mt-1 font-display text-[22px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-zinc-50">{v}</p>
                </div>
              ))}
            </div>

            <div data-tour="pt-chart" className="mt-3 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/[0.06]">
              <p className="text-[12px] text-zinc-500">Revenue, last 12 weeks</p>
              <div className="mt-3 flex h-[92px] items-end gap-1.5">
                {BARS.map((h, i) => (
                  <span key={i} className={cn("flex-1 rounded-t-md", i === BARS.length - 1 ? "bg-indigo-400" : "bg-indigo-500/35")} style={{ height: `${h}%` }} />
                ))}
              </div>
            </div>
          </div>
        </div>

        <p className="mt-3 text-center text-[12px] text-zinc-500">Press → to continue, ← to go back, Esc to leave.</p>
      </div>

      <ProductTour steps={STEPS} open={open} onOpenChange={setOpen} onFinish={() => setDone(true)} className="dark" />
    </div>
  );
}
