"use client";

import React from "react";
import { ArrowRight, BookOpen } from "lucide-react";
import { MagneticButton } from "./magnetic-button";

export default function MagneticButtonDemo() {
  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="relative w-full max-w-[520px] overflow-hidden rounded-[24px] border border-white/[0.07] bg-zinc-950 px-8 py-10 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_30px_80px_-24px_rgba(0,0,0,0.75)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -bottom-28 mx-auto h-56 w-[460px] rounded-full bg-sky-500/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:20px_20px] [mask-image:radial-gradient(ellipse_at_center,#000_30%,transparent_75%)]"
        />

        <p className="relative font-mono text-[10px] uppercase tracking-[0.22em] text-zinc-500">
          Private beta · 214 seats left
        </p>
        <h3 className="relative mx-auto mt-3 max-w-[340px] font-display text-[28px] font-semibold leading-[1.08] tracking-[-0.035em] text-zinc-50">
          Ship the version you were proud of.
        </h3>
        <p className="relative mx-auto mt-3 max-w-[320px] text-[13.5px] leading-relaxed text-zinc-400">
          Turn a prompt into production screens your team can edit, review and ship.
        </p>

        <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3">
          <MagneticButton>
            <span>Start building</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 ease-out group-hover:translate-x-0.5" />
          </MagneticButton>
          <MagneticButton variant="outline" strength={0.42}>
            <BookOpen className="h-4 w-4 text-zinc-500 transition-colors group-hover:text-zinc-300" />
            <span>Read the docs</span>
          </MagneticButton>
        </div>
      </div>
    </div>
  );
}
