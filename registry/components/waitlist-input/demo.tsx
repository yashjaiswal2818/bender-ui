"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { WaitlistInput, type WaitlistInputVariant } from "./waitlist-input";

const VARIANTS: readonly { id: WaitlistInputVariant; label: string }[] = [
  { id: "pill", label: "Pill" },
  { id: "card", label: "Card" },
  { id: "minimal", label: "Minimal" },
];

export default function WaitlistInputDemo() {
  const [variant, setVariant] = useState<WaitlistInputVariant>("pill");

  return (
    <div className="dark flex w-full flex-col items-center justify-center gap-7 px-4 py-10 sm:px-8">
      <div className="flex min-h-[230px] w-full flex-col items-center justify-center">
        {variant !== "card" && (
          <div className="mb-6 text-center">
            <h3 className="font-display text-[28px] font-semibold tracking-[-0.035em] text-zinc-50">
              Be first through the door.
            </h3>
            <p className="mt-1.5 text-[13.5px] text-zinc-500">Invites go out in small waves, every other Friday.</p>
          </div>
        )}
        <WaitlistInput key={variant} variant={variant} onJoin={() => new Promise((r) => setTimeout(r, 900))} />
      </div>

      <div
        role="radiogroup"
        aria-label="Waitlist variation"
        className="inline-flex items-center rounded-full bg-zinc-950 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.08)]"
      >
        {VARIANTS.map((v) => {
          const active = variant === v.id;
          return (
            <button
              key={v.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setVariant(v.id)}
              className={cn(
                "relative cursor-pointer rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-zinc-400",
                active ? "text-zinc-950" : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              {active && (
                <motion.span
                  layoutId="waitlist-variant"
                  transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }}
                  className="absolute inset-0 rounded-full bg-zinc-100"
                />
              )}
              <span className="relative">{v.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
