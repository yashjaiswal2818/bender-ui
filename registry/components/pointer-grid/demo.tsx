"use client";

import React from "react";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { PointerGrid } from "./pointer-grid";

export default function PointerGridDemo() {
  return (
    <div className="dark flex w-full items-center justify-center px-4 py-8">
      <PointerGrid className="flex h-[460px] w-full max-w-[880px] items-center justify-center rounded-[24px] bg-[#0b0b0d] text-zinc-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)]">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(60%_100%_at_50%_0%,rgba(167,139,250,0.14),transparent)]" />
        <div className="relative max-w-[480px] px-6 text-center">
          <motion.span
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 rounded-full bg-white/[0.04] py-1 pl-1.5 pr-3 text-[12px] text-zinc-400 ring-1 ring-white/[0.08] backdrop-blur"
          >
            <span className="rounded-full bg-violet-400/15 px-2 py-0.5 text-[10.5px] font-semibold text-violet-200">New</span>
            Realtime sync is out of beta
          </motion.span>
          <motion.h2
            initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ delay: 0.08, type: "spring", bounce: 0, visualDuration: 0.6 }}
            className="mt-5 font-display text-[36px] font-semibold leading-[1.04] tracking-[-0.04em] text-zinc-50 sm:text-[44px]"
          >
            Start building in minutes, not sprints.
          </motion.h2>
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16, type: "spring", bounce: 0, visualDuration: 0.6 }}
            className="mx-auto mt-4 max-w-[380px] text-[14.5px] leading-relaxed text-zinc-400"
          >
            Free for side projects. Move the cursor across the grid, or click it.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.24, type: "spring", bounce: 0, visualDuration: 0.6 }}
            className="mt-7 flex justify-center gap-2"
          >
            <button type="button" className="group inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-zinc-50 px-5 text-[13px] font-semibold text-zinc-900 transition-transform active:scale-[0.97]">
              Get started
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </button>
            <button type="button" className="h-10 cursor-pointer rounded-full px-5 text-[13px] font-semibold text-zinc-200 ring-1 ring-white/10 backdrop-blur transition-colors hover:bg-white/[0.04]">
              Talk to sales
            </button>
          </motion.div>
        </div>
      </PointerGrid>
    </div>
  );
}
