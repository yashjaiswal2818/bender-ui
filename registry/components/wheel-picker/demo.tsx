"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bell, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { WheelPicker } from "./wheel-picker";

const DAYS = ["Today", "Tomorrow", "Sat 13 Dec", "Sun 14 Dec", "Mon 15 Dec", "Tue 16 Dec", "Wed 17 Dec"].map((d) => ({ value: d, label: d }));
const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1)).map((h) => ({ value: h, label: h }));
const MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0")).map((m) => ({ value: m, label: m }));
const HALF = [
  { value: "AM", label: "AM" },
  { value: "PM", label: "PM" },
];

export default function WheelPickerDemo() {
  const [dark, setDark] = useState(false);
  const [day, setDay] = useState("Tomorrow");
  const [hour, setHour] = useState("9");
  const [minute, setMinute] = useState("30");
  const [half, setHalf] = useState("AM");
  const summary = `${day}, ${hour}:${minute} ${half}`;

  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div
        style={{ "--wheel-fade": dark ? "#1c1917" : "#ffffff" } as React.CSSProperties}
        className="relative w-full max-w-[400px] rounded-[24px] bg-white p-5 shadow-[0_0_0_1px_rgba(28,25,23,0.07),0_24px_60px_-28px_rgba(28,25,23,0.4)] dark:bg-stone-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#b7791f]/12 text-[#94600f] dark:bg-amber-400/10 dark:text-amber-300">
              <Bell className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-stone-900 dark:text-stone-50">Remind me</h3>
              <p className="text-[12px] text-stone-500 dark:text-stone-400">Follow up on the Q3 board deck</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            aria-label={dark ? "Light mode" : "Dark mode"}
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-stone-500 transition-colors hover:bg-black/5 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <div className="mt-4 flex justify-center">
          <WheelPicker
            columns={[
              { label: "Day", items: DAYS, value: day, onChange: setDay, width: 132, align: "right" },
              { label: "Hour", items: HOURS, value: hour, onChange: setHour, width: 48 },
              { label: "Minute", items: MINUTES, value: minute, onChange: setMinute, width: 48 },
              { label: "AM or PM", items: HALF, value: half, onChange: setHalf, width: 56 },
            ]}
          />
        </div>

        <button
          type="button"
          className="mt-5 flex h-11 w-full cursor-pointer items-center justify-center rounded-xl bg-stone-900 text-[13.5px] font-semibold text-white transition-transform active:scale-[0.99] dark:bg-stone-50 dark:text-stone-900"
        >
          <span className="mr-1">Remind me</span>
          <span className="relative inline-flex overflow-hidden">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span key={summary} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.2 }}>
                {summary}
              </motion.span>
            </AnimatePresence>
          </span>
        </button>
      </div>
    </div>
  );
}
