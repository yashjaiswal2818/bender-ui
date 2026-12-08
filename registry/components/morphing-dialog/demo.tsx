"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { ArrowUpRight, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  MorphingDialog,
  MorphingDialogClose,
  MorphingDialogContainer,
  MorphingDialogContent,
  MorphingDialogDescription,
  MorphingDialogImage,
  MorphingDialogSubtitle,
  MorphingDialogTitle,
  MorphingDialogTrigger,
} from "./morphing-dialog";

const FINISHES = [
  { id: "silver", label: "Bead-blast silver", body: "from-zinc-100 to-zinc-300", dial: "from-orange-400 to-orange-600" },
  { id: "graphite", label: "Graphite", body: "from-zinc-600 to-zinc-800", dial: "from-orange-400 to-orange-600" },
  { id: "signal", label: "Signal orange", body: "from-orange-300 to-orange-500", dial: "from-zinc-700 to-zinc-900" },
] as const;

type Finish = (typeof FINISHES)[number];

function HardwareArt({ finish, large = false }: { finish: Finish; large?: boolean }) {
  return (
    <div
      className={cn(
        "relative flex w-full items-center justify-center overflow-hidden bg-[radial-gradient(120%_100%_at_50%_0%,#3f3f46_0%,#18181b_55%,#09090b_100%)]",
        large ? "h-64" : "h-48"
      )}
    >
      {/* Studio floor reflection */}
      <div className="absolute inset-x-10 bottom-6 h-8 rounded-[50%] bg-black/60 blur-xl" />
      <div
        className={cn(
          "relative flex h-28 w-56 items-center justify-between rounded-[22px] bg-gradient-to-b px-4 shadow-[0_24px_40px_-8px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.8),inset_0_-2px_4px_rgba(0,0,0,0.25)] transition-[background] duration-500",
          finish.body
        )}
      >
        <div className="grid grid-cols-4 gap-1.5">
          {Array.from({ length: 16 }).map((_, i) => (
            <span key={i} className="h-1.5 w-1.5 rounded-full bg-zinc-950/70 shadow-[inset_0_1px_1px_rgba(0,0,0,0.6)]" />
          ))}
        </div>

        <div className="flex h-12 w-16 flex-col justify-between rounded-lg bg-zinc-950 p-1.5 shadow-[inset_0_1px_3px_rgba(0,0,0,0.8)] ring-1 ring-black/30">
          <div className="flex items-center justify-between font-mono text-[7px] text-zinc-400">
            <span>REC</span>
            <motion.span
              className="h-1.5 w-1.5 rounded-full bg-orange-500"
              animate={{ opacity: [1, 0.25, 1] }}
              transition={{ duration: 1.6, repeat: Infinity }}
            />
          </div>
          <div className="flex items-end gap-[2px]">
            {[5, 11, 8, 15, 10, 14, 6, 12, 9].map((h, i) => (
              <motion.span
                key={i}
                className="w-[3px] rounded-full bg-zinc-200"
                animate={{ height: [h, Math.max(3, 18 - h), h] }}
                transition={{ duration: 1.2 + (i % 3) * 0.25, repeat: Infinity, ease: "easeInOut" }}
              />
            ))}
          </div>
        </div>

        <div
          className={cn(
            "grid h-12 w-12 place-items-center rounded-full bg-gradient-to-b shadow-[0_6px_14px_rgba(0,0,0,0.35),inset_0_1px_1px_rgba(255,255,255,0.5)]",
            finish.dial
          )}
        >
          <span className="h-2.5 w-2.5 -translate-y-2 rounded-full bg-white/90" />
        </div>
      </div>
    </div>
  );
}

const SPECS = [
  { k: "Dynamic range", v: "112 dB" },
  { k: "Sample rate", v: "96 kHz" },
  { k: "Weight", v: "184 g" },
  { k: "Battery", v: "7 h" },
];

