"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { RangeHistogram } from "./range-histogram";

// A believable spread of nightly prices: most stays cluster low, with a long tail.
function prices() {
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const out: number[] = [];
  for (let i = 0; i < 640; i++) {
    const u = rnd() + rnd() + rnd();
    out.push(Math.round(40 + Math.pow(u / 3, 1.8) * 760 + (rnd() < 0.08 ? rnd() * 300 : 0)));
  }
  return out;
}

const MIN = 40;
const MAX = 1000;
const usd = (n: number) => `$${n.toLocaleString()}${n >= MAX ? "+" : ""}`;

export default function RangeHistogramDemo() {
  const [dark, setDark] = useState(false);
  const data = useMemo(prices, []);
  const [range, setRange] = useState<[number, number]>([90, 420]);
  const count = data.filter((p) => p >= range[0] && (range[1] >= MAX || p <= range[1])).length;

  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div className="relative w-full max-w-[460px] rounded-[22px] bg-white p-6 shadow-[0_0_0_1px_rgba(28,25,23,0.07),0_20px_50px_-24px_rgba(28,25,23,0.35)] dark:bg-stone-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-stone-900 dark:text-stone-50">Price range</h3>
            <p className="mt-0.5 text-[12.5px] text-stone-500 dark:text-stone-400">Nightly prices before fees and taxes</p>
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

        <RangeHistogram className="mt-6" data={data} min={MIN} max={MAX} step={5} value={range} onChange={setRange} format={usd} />

        <div className="mt-6 flex items-center justify-between border-t border-stone-900/[0.07] pt-4 dark:border-white/[0.08]">
          <button
            type="button"
            onClick={() => setRange([MIN, MAX])}
            className="cursor-pointer text-[13px] font-medium text-stone-600 underline decoration-stone-300 underline-offset-4 transition-colors hover:text-stone-900 dark:text-stone-300 dark:decoration-stone-600 dark:hover:text-white"
          >
            Clear
          </button>
          <button
            type="button"
            className="inline-flex h-10 min-w-[150px] cursor-pointer items-center justify-center rounded-xl bg-stone-900 px-4 text-[13.5px] font-semibold text-white transition-transform active:scale-[0.98] dark:bg-stone-50 dark:text-stone-900"
          >
            Show&nbsp;
            <span className="relative inline-flex overflow-hidden tabular-nums">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={count}
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -10, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                >
                  {count}
                </motion.span>
              </AnimatePresence>
            </span>
            &nbsp;stays
          </button>
        </div>
      </div>
    </div>
  );
}
