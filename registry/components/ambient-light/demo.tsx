"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Check, Download } from "lucide-react";
import { cn } from "@/lib/utils";
import { AMBIENT_PRESETS, AmbientLight, type AmbientPreset } from "./ambient-light";

const NAMES = Object.keys(AMBIENT_PRESETS) as AmbientPreset[];

const TODO = [
  { t: "Send the revised floor plan to Ana", done: true },
  { t: "Pick tiles for the kitchen", done: false },
  { t: "Call the joiner about Friday", done: false },
];

function NoteCard({ dark }: { dark: boolean }) {
  return (
    <div
      className={cn(
        "w-[290px] rounded-[18px] p-5 [transform:rotate(-2deg)]",
        dark
          ? "bg-[#201f1d] text-stone-200 shadow-[0_0_0_1px_rgba(255,255,255,0.06),-24px_32px_60px_-20px_rgba(0,0,0,0.7)]"
          : "bg-[#fffdf9] text-stone-800 shadow-[0_0_0_1px_rgba(60,45,30,0.06),-24px_32px_60px_-24px_rgba(70,50,30,0.35),-4px_6px_14px_-6px_rgba(70,50,30,0.18)]",
      )}
    >
      <p className={cn("text-[11px] font-medium", dark ? "text-stone-500" : "text-stone-400")}>Thursday, 11 December</p>
      <p className="mt-1 text-[17px] font-semibold tracking-[-0.02em]">Kitchen, week three</p>
      <p className={cn("mt-2.5 text-[12.5px] leading-[1.6]", dark ? "text-stone-400" : "text-stone-500")}>
        Cabinets arrive Monday. If the worktop is late again, start on the shelving first so the fitters aren&apos;t idle.
      </p>
      <ul className="mt-4 space-y-2">
        {TODO.map((x) => (
          <li key={x.t} className="flex items-center gap-2.5 text-[12.5px]">
            <span
              className={cn(
                "grid h-4 w-4 shrink-0 place-items-center rounded-[5px]",
                x.done ? "bg-[#2f6f4f] text-white" : dark ? "ring-1 ring-white/20" : "ring-1 ring-stone-300",
              )}
            >
              {x.done && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
            </span>
            <span className={cn(x.done && "text-stone-400 line-through")}>{x.t}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function AmbientLightDemo() {
  const [preset, setPreset] = useState<AmbientPreset>("paper");
  const dark = AMBIENT_PRESETS[preset].tone === "dark";

  return (
    <div className="flex w-full items-center justify-center px-4 py-8">
      <div className="w-full max-w-[900px]">
        <div className="relative overflow-hidden rounded-[24px] shadow-[0_0_0_1px_rgba(28,25,23,0.08),0_30px_70px_-30px_rgba(28,25,23,0.45)]">
          <AnimatePresence initial={false}>
            <motion.div
              key={preset}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              <AmbientLight preset={preset} className="h-full w-full" />
            </motion.div>
          </AnimatePresence>

          <div className="relative grid min-h-[440px] items-center gap-10 px-8 py-12 sm:grid-cols-[1.1fr_1fr] sm:px-12">
            <div>
              <p className={cn("text-[12.5px] font-medium", dark ? "text-stone-400" : "text-stone-500")}>Fieldnote for Mac and iPad</p>
              <h2
                className={cn(
                  "mt-3 max-w-[400px] font-display text-[40px] font-semibold leading-[1.02] tracking-[-0.045em] transition-colors duration-700 sm:text-[50px]",
                  dark ? "text-stone-50" : "text-stone-900",
                )}
              >
                A quiet place to think.
              </h2>
              <p className={cn("mt-4 max-w-[340px] text-[14.5px] leading-relaxed transition-colors duration-700", dark ? "text-stone-400" : "text-stone-600")}>
                Notes, plans and drafts in one calm document. Works offline and syncs when you&apos;re back.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  className={cn(
                    "inline-flex h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-[13.5px] font-semibold transition-[transform,background-color] active:scale-[0.97]",
                    dark ? "bg-stone-50 text-stone-900 hover:bg-white" : "bg-stone-900 text-stone-50 hover:bg-stone-800",
                  )}
                >
                  <Download className="h-4 w-4" /> Download for Mac
                </button>
                <button
                  type="button"
                  className={cn(
                    "group inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 text-[13.5px] font-medium transition-colors",
                    dark ? "text-stone-300 hover:text-white" : "text-stone-700 hover:text-stone-950",
                  )}
                >
                  See how it works
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </button>
              </div>
            </div>
            <div className="hidden justify-center sm:flex">
              <NoteCard dark={dark} />
            </div>
          </div>
        </div>

        <div role="radiogroup" aria-label="Lighting" className="mt-5 flex flex-wrap justify-center gap-1.5">
          {NAMES.map((n) => {
            const on = n === preset;
            const p = AMBIENT_PRESETS[n];
            return (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setPreset(n)}
                className={cn(
                  "relative flex cursor-pointer items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-medium capitalize transition-colors",
                  on ? "text-stone-900" : "text-stone-400 hover:text-stone-100",
                )}
              >
                {on && <motion.span layoutId="ambient-preset" transition={{ type: "spring", bounce: 0.2, visualDuration: 0.35 }} className="absolute inset-0 rounded-full bg-stone-100" />}
                <span
                  className="relative h-5 w-5 rounded-full ring-1 ring-black/10"
                  style={{ background: `radial-gradient(circle at 70% 25%, ${p.light}, ${p.base} 55%, ${p.shade})` }}
                />
                <span className="relative">{n}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
