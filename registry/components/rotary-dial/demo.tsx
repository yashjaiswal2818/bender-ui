"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Play, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import { RotaryDial } from "./rotary-dial";

const MODES = ["Bake", "Fan", "Grill"] as const;

function Screw({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "absolute h-2.5 w-2.5 rounded-full bg-[radial-gradient(circle_at_35%_30%,#71717a,#27272a)] shadow-[inset_0_0_0_0.5px_rgba(0,0,0,0.8),0_1px_0_rgba(255,255,255,0.06)]",
        className
      )}
    >
      <span className="absolute left-1/2 top-1/2 h-px w-[70%] -translate-x-1/2 -translate-y-1/2 rotate-45 bg-black/70" />
    </span>
  );
}

export default function RotaryDialDemo() {
  const [temp, setTemp] = useState(180);
  const [timer, setTimer] = useState(25);
  const [mode, setMode] = useState<(typeof MODES)[number]>("Fan");
  const [running, setRunning] = useState(false);

  // Demo clock: one minute per second, so the timer knob visibly winds itself back.
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setTimer((t) => Math.max(0, t - 1)), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  useEffect(() => {
    if (running && timer === 0) setRunning(false);
  }, [running, timer]);

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="relative w-full max-w-[560px] rounded-[26px] bg-[linear-gradient(180deg,#19191c,#0e0e10)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),inset_0_-1px_0_rgba(0,0,0,0.6),0_0_0_1px_rgba(0,0,0,0.7),0_30px_80px_-20px_rgba(0,0,0,0.85)]">
        <Screw className="left-3 top-3" />
        <Screw className="right-3 top-3" />
        <Screw className="bottom-3 left-3" />
        <Screw className="bottom-3 right-3" />

        {/* LCD */}
        <div className="mx-auto mb-2 flex max-w-[400px] items-center justify-between rounded-[12px] bg-[#0a0705] px-4 py-3 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.05)]">
          <div className="flex items-baseline gap-1 font-mono text-[28px] font-semibold tabular-nums leading-none text-orange-300 [text-shadow:0_0_14px_rgba(251,146,60,0.55)]">
            {temp}
            <span className="text-[13px] text-orange-300/70">°C</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="flex gap-1" role="radiogroup" aria-label="Mode">
              {MODES.map((m) => {
                const active = m === mode;
                return (
                  <button
                    key={m}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setMode(m)}
                    className={cn(
                      "relative cursor-pointer rounded-[5px] px-1.5 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.14em] transition-colors focus-visible:outline-1 focus-visible:outline-orange-300",
                      active ? "text-[#0a0705]" : "text-orange-300/40 hover:text-orange-300/70"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="dial-mode"
                        transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }}
                        className="absolute inset-0 rounded-[5px] bg-orange-300 shadow-[0_0_10px_rgba(251,146,60,0.6)]"
                      />
                    )}
                    <span className="relative">{m}</span>
                  </button>
                );
              })}
            </div>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={running ? "run" : timer === 0 ? "off" : "on"}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-orange-300/60"
              >
                {running ? `${mode} · cooking` : timer === 0 ? "No timer" : `Ready at ${19 + Math.floor((10 + timer) / 60)}:${String((10 + timer) % 60).padStart(2, "0")}`}
              </motion.span>
            </AnimatePresence>
          </div>
          <div className="font-mono text-[28px] font-semibold tabular-nums leading-none text-sky-300 [text-shadow:0_0_14px_rgba(125,211,252,0.5)]">
            {Math.floor(timer / 60)}
            <span className={cn(running && "animate-pulse")}>:</span>
            {String(timer % 60).padStart(2, "0")}
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-center gap-6 sm:gap-10">
          <div className="flex flex-col items-center">
          <RotaryDial
            label="Temperature"
            min={50}
            max={250}
            step={5}
            value={temp}
            onChange={setTemp}
            format={(v) => `${v}°`}
            size={230}
            showValue={false}
          />
          <span className="font-mono text-[9.5px] uppercase tracking-[0.22em] text-zinc-500">Temperature</span>
          </div>
          <div className="flex flex-col items-center">
          <RotaryDial
            label="Timer"
            min={0}
            max={90}
            step={1}
            value={timer}
            onChange={setTimer}
            format={(v) => `${v} min`}
            accent="#7dd3fc"
            size={170}
            showValue={false}
          />
          <span className="font-mono text-[9.5px] uppercase tracking-[0.22em] text-zinc-500">Timer</span>
          </div>
        </div>

        <div className="mt-5 flex justify-center">
          <motion.button
            type="button"
            disabled={timer === 0 && !running}
            onClick={() => setRunning((r) => !r)}
            whileTap={{ scale: 0.96 }}
            className={cn(
              "inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-4 font-mono text-[10.5px] font-semibold uppercase tracking-[0.18em] transition-colors disabled:cursor-not-allowed disabled:opacity-40",
              "shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_0_0_1px_rgba(0,0,0,0.7),0_4px_10px_-2px_rgba(0,0,0,0.7)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-300",
              running ? "bg-[#1f1410] text-orange-300" : "bg-[#1c1c1f] text-zinc-200 hover:text-white"
            )}
          >
            <span
              className={cn("h-1.5 w-1.5 rounded-full transition-colors", running ? "bg-orange-400 shadow-[0_0_8px_2px_rgba(251,146,60,0.7)]" : "bg-zinc-600")}
            />
            {running ? <Square className="h-3 w-3 fill-current" /> : <Play className="h-3 w-3 fill-current" />}
            {running ? "Stop" : "Start"}
          </motion.button>
        </div>
      </div>
    </div>
  );
}
