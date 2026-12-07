"use client";

import React, { useState } from "react";
import { Disc3, Phone, Radio, Timer } from "lucide-react";
import { cn } from "@/lib/utils";
import { DynamicIsland, type DynamicIslandMode } from "./dynamic-island";

const MODES: readonly {
  id: DynamicIslandMode;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "compact", label: "Idle", icon: Radio },
  { id: "timer", label: "Timer", icon: Timer },
  { id: "call", label: "Call", icon: Phone },
  { id: "player", label: "Player", icon: Disc3 },
];

export default function DynamicIslandDemo() {
  const [mode, setMode] = useState<DynamicIslandMode>("call");

  return (
    <div className="dark flex flex-col items-center justify-center gap-8 px-4 py-8 sm:px-8">
      <div className="flex min-h-[104px] items-center justify-center">
        <DynamicIsland mode={mode} onModeChange={setMode} />
      </div>

      <div
        role="group"
        aria-label="Island state"
        className="inline-flex flex-wrap items-center justify-center rounded-xl border border-line bg-tile p-1"
      >
        {MODES.map((item) => {
          const Icon = item.icon;
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                active
                  ? "bg-surface text-ink ring-1 ring-line-2"
                  : "text-ink-3 hover:text-ink"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
