"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, MessageSquare, Paperclip } from "lucide-react";
import { cn } from "@/lib/utils";
import { TiltReorder } from "./tilt-reorder";

type Task = {
  id: string;
  title: string;
  tag: { label: string; tone: string };
  priority: "urgent" | "high" | "normal";
  who: string;
  due: string;
  comments?: number;
  files?: number;
  done?: boolean;
};

const TASKS: Task[] = [
  { id: "t1", title: "Ship onboarding v3 to 10% of signups", tag: { label: "Growth", tone: "text-emerald-300 bg-emerald-400/10" }, priority: "urgent", who: "MC", due: "Today", comments: 4 },
  { id: "t2", title: "Fix flaky payout webhook retries", tag: { label: "Billing", tone: "text-sky-300 bg-sky-400/10" }, priority: "high", who: "DK", due: "Today", files: 2 },
  { id: "t3", title: "Review Rin's type specimen, round two", tag: { label: "Design", tone: "text-violet-300 bg-violet-400/10" }, priority: "normal", who: "RS", due: "Tue", comments: 7 },
  { id: "t4", title: "Draft Q1 hiring plan for platform team", tag: { label: "Ops", tone: "text-amber-300 bg-amber-400/10" }, priority: "normal", who: "TP", due: "Wed", done: true },
  { id: "t5", title: "Record Loom walkthrough of the new editor", tag: { label: "Docs", tone: "text-rose-300 bg-rose-400/10" }, priority: "high", who: "LB", due: "Thu", files: 1 },
];

const AVATAR: Record<string, string> = {
  MC: "bg-emerald-400/15 text-emerald-200",
  DK: "bg-sky-400/15 text-sky-200",
  RS: "bg-violet-400/15 text-violet-200",
  TP: "bg-amber-400/15 text-amber-200",
  LB: "bg-rose-400/15 text-rose-200",
};

const PRIORITY: Record<Task["priority"], string> = {
  urgent: "bg-rose-400",
  high: "bg-amber-400",
  normal: "bg-zinc-600",
};

export default function TiltReorderDemo() {
  const [tasks, setTasks] = useState(TASKS);
  const done = tasks.filter((t) => t.done).length;

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-8">
      <div className="w-full max-w-[420px] rounded-[22px] bg-[#0c0c0e] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)]">
        <header className="mb-4 px-1">
          <div className="flex items-end justify-between">
            <div>
              <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-zinc-500">This week · ranked</p>
              <h3 className="mt-1 font-display text-[20px] font-semibold tracking-[-0.03em] text-zinc-50">Priorities</h3>
            </div>
            <span className="font-mono text-[11px] tabular-nums text-zinc-500">
              <span className="text-zinc-200">{done}</span>/{tasks.length} done
            </span>
          </div>
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[0.06]">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-300"
              animate={{ width: `${(done / tasks.length) * 100}%` }}
              transition={{ type: "spring", stiffness: 200, damping: 26 }}
            />
          </div>
        </header>

        <TiltReorder
          items={tasks}
          onReorder={setTasks}
          getKey={(t) => t.id}
          getLabel={(t) => t.title}
          cardClassName="dark:bg-[#141417] dark:data-[dragging]:bg-[#1c1c20]"
          renderItem={(t) => (
            <div className="flex gap-3 py-3 pr-3.5">
              <button
                type="button"
                role="checkbox"
                aria-checked={Boolean(t.done)}
                aria-label={`Mark "${t.title}" as done`}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={() => setTasks((list) => list.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)))}
                className={cn(
                  "mt-0.5 grid h-[18px] w-[18px] shrink-0 cursor-pointer place-items-center rounded-[6px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400",
                  t.done ? "bg-emerald-400 text-emerald-950" : "ring-1 ring-inset ring-zinc-600 hover:ring-zinc-400"
                )}
              >
                <AnimatePresence>
                  {t.done && (
                    <motion.span initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }} transition={{ type: "spring", bounce: 0.5, visualDuration: 0.3 }}>
                      <Check className="h-3 w-3" strokeWidth={3.5} />
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>

              <div className="min-w-0 flex-1">
                <p className={cn("text-[13.5px] font-medium leading-snug tracking-[-0.01em] transition-colors duration-300", t.done ? "text-zinc-500" : "text-zinc-100")}>
                  {/* Strike drawn as a background line so it follows each wrapped line of text */}
                  <span
                    className="bg-no-repeat [box-decoration-break:clone] [-webkit-box-decoration-break:clone] transition-[background-size] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    style={{
                      backgroundImage: "linear-gradient(currentColor, currentColor)",
                      backgroundPosition: "0 58%",
                      backgroundSize: `${t.done ? 100 : 0}% 1px`,
                    }}
                  >
                    {t.title}
                  </span>
                </p>
                <div className="mt-2 flex items-center gap-2 text-[11px] text-zinc-500">
                  <span className={cn("h-1.5 w-1.5 rounded-full", PRIORITY[t.priority])} title={`${t.priority} priority`} />
                  <span className={cn("rounded-full px-1.5 font-medium leading-[18px]", t.tag.tone)}>{t.tag.label}</span>
                  <span className="tabular-nums">{t.due}</span>
                  {t.comments ? (
                    <span className="inline-flex items-center gap-0.5 tabular-nums">
                      <MessageSquare className="h-3 w-3" />
                      {t.comments}
                    </span>
                  ) : null}
                  {t.files ? (
                    <span className="inline-flex items-center gap-0.5 tabular-nums">
                      <Paperclip className="h-3 w-3" />
                      {t.files}
                    </span>
                  ) : null}
                  <span className={cn("ml-auto grid h-5 w-5 place-items-center rounded-full text-[8px] font-bold", AVATAR[t.who] ?? "bg-white/[0.07] text-zinc-300")}>{t.who}</span>
                </div>
              </div>
            </div>
          )}
        />
      </div>
    </div>
  );
}
