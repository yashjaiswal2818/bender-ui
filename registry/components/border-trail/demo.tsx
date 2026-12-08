"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { ArrowUp, GitCommitHorizontal, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { BorderTrail } from "./border-trail";

const SPEEDS = [
  { id: "calm", label: "Calm", duration: 8 },
  { id: "steady", label: "Steady", duration: 5 },
  { id: "urgent", label: "Urgent", duration: 2.4 },
] as const;

const surface =
  "relative bg-zinc-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_1px_2px_rgba(0,0,0,0.5),0_24px_60px_-20px_rgba(0,0,0,0.7)]";

export default function BorderTrailDemo() {
  const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(SPEEDS[1]);
  const t = (mult = 1) => ({ repeat: Infinity, duration: speed.duration * mult, ease: "linear" as const });

  return (
    <div className="dark flex w-full flex-col items-center justify-center gap-5 px-4 py-8">
      {/* Deploy card */}
      <div className={cn(surface, "w-full max-w-[400px] rounded-[20px] border border-white/[0.07] p-5")}>
        <BorderTrail key={`card-${speed.id}`} size={110} color="#34d399" dual transition={t()} />

        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 font-mono text-[10.5px] text-zinc-500">
            <GitCommitHorizontal className="h-3.5 w-3.5 text-zinc-400" />
            main@8a4f2c
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/[0.08] px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.12em] text-emerald-300">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-70 motion-reduce:hidden" />
              <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-400" />
            </span>
            Deploying
          </span>
        </div>

        <h3 className="mt-4 font-display text-[17px] font-semibold tracking-[-0.025em] text-zinc-50">
          Edge build #418
        </h3>
        <p className="mt-1 text-[13px] leading-relaxed text-zinc-400">
          Propagating to 38 regions. No cold-start regression so far.
        </p>

        <div className="mt-4 h-1 overflow-hidden rounded-full bg-white/[0.06]">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-300"
            initial={{ width: "18%" }}
            animate={{ width: ["18%", "86%"] }}
            transition={{ duration: 14, ease: [0.2, 0.7, 0.3, 1], repeat: Infinity, repeatType: "reverse" }}
          />
        </div>
        <div className="mt-2.5 flex items-center justify-between font-mono text-[10.5px] tabular-nums text-zinc-500">
          <span>31 / 38 regions</span>
          <span>00:14</span>
        </div>
      </div>

      {/* AI prompt input */}
      <div className={cn(surface, "flex w-full max-w-[400px] items-center gap-2.5 rounded-full border border-white/[0.07] py-1.5 pl-4 pr-1.5")}>
        <BorderTrail key={`input-${speed.id}`} size={70} color="#a5b4fc" transition={t(1.3)} />
        <Sparkles className="h-4 w-4 shrink-0 text-indigo-300" />
        <span className="flex-1 truncate text-[13px] text-zinc-400">
          Summarise the incident timeline…
        </span>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-zinc-100 text-zinc-950">
          <ArrowUp className="h-4 w-4" strokeWidth={2.4} />
        </span>
      </div>

      {/* Speed control */}
      <div
        role="radiogroup"
        aria-label="Trail speed"
        className="mt-1 inline-flex items-center rounded-full border border-white/[0.08] bg-zinc-950 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
      >
        {SPEEDS.map((s) => {
          const active = speed.id === s.id;
          return (
            <button
              key={s.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setSpeed(s)}
              className={cn(
                "relative cursor-pointer rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400",
                active ? "text-zinc-950" : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              {active && (
                <motion.span
                  layoutId="border-trail-speed"
                  className="absolute inset-0 rounded-full bg-zinc-100"
                  transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }}
                />
              )}
              <span className="relative">{s.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
