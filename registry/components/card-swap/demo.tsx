"use client";

import React, { useState } from "react";
import { Pause, Play } from "lucide-react";
import { CardSwap, type CardSwapItem } from "./card-swap";

const CARDS: CardSwapItem[] = [
  {
    id: "latency",
    tag: "Performance",
    accent: "#38bdf8",
    title: "Sub-20ms edge routing",
    description: "Requests resolve at the nearest regional POP with zero cold starts.",
  },
  {
    id: "snapshots",
    tag: "Workflow",
    accent: "#34d399",
    title: "Immutable deploy previews",
    description: "Every pull request builds an isolated URL ready for design review.",
  },
  {
    id: "observability",
    tag: "Telemetry",
    accent: "#fbbf24",
    title: "Live request traces",
    description: "Inspect status codes, headers, and timings in real time without sampling.",
  },
  {
    id: "security",
    tag: "Security",
    accent: "#f472b6",
    title: "Automated TLS certificates",
    description: "Custom domains provision and renew certificates with zero downtime.",
  },
];

export default function CardSwapDemo() {
  const [autoPlay, setAutoPlay] = useState(false);

  return (
    <div className="dark flex flex-col items-center justify-center gap-6 px-4 py-6 sm:px-8">
      <CardSwap cards={CARDS} autoPlayMs={autoPlay ? 2600 : 0} />

      <button
        type="button"
        aria-pressed={autoPlay}
        onClick={() => setAutoPlay((v) => !v)}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-tile px-3 py-1.5 text-[12.5px] font-medium text-ink-2 transition-colors hover:text-ink"
      >
        {autoPlay ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        {autoPlay ? "Pause autoplay" : "Autoplay deck"}
      </button>
    </div>
  );
}
