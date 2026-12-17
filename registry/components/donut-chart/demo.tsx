"use client";

import React, { useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { DonutChart, type DonutDatum } from "./donut-chart";

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

const PERIODS = [
  {
    id: "month",
    label: "This month",
    data: [
      { label: "Direct", value: 48200 },
      { label: "Search", value: 31900 },
      { label: "Referral", value: 18400 },
      { label: "Email", value: 12600 },
      { label: "Social", value: 9300 },
    ] satisfies DonutDatum[],
  },
  {
    id: "last",
    label: "Last month",
    data: [
      { label: "Direct", value: 39800 },
      { label: "Search", value: 35200 },
      { label: "Referral", value: 14100 },
      { label: "Email", value: 15800 },
      { label: "Social", value: 6200 },
    ] satisfies DonutDatum[],
  },
  {
    id: "quarter",
    label: "Quarter",
    data: [
      { label: "Direct", value: 131000 },
      { label: "Search", value: 98400 },
      { label: "Referral", value: 52900 },
      { label: "Email", value: 40100 },
      { label: "Social", value: 27700 },
    ] satisfies DonutDatum[],
  },
] as const;

const STORAGE: DonutDatum[] = [
  { label: "Documents", value: 18.4, color: "#6366f1" },
  { label: "Photos", value: 41.2, color: "#f59e0b" },
  { label: "Backups", value: 12.9, color: "#10b981" },
  { label: "Free", value: 27.5, color: "rgba(255,255,255,0.16)" },
];

export default function DonutChartDemo() {
  const [id, setId] = useState<(typeof PERIODS)[number]["id"]>("month");
  const period = PERIODS.find((p) => p.id === id)!;

  return (
    <MotionConfig reducedMotion="user">
      <div className="dark flex w-full items-center justify-center px-4 py-10">
        <div className="flex w-full max-w-[820px] flex-col gap-6 rounded-[26px] bg-[#0d0d10] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[12px] font-medium text-zinc-500">Donut chart</p>
              <p className="mt-0.5 font-display text-[22px] font-semibold leading-tight tracking-[-0.03em] text-zinc-50">
                Where the revenue came from
              </p>
            </div>
            <div role="radiogroup" aria-label="Period" className="flex gap-0.5 rounded-2xl bg-white/[0.04] p-1 ring-1 ring-white/[0.06]">
              {PERIODS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={p.id === id}
                  onClick={() => setId(p.id)}
                  className={cn(
                    "relative rounded-xl px-3.5 py-1.5 text-[12.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/80",
                    p.id === id ? "text-zinc-50" : "text-zinc-400 hover:text-zinc-200",
                  )}
                >
                  {p.id === id ? (
                    <motion.span
                      layoutId="donut-period"
                      className="absolute inset-0 rounded-xl bg-white/[0.1]"
                      transition={{ type: "spring", stiffness: 500, damping: 38 }}
                    />
                  ) : null}
                  <span className="relative">{p.label}</span>
                </button>
              ))}
            </div>
          </div>

          <DonutChart
            data={period.data}
            format={money}
            centerLabel="Revenue"
            label={`Revenue by channel, ${period.label.toLowerCase()}`}
            className="justify-center"
          />
          <p className="text-[12px] leading-relaxed text-zinc-500">
            Hover or use the arrow keys to look at one slice. Click a channel in the list to take it out, and the others share the ring.
          </p>

          <div className="flex flex-wrap items-center gap-6 border-t border-white/[0.06] pt-5">
            <DonutChart
              data={STORAGE}
              size={150}
              thickness={16}
              gap={3}
              legend="none"
              toggleable={false}
              format={(n) => `${n.toFixed(1)} GB`}
              label="Storage used"
              center={({ active, total }) => (
                <>
                  <span className="font-display text-[22px] font-semibold leading-none tracking-[-0.03em] text-zinc-50">
                    {Math.round(total - 27.5)}
                  </span>
                  <span className="mt-1 text-[11px] text-zinc-500">{active ? active.label : "GB used of 100"}</span>
                </>
              )}
            />
            <div className="min-w-[200px] flex-1">
              <p className="text-[13px] font-medium text-zinc-200">A thinner ring, your own centre</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-zinc-500">
                Give a slice any colour you like, and draw the middle yourself with the <span className="font-mono text-zinc-300">center</span> prop.
                It receives the highlighted slice, its share and the total.
              </p>
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
