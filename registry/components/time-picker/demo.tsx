"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { TimePicker } from "./time-picker";

const DAY_START = 8 * 60; // the day this schedule covers: 8:00 to 20:00
const DAY_END = 20 * 60;

const mins = (v: string) => {
  const [h, m] = v.split(":").map(Number);
  return h * 60 + m;
};
const hhmm = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
const clock = (n: number, cycle: 12 | 24) => {
  const h = Math.floor(n / 60);
  const m = String(n % 60).padStart(2, "0");
  return cycle === 24 ? `${String(h).padStart(2, "0")}:${m}` : `${h % 12 || 12}:${m} ${h >= 12 ? "PM" : "AM"}`;
};
const length = (n: number) => {
  const h = Math.floor(n / 60);
  const m = n % 60;
  return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
};

export default function TimePickerDemo() {
  const [cycle, setCycle] = useState<12 | 24>(12);
  const [start, setStart] = useState<string | null>("10:00");
  const [end, setEnd] = useState<string | null>("11:30");

  // moving the start moves the end with it, so the length of the call stays the same
  const changeStart = (v: string | null) => {
    if (v && start && end) {
      const len = Math.max(15, mins(end) - mins(start));
      setEnd(hhmm(Math.min(mins(v) + len, DAY_END)));
    }
    setStart(v);
  };

  const s = start ? mins(start) : null;
  const e = end ? mins(end) : null;
  const ok = s !== null && e !== null && e > s && s >= DAY_START && e <= DAY_END;
  const endMin = s !== null ? hhmm(Math.max(DAY_START, s + 15)) : "08:00";
  const ticks = [8, 10, 12, 14, 16, 18, 20];

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="flex min-h-[400px] w-full max-w-[740px] flex-col gap-7 rounded-[26px] bg-[#0d0d10] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:flex-row md:p-7">
        <div className="md:w-[250px] md:shrink-0">
          <p className="text-[12px] font-medium text-zinc-500">New event</p>
          <p className="mt-0.5 font-display text-[24px] font-semibold leading-tight tracking-[-0.03em] text-zinc-50">Schedule a call</p>

          <div role="radiogroup" aria-label="Clock" className="mt-4 flex w-fit gap-0.5 rounded-xl bg-white/[0.04] p-1 ring-1 ring-white/[0.06]">
            {([12, 24] as const).map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={cycle === c}
                onClick={() => setCycle(c)}
                className={cn(
                  "relative rounded-lg px-3 py-1 text-[12px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/80",
                  cycle === c ? "text-zinc-50" : "text-zinc-400 hover:text-zinc-200",
                )}
              >
                {cycle === c ? <motion.span layoutId="tp-cycle" className="absolute inset-0 rounded-lg bg-white/[0.1]" transition={{ type: "spring", stiffness: 500, damping: 38 }} /> : null}
                <span className="relative">{c} hour</span>
              </button>
            ))}
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <p className="mb-1.5 text-[12px] font-medium text-zinc-400">Starts</p>
              <TimePicker label="Start time" value={start} onChange={changeStart} hourCycle={cycle} min="08:00" max="19:45" presets={["09:00", "10:00", "13:00", "15:00"]} />
            </div>
            <div>
              <p className="mb-1.5 text-[12px] font-medium text-zinc-400">Ends</p>
              <TimePicker label="End time" value={end} onChange={setEnd} hourCycle={cycle} min={endMin} max="20:00" presets={["10:30", "11:00", "12:00", "16:00"]} />
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col justify-between rounded-2xl bg-white/[0.03] p-5 ring-1 ring-white/[0.06]">
          <div>
            <p className="text-[11.5px] uppercase tracking-[0.1em] text-zinc-500">Your day</p>
            <p className="mt-2 font-display text-[28px] font-semibold leading-none tracking-[-0.035em] tabular-nums text-zinc-50">
              {ok ? `${clock(s as number, cycle)} – ${clock(e as number, cycle)}` : "Pick a start and an end"}
            </p>
            <p className="mt-2 text-[13px] text-zinc-400">{ok ? `${length((e as number) - (s as number))} · the end follows when you move the start` : "Times must fall between 8 AM and 8 PM."}</p>
          </div>

          <div className="mt-8">
            <div className="relative h-14 rounded-xl bg-white/[0.04] ring-1 ring-white/[0.06]">
              {ticks.map((h) => (
                <span key={h} aria-hidden className="absolute bottom-0 top-0 w-px bg-white/[0.06]" style={{ left: `${((h * 60 - DAY_START) / (DAY_END - DAY_START)) * 100}%` }} />
              ))}
              {ok ? (
                <motion.div
                  className="absolute inset-y-1.5 rounded-lg bg-indigo-500 shadow-[0_8px_24px_-6px_rgba(99,102,241,0.65)]"
                  initial={false}
                  animate={{ left: `${(((s as number) - DAY_START) / (DAY_END - DAY_START)) * 100}%`, width: `${(((e as number) - (s as number)) / (DAY_END - DAY_START)) * 100}%` }}
                  transition={{ type: "spring", stiffness: 320, damping: 32 }}
                />
              ) : null}
            </div>
            <div className="relative mt-2 h-4 text-[11px] tabular-nums text-zinc-500" aria-hidden>
              {ticks.map((h, i) => (
                <span key={h} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${((h * 60 - DAY_START) / (DAY_END - DAY_START)) * 100}%`, ...(i === 0 ? { transform: "none" } : i === ticks.length - 1 ? { transform: "translateX(-100%)" } : null) }}>
                  {cycle === 24 ? String(h).padStart(2, "0") : `${h % 12 || 12}${h === 8 || h === 20 || h === 12 ? (h >= 12 ? " PM" : " AM") : ""}`}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