export default function MorphingDialogDemo() {
  const [finish, setFinish] = useState<Finish>(FINISHES[0]);

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-8">
      <MorphingDialog>
        <MorphingDialogTrigger
          style={{ borderRadius: 20 }}
          className="flex w-full max-w-[300px] flex-col overflow-hidden bg-zinc-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_0_0_1px_rgba(255,255,255,0.07),0_24px_60px_-16px_rgba(0,0,0,0.75)]"
        >
          <MorphingDialogImage>
            <HardwareArt finish={finish} />
          </MorphingDialogImage>
          <div className="flex items-end justify-between gap-3 p-4">
            <div>
              <MorphingDialogTitle className="font-display text-[15.5px] font-semibold tracking-[-0.02em] text-zinc-50">
                FR-1 Field Recorder
              </MorphingDialogTitle>
              <MorphingDialogSubtitle className="mt-0.5 text-[12.5px] text-zinc-500">
                {finish.label} · 128 GB
              </MorphingDialogSubtitle>
            </div>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/[0.06] text-zinc-300 ring-1 ring-inset ring-white/[0.08] transition-[transform,background-color] duration-300 group-hover:rotate-90 group-hover:bg-white/[0.12]">
              <Plus className="h-4 w-4" />
            </span>
          </div>
        </MorphingDialogTrigger>

        <MorphingDialogContainer>
          <MorphingDialogContent
            style={{ borderRadius: 28 }}
            className="w-full max-w-[460px] bg-zinc-950 text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_0_0_1px_rgba(255,255,255,0.08),0_40px_100px_-20px_rgba(0,0,0,0.9)]"
          >
            <MorphingDialogImage>
              <HardwareArt finish={finish} large />
            </MorphingDialogImage>
            <div className="p-6">
              <MorphingDialogTitle className="font-display text-[22px] font-semibold tracking-[-0.03em] text-white">
                FR-1 Field Recorder
              </MorphingDialogTitle>
              <MorphingDialogSubtitle className="mt-1 text-[13px] text-zinc-500">
                {finish.label} · 128 GB internal
              </MorphingDialogSubtitle>

              <MorphingDialogDescription className="mt-5 space-y-5">
                <p className="text-[13.5px] leading-relaxed text-zinc-400">
                  Milled from one block of aluminium, with a motorised reel encoder, a 32-bit float
                  interface and seven hours of continuous capture.
                </p>

                <div>
                  <div className="mb-2 font-mono text-[9.5px] uppercase tracking-[0.18em] text-zinc-500">Finish</div>
                  <div role="radiogroup" aria-label="Finish" className="flex gap-2">
                    {FINISHES.map((f) => {
                      const active = f.id === finish.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          aria-label={f.label}
                          onClick={() => setFinish(f)}
                          className="relative grid h-9 w-9 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-zinc-300"
                        >
                          {active && (
                            <motion.span
                              layoutId="fr1-finish"
                              className="absolute inset-0 rounded-full ring-[1.5px] ring-inset ring-zinc-200"
                            />
                          )}
                          <span className={cn("h-6 w-6 rounded-full bg-gradient-to-b shadow-[inset_0_1px_1px_rgba(255,255,255,0.6)]", f.body)} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <dl className="grid grid-cols-4 divide-x divide-white/[0.06] rounded-[14px] bg-white/[0.025] py-3 ring-1 ring-inset ring-white/[0.06]">
                  {SPECS.map((s) => (
                    <div key={s.k} className="px-3">
                      <dt className="font-mono text-[9px] uppercase tracking-[0.12em] text-zinc-500">{s.k}</dt>
                      <dd className="mt-1 text-[13px] font-semibold tabular-nums text-zinc-100">{s.v}</dd>
                    </div>
                  ))}
                </dl>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-display text-[20px] font-semibold tracking-[-0.03em] tabular-nums text-white">$1,499</div>
                    <div className="text-[11.5px] text-zinc-500">Ships in 2–3 weeks</div>
                  </div>
                  <button
                    type="button"
                    className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-zinc-50 px-5 text-[13px] font-semibold text-zinc-950 shadow-[inset_0_-1px_0_rgba(0,0,0,0.12)] transition-transform hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-300 active:scale-[0.97]"
                  >
                    Reserve yours
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </MorphingDialogDescription>
            </div>
            <MorphingDialogClose />
          </MorphingDialogContent>
        </MorphingDialogContainer>
      </MorphingDialog>
    </div>
  );
}
