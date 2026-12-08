"use client";

import React, { useMemo, useState } from "react";
import { StepPager, type StepPagerItem } from "./step-pager";

export default function StepPagerDemo() {
  const [region, setRegion] = useState("us-east");
  const [plan, setPlan] = useState("pro");

  const steps = useMemo<StepPagerItem[]>(
    () => [
      {
        id: "region",
        title: "Choose deployment region",
        description: "Pick the edge cluster closest to your primary users.",
        content: (
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: "us-east", label: "US East", sub: "18 ms" },
              { id: "eu-west", label: "EU West", sub: "24 ms" },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                aria-pressed={region === r.id}
                onClick={() => setRegion(r.id)}
                className={`flex cursor-pointer flex-col rounded-xl border px-3 py-2.5 text-left transition-colors ${
                  region === r.id
                    ? "border-zinc-950 bg-zinc-950/5 dark:border-white dark:bg-white/10"
                    : "border-zinc-200 dark:border-white/10"
                }`}
              >
                <span className="text-[13px] font-medium text-zinc-950 dark:text-white">
                  {r.label}
                </span>
                <span className="font-mono text-[11px] text-zinc-400">
                  {r.sub}
                </span>
              </button>
            ))}
          </div>
        ),
      },
      {
        id: "tier",
        title: "Select billing tier",
        description: "Switch plans or cancel anytime from settings.",
        content: (
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: "starter", label: "Starter", sub: "$0 / mo" },
              { id: "pro", label: "Pro Team", sub: "$29 / mo" },
            ].map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={plan === p.id}
                onClick={() => setPlan(p.id)}
                className={`flex cursor-pointer flex-col rounded-xl border px-3 py-2.5 text-left transition-colors ${
                  plan === p.id
                    ? "border-zinc-950 bg-zinc-950/5 dark:border-white dark:bg-white/10"
                    : "border-zinc-200 dark:border-white/10"
                }`}
              >
                <span className="text-[13px] font-medium text-zinc-950 dark:text-white">
                  {p.label}
                </span>
                <span className="font-mono text-[11px] text-zinc-400">
                  {p.sub}
                </span>
              </button>
            ))}
          </div>
        ),
      },
      {
        id: "review",
        title: "Review configuration",
        description: "Confirm your workspace settings before provisioning.",
        content: (
          <div className="flex flex-col gap-1.5 rounded-xl border border-zinc-200/80 bg-zinc-50 px-3.5 py-2.5 text-[12.5px] dark:border-white/10 dark:bg-white/[0.03]">
            <div className="flex justify-between">
              <span className="text-zinc-500">Region</span>
              <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">
                {region}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-500">Plan</span>
              <span className="font-mono font-medium capitalize text-zinc-900 dark:text-zinc-100">
                {plan}
              </span>
            </div>
          </div>
        ),
      },
    ],
    [plan, region]
  );

  return (
    <div className="dark flex items-center justify-center px-4 py-6 sm:px-8">
      <StepPager steps={steps} finishLabel="Create workspace" />
    </div>
  );
}
