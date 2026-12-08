"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plane } from "lucide-react";
import { cn } from "@/lib/utils";
import { SplitFlap } from "./split-flap";

type Row = { time: string; dest: string; gate: string; status: "On time" | "Boarding" | "Delayed" | "Final call" };

const BOARDS: Row[][] = [
  [
    { time: "14:20", dest: "LISBON", gate: "A4", status: "Boarding" },
    { time: "14:45", dest: "TOKYO", gate: "C2", status: "On time" },
    { time: "15:10", dest: "ZURICH", gate: "B7", status: "Delayed" },
  ],
  [
    { time: "15:30", dest: "REYKJAVIK", gate: "D1", status: "Final call" },
    { time: "15:55", dest: "OSLO", gate: "A2", status: "Boarding" },
    { time: "16:20", dest: "KYOTO", gate: "C9", status: "On time" },
  ],
  [
    { time: "16:40", dest: "MARRAKECH", gate: "B3", status: "On time" },
    { time: "17:05", dest: "BERGEN", gate: "A6", status: "Delayed" },
    { time: "17:30", dest: "SEOUL", gate: "C4", status: "Boarding" },
  ],
];

const STATUS_TONE: Record<Row["status"], string> = {
  "On time": "text-emerald-300 bg-emerald-400/10 ring-emerald-400/20",
  Boarding: "text-sky-300 bg-sky-400/10 ring-sky-400/20",
  Delayed: "text-amber-300 bg-amber-400/10 ring-amber-400/20",
  "Final call": "text-rose-300 bg-rose-400/10 ring-rose-400/20",
};

export default function SplitFlapDemo() {
  const [board, setBoard] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setBoard((b) => (b + 1) % BOARDS.length), 5200);
    return () => clearInterval(t);
  }, [paused]);

  return (
    <div className="dark flex w-full items-center justify-center px-3 py-8">
      <div
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        className="w-full max-w-[560px] rounded-[22px] bg-[linear-gradient(180deg,#111113,#0a0a0b)] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.07),inset_0_0_0_1px_rgba(255,255,255,0.04),0_30px_80px_-24px_rgba(0,0,0,0.8)] sm:p-5"
      >
        <header className="mb-4 flex items-center justify-between px-1">
          <div className="flex items-center gap-2.5">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-amber-300 text-zinc-950">
              <Plane className="h-3.5 w-3.5 -rotate-45" strokeWidth={2.4} />
            </span>
            <div>
              <div className="font-display text-[15px] font-semibold tracking-[-0.02em] text-zinc-50">
                Departures
              </div>
              <div className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-zinc-500">
                Terminal 2 · Gates A–D
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1" aria-label="Board page">
            {BOARDS.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Show page ${i + 1}`}
                onClick={() => setBoard(i)}
                className="grid h-5 cursor-pointer place-items-center px-0.5 focus-visible:outline-2 focus-visible:outline-amber-300"
              >
                <motion.span
                  animate={{ width: i === board ? 16 : 5, opacity: i === board ? 1 : 0.3 }}
                  transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }}
                  className="block h-[5px] rounded-full bg-amber-300"
                />
              </button>
            ))}
          </div>
        </header>

        <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 px-1 pb-2 font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-600">
          <span>Time</span>
          <span>Destination</span>
          <span className="pr-1">Gate</span>
        </div>

        <div className="space-y-2">
          {BOARDS[board].map((row, r) => (
            <div
              key={r}
              className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 rounded-[12px] bg-white/[0.015] p-1.5 ring-1 ring-inset ring-white/[0.03]"
            >
              <SplitFlap bare size="sm" text={row.time} length={5} sound={r === 0} glyphClassName="text-amber-200" />
              <div className="flex min-w-0 items-center gap-2 overflow-hidden">
                <SplitFlap bare size="sm" text={row.dest} length={9} sound={false} />
              </div>
              <SplitFlap bare size="sm" text={row.gate} length={2} sound={false} glyphClassName="text-amber-200" />
              <div className="col-span-3 mt-1.5 flex items-center justify-between px-0.5">
                <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-zinc-600">
                  BX {String(212 + board * 37 + r * 11).padStart(4, "0")}
                </span>
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={`${board}-${r}`}
                    initial={{ opacity: 0, y: 6, filter: "blur(3px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -6, filter: "blur(3px)", transition: { duration: 0.12 } }}
                    transition={{ type: "spring", bounce: 0.2, visualDuration: 0.35, delay: 0.5 + r * 0.12 }}
                    className={cn(
                      "rounded-full px-2 py-0.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.14em] ring-1 ring-inset",
                      STATUS_TONE[row.status]
                    )}
                  >
                    {row.status}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
