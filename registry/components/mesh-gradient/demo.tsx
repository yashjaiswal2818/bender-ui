"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { MESH_PALETTES, MeshGradient, type MeshPalette } from "./mesh-gradient";

const NAMES = Object.keys(MESH_PALETTES) as MeshPalette[];

export default function MeshGradientDemo() {
  const [palette, setPalette] = useState<MeshPalette>("citrus");

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-8">
      <div className="w-full max-w-[900px]">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.div
            key={palette}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            className="overflow-hidden rounded-[26px] shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_30px_80px_-24px_rgba(0,0,0,0.85)]"
          >
            <MeshGradient palette={palette} className="flex h-[440px] flex-col items-center justify-center px-6 text-center">
              <span className="rounded-full bg-black/20 px-3 py-1 text-[11.5px] font-medium text-white/90 ring-1 ring-white/20 backdrop-blur-md">
                Spring collection · out now
              </span>
              <h2 className="mt-5 max-w-[560px] font-display text-[38px] font-semibold leading-[1.02] tracking-[-0.045em] text-white [text-shadow:0_2px_30px_rgba(0,0,0,0.25)] sm:text-[52px]">
                Colour that moves with you.
              </h2>
              <p className="mt-4 max-w-[380px] text-[14.5px] leading-relaxed text-white/85">
                A living backdrop for heroes and launches. Move the cursor and it leans in.
              </p>
              <button type="button" className="group mt-7 inline-flex h-11 cursor-pointer items-center gap-2 rounded-full bg-white px-6 text-[13.5px] font-semibold text-zinc-900 shadow-[0_10px_30px_-8px_rgba(0,0,0,0.4)] transition-transform active:scale-[0.97]">
                Shop the drop
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </MeshGradient>
          </motion.div>
        </AnimatePresence>

        <div role="radiogroup" aria-label="Palette" className="mt-5 flex flex-wrap justify-center gap-2">
          {NAMES.map((n) => {
            const on = n === palette;
            return (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setPalette(n)}
                className={cn(
                  "relative flex cursor-pointer items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3.5 text-[12.5px] font-medium capitalize transition-colors",
                  on ? "text-zinc-900" : "text-zinc-400 ring-1 ring-white/10 hover:text-zinc-100"
                )}
              >
                {on && <motion.span layoutId="mesh-pal" transition={{ type: "spring", bounce: 0.2, visualDuration: 0.35 }} className="absolute inset-0 rounded-full bg-white" />}
                <span className="relative flex -space-x-1">
                  {MESH_PALETTES[n].colors.slice(0, 3).map((c) => (
                    <span key={c} className="h-4 w-4 rounded-full ring-2 ring-[#111]" style={{ background: c }} />
                  ))}
                </span>
                <span className="relative">{n}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
