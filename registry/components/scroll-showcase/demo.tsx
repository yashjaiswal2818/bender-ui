"use client";

import React, { useRef, useState } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import {
  ArrowDown,
  BarChart3,
  Bell,
  Calendar,
  CircleCheck,
  Folder,
  Home,
  Inbox,
  MessageSquare,
  Moon,
  MousePointer2,
  Search,
  Sun,
  TrendingUp,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { ScrollShowcase } from "./scroll-showcase";

const BARS = [38, 52, 44, 61, 57, 70, 64, 78, 72, 86, 81, 94];
const TASKS = [
  { t: "Finalize Q3 pricing page", who: "MC", tag: "Design", done: true },
  { t: "Migrate billing to usage tiers", who: "DK", tag: "Eng", done: false },
  { t: "Write launch announcement", who: "RS", tag: "Marketing", done: false },
];

function AppScreen() {
  return (
    <div className="absolute inset-0 flex bg-[#fbfaf8] text-stone-800 dark:bg-stone-950 dark:text-stone-200">
      <aside className="flex w-[19%] flex-col gap-0.5 border-r border-stone-900/[0.06] bg-stone-50/80 p-[1.4%] dark:border-white/[0.06] dark:bg-stone-900/60">
        <div className="mb-[8%] flex items-center gap-1.5 px-1.5 pt-1">
          <span className="grid h-4 w-4 place-items-center rounded-[5px] bg-[#0e7490] text-[8px] font-bold text-white">N</span>
          <span className="text-[10px] font-semibold">Northbeam</span>
        </div>
        {[
          [Home, "Home", false],
          [Inbox, "Inbox", false],
          [BarChart3, "Insights", true],
          [Folder, "Projects", false],
          [Calendar, "Cycles", false],
        ].map(([Icon, label, active]) => {
          const I = Icon as typeof Home;
          return (
            <span
              key={label as string}
              className={cn(
                "flex items-center gap-1.5 rounded-md px-1.5 py-[5px] text-[9.5px]",
                active ? "bg-white font-medium text-stone-900 shadow-[0_0_0_1px_rgba(28,25,23,0.06)] dark:bg-white/[0.07] dark:text-stone-100" : "text-stone-500",
              )}
            >
              <I className="h-3 w-3" />
              {label as string}
            </span>
          );
        })}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-between border-b border-stone-900/[0.06] px-[3%] py-[1.6%] dark:border-white/[0.06]">
          <span className="flex w-[38%] items-center gap-1.5 rounded-md bg-stone-900/[0.04] px-2 py-1 text-[9px] text-stone-400 dark:bg-white/[0.05]">
            <Search className="h-2.5 w-2.5" /> Search
            <kbd className="ml-auto font-sans text-[8px]">⌘K</kbd>
          </span>
          <span className="flex items-center gap-2">
            <Bell className="h-3 w-3 text-stone-400" />
            <span className="flex -space-x-1">
              {["#e8b298", "#a7c4b5", "#c7b8e0"].map((c) => (
                <span key={c} className="h-4 w-4 rounded-full ring-2 ring-[#fbfaf8] dark:ring-stone-950" style={{ background: c }} />
              ))}
            </span>
          </span>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-[2.4%] p-[3%]">
          <div className="flex items-end justify-between">
            <div>
              <p className="text-[8.5px] font-medium uppercase tracking-[0.12em] text-stone-400">Insights</p>
              <p className="text-[14px] font-semibold tracking-tight">Revenue overview</p>
            </div>
            <span className="rounded-md bg-white px-2 py-1 text-[8.5px] text-stone-500 shadow-[0_0_0_1px_rgba(28,25,23,0.08)] dark:bg-white/[0.06] dark:shadow-none">Last 12 weeks</span>
          </div>

          <div className="grid grid-cols-3 gap-[2%]">
            {[
              ["MRR", "$84.2k", "+12.4%"],
              ["Active teams", "1,284", "+6.1%"],
              ["Net retention", "118%", "+2.0%"],
            ].map(([k, v, d]) => (
              <div key={k} className="rounded-lg bg-white p-[6%] shadow-[0_0_0_1px_rgba(28,25,23,0.06)] dark:bg-white/[0.04] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
                <p className="text-[8.5px] text-stone-400">{k}</p>
                <p className="mt-0.5 text-[13px] font-semibold tabular-nums tracking-tight">{v}</p>
                <p className="mt-0.5 flex items-center gap-0.5 text-[8px] font-medium text-[#2f6f4f] dark:text-emerald-400">
                  <TrendingUp className="h-2.5 w-2.5" /> {d}
                </p>
              </div>
            ))}
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-[1.6fr_1fr] gap-[2%]">
            <div className="flex flex-col rounded-lg bg-white p-[3.5%] shadow-[0_0_0_1px_rgba(28,25,23,0.06)] dark:bg-white/[0.04] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
              <p className="text-[9px] font-medium text-stone-500">Weekly revenue</p>
              <div className="mt-2 flex flex-1 items-end gap-[3%]">
                {BARS.map((h, i) => (
                  <span
                    key={i}
                    className={cn("flex-1 rounded-t-[3px]", i === BARS.length - 1 ? "bg-[#0e7490]" : "bg-[#0e7490]/25 dark:bg-[#22a3c0]/30")}
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1 rounded-lg bg-white p-[5%] shadow-[0_0_0_1px_rgba(28,25,23,0.06)] dark:bg-white/[0.04] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
              <p className="mb-0.5 text-[9px] font-medium text-stone-500">This cycle</p>
              {TASKS.map((t) => (
                <div key={t.t} className="flex items-center gap-1.5 border-t border-stone-900/[0.05] py-[5px] first:border-0 dark:border-white/[0.05]">
                  <CircleCheck className={cn("h-3 w-3 shrink-0", t.done ? "text-[#2f6f4f] dark:text-emerald-400" : "text-stone-300 dark:text-stone-600")} />
                  <span className={cn("min-w-0 flex-1 truncate text-[8.5px]", t.done && "text-stone-400 line-through")}>{t.t}</span>
                  <span className="grid h-3.5 w-3.5 shrink-0 place-items-center rounded-full bg-stone-200 text-[6px] font-semibold text-stone-600 dark:bg-stone-700 dark:text-stone-200">{t.who}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ScrollShowcaseDemo() {
  const [dark, setDark] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ container: scroller });
  const hint = useTransform(scrollYProgress, [0, 0.04], [1, 0]);

  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div className="relative w-full max-w-[920px] overflow-hidden rounded-[22px] bg-[#f4f3ef] shadow-[0_0_0_1px_rgba(28,25,23,0.07)] dark:bg-[#0c0c0b] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.07)]">
        <motion.div className="absolute inset-x-0 top-0 z-30 h-[2px] origin-left bg-[#0e7490]" style={{ scaleX: scrollYProgress }} />
        <button
          type="button"
          onClick={() => setDark((d) => !d)}
          aria-label={dark ? "Light mode" : "Dark mode"}
          className="absolute right-4 top-4 z-30 grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-stone-500 transition-colors hover:bg-black/5 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100"
        >
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div ref={scroller} data-scroller className="relative h-[560px] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <ScrollShowcase
            container={scroller}
            viewportHeight="560px"
            length="1700px"
            frameWidth="min(700px, 84%)"
            eyebrow="Northbeam Insights"
            title={
              <>
                Every number your team needs, <em>in one calm view.</em>
              </>
            }
            description="Revenue, retention and the work behind them, updated the moment something changes."
            url="app.northbeam.io/insights"
            callouts={[
              { label: "Live cursors", detail: "See who is looking at what", icon: <MousePointer2 />, x: 90, y: 12, side: "left" },
              { label: "Live revenue", detail: "Synced from Stripe", icon: <TrendingUp />, x: 65, y: 53, side: "left" },
              { label: "Comment anywhere", detail: "Pinned to the exact chart", icon: <MessageSquare />, x: 71, y: 80, side: "right" },
            ]}
          >
            <AppScreen />
          </ScrollShowcase>
          <div className="flex h-[200px] flex-col items-center justify-center gap-2 text-center">
            <p className="text-[13px] font-medium text-stone-700 dark:text-stone-300">That&apos;s the whole reveal.</p>
            <button
              type="button"
              onClick={() => scroller.current?.scrollTo({ top: 0, behavior: "smooth" })}
              className="cursor-pointer rounded-full bg-white px-3.5 py-1.5 text-[12px] font-medium text-stone-700 shadow-[0_0_0_1px_rgba(28,25,23,0.1)] transition-colors hover:bg-stone-50 dark:bg-white/[0.06] dark:text-stone-200 dark:shadow-none"
            >
              Back to top
            </button>
          </div>
        </div>

        <motion.div
          style={{ opacity: hint }}
          className="pointer-events-none absolute bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-white/80 px-3 py-1.5 text-[11.5px] text-stone-500 shadow-[0_0_0_1px_rgba(28,25,23,0.08)] backdrop-blur dark:bg-stone-900/80 dark:text-stone-400"
        >
          <ArrowDown className="h-3 w-3" /> Scroll inside the window
        </motion.div>
      </div>
    </div>
  );
}
