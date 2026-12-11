"use client";

import React, { useState } from "react";
import { Calendar, MessageSquare, Moon, Plus, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { KanbanBoard, type KanbanColumn } from "./kanban-board";

type Task = {
  id: string;
  column: string;
  title: string;
  tag: "Design" | "Eng" | "Research" | "Marketing";
  who: [string, string];
  due?: string;
  comments?: number;
  steps?: [number, number];
};

const TAG: Record<Task["tag"], string> = {
  Design: "bg-[#2f6f4f]/10 text-[#2f6f4f] dark:bg-emerald-400/10 dark:text-emerald-300",
  Eng: "bg-[#2f5fd0]/10 text-[#2f5fd0] dark:bg-blue-400/10 dark:text-blue-300",
  Research: "bg-[#b7791f]/12 text-[#94600f] dark:bg-amber-400/10 dark:text-amber-300",
  Marketing: "bg-[#b4412c]/10 text-[#b4412c] dark:bg-red-400/10 dark:text-red-300",
};

const COLUMNS: KanbanColumn[] = [
  { id: "backlog", title: "Backlog", color: "#a8a29e" },
  { id: "progress", title: "In progress", color: "#b7791f", limit: 3 },
  { id: "review", title: "Review", color: "#2f5fd0" },
  { id: "shipped", title: "Shipped", color: "#2f6f4f" },
];

const START: Task[] = [
  { id: "t1", column: "backlog", title: "Interview five teams about onboarding", tag: "Research", who: ["RS", "#b4412c"], comments: 3 },
  { id: "t2", column: "backlog", title: "Dark mode for the billing pages", tag: "Design", who: ["MC", "#b7791f"], due: "Jan 8" },
  { id: "t3", column: "progress", title: "Usage-based pricing calculator", tag: "Eng", who: ["DK", "#2f6f4f"], due: "Dec 18", steps: [3, 5] },
  { id: "t4", column: "progress", title: "Rewrite the pricing page copy", tag: "Marketing", who: ["TA", "#2f5fd0"], comments: 6 },
  { id: "t5", column: "review", title: "Invoice PDF export", tag: "Eng", who: ["DK", "#2f6f4f"], steps: [4, 4], comments: 2 },
  { id: "t6", column: "review", title: "New empty states for projects", tag: "Design", who: ["MC", "#b7791f"], due: "Dec 15" },
  { id: "t7", column: "shipped", title: "Faster search across workspaces", tag: "Eng", who: ["TA", "#2f5fd0"], comments: 9 },
];

function TaskCard({ t }: { t: Task }) {
  return (
    <div>
      <span className={cn("inline-block rounded-md px-1.5 py-0.5 text-[10.5px] font-semibold", TAG[t.tag])}>{t.tag}</span>
      <p className="mt-2 text-[13px] font-medium leading-snug text-stone-800 dark:text-stone-100">{t.title}</p>
      {t.steps && (
        <div className="mt-2.5 flex items-center gap-2">
          <span className="h-1 flex-1 overflow-hidden rounded-full bg-stone-900/[0.07] dark:bg-white/10">
            <span className="block h-full rounded-full bg-[#2f6f4f] dark:bg-emerald-400" style={{ width: `${(t.steps[0] / t.steps[1]) * 100}%` }} />
          </span>
          <span className="text-[11px] tabular-nums text-stone-400">
            {t.steps[0]}/{t.steps[1]}
          </span>
        </div>
      )}
      <div className="mt-3 flex items-center gap-3 text-[11.5px] text-stone-400">
        <span className="grid h-5 w-5 place-items-center rounded-full text-[8.5px] font-bold text-white" style={{ background: t.who[1] }}>
          {t.who[0]}
        </span>
        {t.due && (
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3" /> {t.due}
          </span>
        )}
        {t.comments !== undefined && (
          <span className="ml-auto flex items-center gap-1">
            <MessageSquare className="h-3 w-3" /> {t.comments}
          </span>
        )}
      </div>
    </div>
  );
}

export default function KanbanBoardDemo() {
  const [dark, setDark] = useState(false);
  const [items, setItems] = useState(START);
  const [n, setN] = useState(8);

  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div className="relative w-full max-w-[980px] rounded-[20px] bg-[#f6f5f2] p-3 shadow-[0_0_0_1px_rgba(28,25,23,0.07)] dark:bg-[#0f0f0e] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.07)]">
        <div className="flex items-center justify-between px-1.5 pb-3">
          <p className="text-[13px] font-semibold text-stone-800 dark:text-stone-200">
            Q1 roadmap <span className="ml-1 font-normal text-stone-400">Drag cards, or focus one and press Space</span>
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
        <KanbanBoard
          columns={COLUMNS}
          items={items}
          onChange={setItems}
          getLabel={(t) => t.title}
          renderCard={(t) => <TaskCard t={t} />}
          renderColumnFooter={(col) => (
            <button
              type="button"
              onClick={() => {
                setItems((prev) => [...prev, { id: `t${n}`, column: col.id, title: "Untitled task", tag: "Eng", who: ["YJ", "#57534e"] }]);
                setN((x) => x + 1);
              }}
              className="flex h-8 w-full cursor-pointer items-center gap-1.5 rounded-lg px-2 text-[12.5px] text-stone-400 transition-colors hover:bg-stone-900/[0.04] hover:text-stone-700 dark:hover:bg-white/[0.05] dark:hover:text-stone-200"
            >
              <Plus className="h-3.5 w-3.5" /> Add card
            </button>
          )}
        />
      </div>
    </div>
  );
}
