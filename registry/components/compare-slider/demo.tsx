"use client";

import React from "react";
import { CompareSlider } from "./compare-slider";

function MiniDashboard({ dark }: { dark: boolean }) {
  const bars = [42, 68, 54, 86, 72, 94, 62];
  return (
    <div
      className={
        dark
          ? "flex h-[248px] w-full flex-col justify-between bg-zinc-950 p-6 text-white"
          : "flex h-[248px] w-full flex-col justify-between bg-zinc-50 p-6 text-zinc-950"
      }
    >
      <div className="pt-5">
        <div
          className={
            dark
              ? "text-[11.5px] font-medium text-zinc-400"
              : "text-[11.5px] font-medium text-zinc-500"
          }
        >
          Weekly requests
        </div>
        <div className="mt-1 flex items-baseline gap-2.5">
          <span className="font-mono text-[26px] font-semibold tracking-tight tabular-nums">
            1,482,910
          </span>
          <span
            className={
              dark
                ? "rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-400"
                : "rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-700"
            }
          >
            +14.2%
          </span>
        </div>
      </div>

      <div className="grid h-[108px] grid-cols-7 items-end gap-2.5">
        {bars.map((h, i) => (
          <div key={i} className="flex h-full flex-col justify-end">
            <div
              style={{ height: `${h}%` }}
              className={
                dark
                  ? i === 5
                    ? "w-full rounded-t-md bg-sky-400"
                    : "w-full rounded-t-md bg-zinc-800"
                  : i === 5
                    ? "w-full rounded-t-md bg-blue-600"
                    : "w-full rounded-t-md bg-zinc-200"
              }
            />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CompareSliderDemo() {
  return (
    <div className="dark flex items-center justify-center px-4 py-6 sm:px-8">
      <CompareSlider
        defaultPosition={52}
        beforeLabel="Light theme"
        afterLabel="Dark theme"
        before={<MiniDashboard dark={false} />}
        after={<MiniDashboard dark={true} />}
      />
    </div>
  );
}
