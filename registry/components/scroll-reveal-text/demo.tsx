"use client";

import React, { useRef } from "react";
import { motion, useScroll } from "motion/react";
import { ArrowDown } from "lucide-react";
import { ScrollRevealText } from "./scroll-reveal-text";

const MISSION =
  "Most software asks for your attention. We think the best tools give it back. Fewer tabs, fewer meetings, fewer things to remember, so the hours you have go into the work that only you can do.";

export default function ScrollRevealTextDemo() {
  const scroller = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ container: scroller });

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="relative w-full max-w-[720px] overflow-hidden rounded-[22px] bg-[#0b0b0d] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)]">
        <motion.div className="absolute inset-x-0 top-0 z-10 h-[2px] origin-left bg-amber-300/80" style={{ scaleX: scrollYProgress }} />
        <div ref={scroller} data-scroller className="relative h-[460px] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <div className="flex h-[300px] flex-col items-center justify-center gap-3 text-center">
            <p className="font-mono text-[10.5px] uppercase tracking-[0.22em] text-zinc-500">Our mission</p>
            <motion.span
              animate={{ y: [0, 5, 0] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
              className="grid h-8 w-8 place-items-center rounded-full bg-white/[0.05] text-zinc-400 ring-1 ring-white/[0.08]"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </motion.span>
            <p className="text-[12px] text-zinc-600">Scroll inside the window</p>
          </div>

          <div className="px-8 sm:px-14">
            <ScrollRevealText
              container={scroller}
              highlight={["attention", "back", "only", "you"]}
              className="text-[26px] sm:text-[34px]"
            >
              {MISSION}
            </ScrollRevealText>
            <div className="mt-10 flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-amber-200 to-orange-300 text-[11px] font-bold text-zinc-900">AM</span>
              <span>
                <span className="block text-[13px] font-semibold text-zinc-100">Ama Mensah</span>
                <span className="block text-[12px] text-zinc-500">Co-founder</span>
              </span>
            </div>
          </div>
          <div className="h-[280px]" />
        </div>
      </div>
    </div>
  );
}
