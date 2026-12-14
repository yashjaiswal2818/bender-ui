"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { BarChart, type BarDatum } from "./bar-chart";

const RANGES = {
  days: {
    label: "12 days",
    unit: "days",
    data: [
      ["Dec 3", 3100, 2700], ["Dec 4", 3400, 3000], ["Dec 5", 2800, 3100], ["Dec 6", 3900, 3200], ["Dec 7", 4200, 3600], ["Dec 8", 2600, 2400],
      ["Dec 9", 2200, 2000], ["Dec 10", 3600, 3100], ["Dec 11", 4100, 3500], ["Dec 12", 4400, 3900], ["Dec 13", 3800, 3400], ["Dec 14", 4700, 3800],
    ],
  },
  weeks: {
    label: "12 weeks",
    unit: "weeks",
    data: [
      ["W1", 18200, 16000], ["W2", 19600, 17100], ["W3", 17900, 17500], ["W4", 21400, 18200], ["W5", 22800, 19000], ["W6", 21100, 20400],
      ["W7", 24500, 20800], ["W8", 26300, 22100], ["W9", 25100, 23700], ["W10", 28400, 24000], ["W11", 30200, 25900], ["W12", 33600, 27100],
    ],
  },
  months: {
    label: "12 months",
    unit: "months",
    data: [
      ["Jan", 82000, 61000], ["Feb", 88000, 66000], ["Mar", 91000, 70000], ["Apr", 86000, 72000], ["May", 97000, 78000], ["Jun", 104000, 81000],
      ["Jul", 110000, 85000], ["Aug", 108000, 90000], ["Sep", 121000, 94000], ["Oct", 129000, 99000], ["Nov", 142000, 108000], ["Dec", 158000, 117000],
    ],
  },
} as const;

type RangeId = keyof typeof RANGES;

const money = (v: number) => (v >= 1000 ? `$${(v / 1000).toFixed(v >= 100000 ? 0 : 1).replace(/\.0$/, "")}k` : `$${v}`);
const full = (v: number) => `$${v.toLocaleString("en-US")}`;

export default function BarChartDemo() {
  const [range, setRange] = useState<RangeId>("weeks");
  const [active, setActive] = useState<number | null>(null);
  const set = RANGES[range];
  const data: BarDatum[] = set.data.map(([label, value, previous]) => ({ label, value, previous }));
  const total = data.reduce((a, d) => a + d.value, 0);
  const before = data.reduce((a, d) => a + (d.previous ?? 0), 0);
  const shown = active !== null ? data[active] : null;
  const value = shown ? shown.value : total;
  const delta = shown && shown.previous ? shown.value / shown.previous - 1 : total / before - 1;

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="w-full max-w-[660px] rounded-[24px] bg-[#0d0d10] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)]">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[12px] text-zinc-500">{shown ? `Revenue · ${shown.label}` : `Revenue · last ${set.label}`}</p>
            <div className="mt-1 flex items-baseline gap-2.5">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={value}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.18 }}
                  className="font-display text-[34px] font-semibold leading-none tracking-[-0.035em] text-zinc-50 tabular-nums"
                >
                  {full(value)}
                </motion.span>
              </AnimatePresence>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-400/10 px-2 py-0.5 text-[11.5px] font-semibold tabular-nums text-emerald-300">
                <ArrowUpRight className="h-3 w-3" />
                {(delta * 100).toFixed(1)}%
              </span>
            </div>
          </div>
          <div role="radiogroup" aria-label="Range" className="flex rounded-full bg-white/[0.04] p-1 ring-1 ring-white/[0.06]">
            {(Object.keys(RANGES) as RangeId[]).map((id) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={range === id}
                onClick={() => {
                  setRange(id);
                  setActive(null);
                }}
                className={cn("relative cursor-pointer rounded-full px-3 py-1 text-[12px] font-medium transition-colors", range === id ? "text-zinc-900" : "text-zinc-400 hover:text-zinc-100")}
              >
                {range === id && <motion.span layoutId="bar-range" transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }} className="absolute inset-0 rounded-full bg-white" />}
                <span className="relative">{RANGES[id].label}</span>
              </button>
            ))}
          </div>
        </div>

        <BarChart className="mt-2" data={data} format={money} height={220} showAverage onActiveChange={setActive} label={`Revenue over the last ${set.label}`} />

        <div className="mt-4 flex items-center gap-5 pl-[46px] text-[11.5px] text-zinc-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[3px] bg-gradient-to-b from-indigo-300 to-indigo-600" />
            This period
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-[2px] w-3.5 rounded-full bg-white/50" />
            Previous period
          </span>
        </div>
      </div>
    </div>
  );
}
