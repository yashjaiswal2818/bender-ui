"use client";

import React from "react";
import { Cpu } from "lucide-react";
import { HoloCard } from "./holo-card";

export default function HoloCardDemo() {
  return (
    <div className="dark flex items-center justify-center px-4 py-6 sm:px-8">
      <HoloCard>
        <div className="flex h-[206px] flex-col justify-between p-5">
          <div className="flex items-start justify-between">
            <div>
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-zinc-400">
                Founding Member
              </span>
              <h3 className="mt-1 font-display text-[19px] font-semibold tracking-[-0.02em] text-white">
                Bender Pass
              </h3>
            </div>
            <span className="grid h-9 w-9 place-items-center rounded-xl border border-white/15 bg-white/[0.06] text-zinc-200">
              <Cpu className="h-4 w-4" />
            </span>
          </div>

          <div className="flex items-end justify-between border-t border-white/10 pt-3.5">
            <div>
              <div className="text-[11px] text-zinc-400">Holder</div>
              <div className="mt-0.5 text-[13.5px] font-medium text-zinc-100">
                Elena Rostova
              </div>
            </div>
            <div className="text-right font-mono">
              <div className="text-[10.5px] text-zinc-400">Edition</div>
              <div className="mt-0.5 text-[13px] font-semibold tabular-nums text-white">
                #0042 / 500
              </div>
            </div>
          </div>
        </div>
      </HoloCard>
    </div>
  );
}
