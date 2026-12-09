"use client";

import React, { useState } from "react";
import { DollarSign, Moon, Percent, Sun, UserMinus, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { StatCards, type Stat } from "./stat-cards";

// Smooth, deterministic series: a base trend with gentle waves.
const series = (n: number, start: number, end: number, wobble: number, seed: number) =>
  Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    return start + (end - start) * t + Math.sin(i * 0.9 + seed) * wobble + Math.sin(i * 0.31 + seed * 2) * wobble * 0.6;
  });

const make = (v: [number, number, number], prev: [number, number, number], s: number, w: number, seed: number) => ({
  "7d": { value: v[0], previous: prev[0], trend: series(7, prev[0], v[0], w * 0.6, seed) },
  "30d": { value: v[1], previous: prev[1], trend: series(30, prev[1], v[1], w, seed + 1) },
  "90d": { value: v[2], previous: prev[2], trend: series(90, prev[2] * s, v[2], w * 1.4, seed + 2) },
});

const STATS: Stat[] = [
  { id: "mrr", label: "Revenue", icon: <DollarSign />, color: "#0f766e", format: (v) => `$${(v / 1000).toFixed(1)}k`, data: make([48200, 186400, 512900], [44100, 161300, 431000], 0.62, 4000, 1) },
  { id: "users", label: "Active users", icon: <Users />, color: "#2f5fd0", format: (v) => Math.round(v).toLocaleString("en-US"), data: make([12480, 14210, 15930], [11950, 12880, 13040], 0.7, 600, 2) },
  { id: "conv", label: "Conversion", icon: <Percent />, color: "#b7791f", format: (v) => `${v.toFixed(2)}%`, data: make([3.42, 3.18, 3.05], [3.61, 3.02, 2.74], 0.86, 0.12, 3) },
  { id: "churn", label: "Churn", icon: <UserMinus />, color: "#b4412c", invert: true, format: (v) => `${v.toFixed(2)}%`, data: make([1.84, 2.06, 2.31], [1.71, 2.4, 2.9], 1.25, 0.08, 4) },
];

export default function StatCardsDemo() {
  const [dark, setDark] = useState(false);
  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div className={cn("w-full max-w-[1000px] rounded-[26px] p-6 transition-colors", dark ? "bg-stone-900" : "bg-[#f4f3ef]")}>
        <StatCards
          stats={STATS}
          periods={[
            { id: "7d", label: "7d" },
            { id: "30d", label: "30d" },
            { id: "90d", label: "90d" },
          ]}
          defaultPeriod="30d"
          title={
            <div className="flex items-center gap-3">
              <div>
                <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-stone-900 dark:text-stone-50">Overview</h3>
                <p className="text-[12.5px] text-stone-500">Northbeam · all plans</p>
              </div>
              <button type="button" onClick={() => setDark((d) => !d)} aria-label={dark ? "Light mode" : "Dark mode"} className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-stone-500 transition-colors hover:bg-black/5 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100">
                {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          }
        />
      </div>
    </div>
  );
}
