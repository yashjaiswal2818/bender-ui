"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { AreaChart, type ChartSeries } from "./area-chart";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SERIES: ChartSeries[] = [
  { id: "starter", name: "Starter", color: "#f5a524", values: [8, 9, 11, 10, 13, 15, 14, 17, 18, 21, 22, 25] },
  { id: "team", name: "Team", color: "#ff5c7a", values: [14, 16, 19, 23, 22, 27, 31, 30, 36, 39, 44, 49] },
  { id: "enterprise", name: "Enterprise", color: "#22c3b0", values: [20, 21, 21, 26, 30, 29, 34, 41, 43, 47, 55, 61] },
];
const k = (v: number) => `$${v}k`;

export default function AreaChartDemo() {
  const [stacked, setStacked] = useState(true);
  const total = SERIES.reduce((a, s) => a + s.values[s.values.length - 1], 0);

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="w-full max-w-[720px] rounded-[24px] bg-[#0d0d10] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[12px] text-zinc-500">Monthly recurring revenue · by plan</p>
            <p className="mt-1 flex items-baseline gap-2 font-display text-[32px] font-semibold tracking-[-0.035em] text-zinc-50">
              {k(total)}
              <span className="rounded-full bg-emerald-400/10 px-2 py-0.5 font-sans text-[11.5px] font-semibold tracking-normal text-emerald-300">+127% YoY</span>
            </p>
          </div>
          <div role="radiogroup" aria-label="Layout" className="flex rounded-full bg-white/[0.04] p-1 ring-1 ring-white/[0.06]">
            {[
              { id: true, label: "Stacked" },
              { id: false, label: "Overlap" },
            ].map((o) => (
              <button
                key={o.label}
                type="button"
                role="radio"
                aria-checked={stacked === o.id}
                onClick={() => setStacked(o.id)}
                className={cn("relative cursor-pointer rounded-full px-3 py-1 text-[12px] font-medium transition-colors", stacked === o.id ? "text-zinc-900" : "text-zinc-400 hover:text-zinc-100")}
              >
                {stacked === o.id && <motion.span layoutId="chart-mode" transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }} className="absolute inset-0 rounded-full bg-white" />}
                <span className="relative">{o.label}</span>
              </button>
            ))}
          </div>
        </div>
        <AreaChart className="mt-6" labels={MONTHS} series={SERIES} stacked={stacked} format={k} height={250} label="Monthly recurring revenue by plan" />
      </div>
    </div>
  );
}
