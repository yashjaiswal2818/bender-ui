"use client";

import React from "react";
import { HoloCard } from "./holo-card";

function Emblem() {
  return (
    <svg viewBox="0 0 40 40" className="h-9 w-9" aria-hidden="true">
      <defs>
        <linearGradient id="holo-emblem" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fafafa" />
          <stop offset="1" stopColor="#71717a" />
        </linearGradient>
      </defs>
      <circle cx="20" cy="20" r="19" fill="none" stroke="url(#holo-emblem)" strokeWidth="1" />
      <circle cx="20" cy="20" r="14" fill="none" stroke="url(#holo-emblem)" strokeWidth="0.6" strokeDasharray="1.2 2" />
      <path d="M14 27V13h7.2a4 4 0 0 1 0 8H14m7.2 0a3.2 3.2 0 0 1 0 6H14" fill="none" stroke="url(#holo-emblem)" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function Chip() {
  return (
    <div className="relative h-[30px] w-[40px] overflow-hidden rounded-[6px] bg-[linear-gradient(135deg,#e7d7a8,#a8905a_45%,#e9dcb4_70%,#8d7646)] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.25),0_1px_2px_rgba(0,0,0,0.5)]">
      <div className="absolute inset-x-0 top-1/2 h-px bg-black/25" />
      <div className="absolute inset-y-0 left-1/3 w-px bg-black/25" />
      <div className="absolute inset-y-0 right-1/3 w-px bg-black/25" />
      <div className="absolute left-1/3 right-1/3 top-[30%] bottom-[30%] rounded-[2px] border border-black/25" />
    </div>
  );
}

export default function HoloCardDemo() {
  return (
    <div className="dark flex items-center justify-center px-4 py-10 sm:px-8">
      <HoloCard>
        <div className="flex h-[214px] flex-col justify-between p-5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <Emblem />
              <div>
                <span className="block font-mono text-[9.5px] font-medium uppercase tracking-[0.22em] text-zinc-500">
                  Founding member
                </span>
                <h3 className="mt-0.5 font-display text-[18px] font-semibold tracking-[-0.025em] text-zinc-50">
                  Bender Pass
                </h3>
              </div>
            </div>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.16em] text-zinc-400">
              Lifetime
            </span>
          </div>

          <div className="flex items-center justify-between">
            <Chip />
            <span className="font-mono text-[13px] tracking-[0.28em] text-zinc-300 tabular-nums">
              0042 · 0500
            </span>
          </div>

          <div className="flex items-end justify-between border-t border-white/[0.07] pt-3">
            <div>
              <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-500">Holder</div>
              <div className="mt-1 text-[13.5px] font-medium tracking-[-0.01em] text-zinc-100">
                Elena Rostova
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-zinc-500">Issued</div>
              <div className="mt-1 font-mono text-[12.5px] tabular-nums text-zinc-200">11 / 26</div>
            </div>
          </div>
        </div>
      </HoloCard>
    </div>
  );
}
