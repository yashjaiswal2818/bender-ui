"use client";

import React, { useState } from "react";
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
    <div className="dark flex w-full flex-col items-center justify-center gap-7 px-4 py-6 sm:px-8">
      <div className="flex min-h-[146px] w-full items-center justify-center">
        <WaitlistInput
          key={variant}
          variant={variant}
          onJoin={() => new Promise((r) => setTimeout(r, 450))}
        />
      </div>

      <div
        role="group"
        aria-label="Waitlist variation"
        className="inline-flex items-center rounded-xl border border-line bg-tile p-1"
      >
        {VARIANTS.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setVariant(v.id)}
            className={cn(
              "cursor-pointer rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors",
              variant === v.id
                ? "bg-surface text-ink ring-1 ring-line-2"
                : "text-ink-3 hover:text-ink"
            )}
          >
            {v.label}
          </button>
        ))}
      </div>
    </div>
  );
}
