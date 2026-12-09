"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { DateRangePicker, type DateRange } from "./date-range-picker";

// Deterministic "visits" per day so the chart is stable between renders.
const visits = (d: Date) => {
  const x = Math.sin(d.getTime() / 86_400_000 * 12.9898) * 43758.5453;
  const wave = 0.65 + 0.35 * Math.sin(d.getTime() / 86_400_000 / 3.2);
  const weekend = d.getDay() === 0 || d.getDay() === 6 ? 0.62 : 1;
  return Math.round((2400 + (x - Math.floor(x)) * 1400) * wave * weekend);
};

export default function DateRangePickerDemo() {
  const [range, setRange] = useState<DateRange>({ from: new Date(2026, 10, 9), to: new Date(2026, 10, 22) });
  const [dark, setDark] = useState(false);
  const days: Date[] = [];
  if (range.from && range.to) for (let d = new Date(range.from); d <= range.to && days.length < 92; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) days.push(d);
  const vals = days.map(visits);
  const max = Math.max(1, ...vals);
  const total = vals.reduce((a, b) => a + b, 0);

  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div className={cn("min-h-[520px] w-full max-w-[820px] rounded-[26px] p-6 transition-colors", dark ? "bg-stone-900" : "bg-[#f4f3ef]")}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[12.5px] text-stone-500">Site traffic</p>
            <p className="mt-1 font-display text-[30px] font-semibold tabular-nums tracking-[-0.035em] text-stone-900 dark:text-stone-50">
              {total.toLocaleString("en-US")} <span className="text-[14px] font-medium tracking-normal text-stone-500">visits</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <DateRangePicker value={range} onChange={setRange} defaultOpen align="end" />
            <button type="button" onClick={() => setDark((d) => !d)} aria-label={dark ? "Light mode" : "Dark mode"} className="grid h-10 w-10 cursor-pointer place-items-center rounded-xl bg-white text-stone-500 shadow-[0_0_0_1px_rgba(28,25,23,0.1)] transition-colors hover:text-stone-900 dark:bg-stone-950 dark:text-stone-400 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)] dark:hover:text-stone-100">
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <div className="mt-8 flex h-[300px] items-end gap-[3px] rounded-2xl bg-white p-4 shadow-[0_0_0_1px_rgba(28,25,23,0.06)] dark:bg-stone-950 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
          {vals.map((v, i) => (
            <motion.div
              key={`${days[i].getTime()}`}
              className="flex-1 origin-bottom rounded-t-[3px] bg-[#2f5fd0]"
              style={{ height: `${(v / max) * 100}%`, opacity: days[i].getDay() % 6 === 0 ? 0.45 : 0.9 }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ type: "spring", bounce: 0.2, visualDuration: 0.5, delay: Math.min(0.4, i * 0.015) }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
