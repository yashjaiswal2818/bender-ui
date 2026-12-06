"use client";

import React, { useState } from "react";
import { Minus, Plus, Shuffle } from "lucide-react";
import { NumberTicker } from "./number-ticker";

export default function NumberTickerDemo() {
  const [mrr, setMrr] = useState(48290);
  const [users, setUsers] = useState(12840);
  const [uptime, setUptime] = useState(99.98);

  const randomize = () => {
    setMrr(Math.floor(18000 + Math.random() * 81000));
    setUsers(Math.floor(4200 + Math.random() * 24000));
    setUptime(Number((99.1 + Math.random() * 0.89).toFixed(2)));
  };

  return (
    <div className="dark flex flex-col items-center justify-center gap-8 px-4 py-10 sm:px-8">
      <div className="grid w-full max-w-[580px] grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-zinc-900 px-4 py-4">
          <div className="text-[12px] text-zinc-400">Monthly revenue</div>
          <NumberTicker
            value={mrr}
            prefix="$"
            className="mt-1.5 text-[28px] font-semibold text-white"
          />
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900 px-4 py-4">
          <div className="text-[12px] text-zinc-400">Active teams</div>
          <NumberTicker
            value={users}
            className="mt-1.5 text-[28px] font-semibold text-white"
          />
        </div>

        <div className="rounded-2xl border border-white/10 bg-zinc-900 px-4 py-4">
          <div className="text-[12px] text-zinc-400">Uptime</div>
          <NumberTicker
            value={uptime}
            decimals={2}
            suffix="%"
            className="mt-1.5 text-[28px] font-semibold text-white"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => {
            setMrr((v) => Math.max(0, v - 1250));
            setUsers((v) => Math.max(0, v - 320));
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-tile px-3 py-1.5 text-[12.5px] font-medium text-ink-2 transition-colors hover:text-ink"
        >
          <Minus className="h-3.5 w-3.5" />
          Step down
        </button>

        <button
          type="button"
          onClick={() => {
            setMrr((v) => v + 1250);
            setUsers((v) => v + 320);
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-tile px-3 py-1.5 text-[12.5px] font-medium text-ink-2 transition-colors hover:text-ink"
        >
          <Plus className="h-3.5 w-3.5" />
          Step up
        </button>

        <button
          type="button"
          onClick={randomize}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-tile px-3 py-1.5 text-[12.5px] font-medium text-ink-2 transition-colors hover:text-ink"
        >
          <Shuffle className="h-3.5 w-3.5" />
          Randomize
        </button>
      </div>
    </div>
  );
}
