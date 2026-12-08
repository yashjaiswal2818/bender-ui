"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { SplitFlap } from "./split-flap";

const DESTINATIONS = [
  "LISBON 14:20",
  "TOKYO  09:45",
  "ZURICH 18:10",
  "DEPLOY LIVE ",
] as const;

export default function SplitFlapDemo() {
  const [idx, setIdx] = useState(0);

  return (
    <div className="dark flex flex-col items-center justify-center gap-7 px-4 py-8 sm:px-8">
      <SplitFlap text={DESTINATIONS[idx]} length={12} />

      <div
        role="group"
        aria-label="Board message"
        className="inline-flex flex-wrap items-center justify-center rounded-xl border border-line bg-tile p-1"
      >
        {DESTINATIONS.map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => setIdx(i)}
            className={cn(
              "cursor-pointer rounded-lg px-3 py-1.5 font-mono text-[11.5px] font-medium transition-colors",
              idx === i
                ? "bg-surface text-ink ring-1 ring-line-2"
                : "text-ink-3 hover:text-ink"
            )}
          >
            {label.trim().split(" ")[0]}
          </button>
        ))}
      </div>
    </div>
  );
}
