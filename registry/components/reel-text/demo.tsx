"use client";

import React, { useState } from "react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { ReelText, type ReelTextPreset } from "./reel-text";

const PRESETS: readonly { id: ReelTextPreset; label: string }[] = [
  { id: "slot-reel", label: "Slot reel" },
  { id: "cipher", label: "Cipher" },
  { id: "elastic", label: "Elastic" },
];

export default function ReelTextDemo() {
  const [preset, setPreset] = useState<ReelTextPreset>("slot-reel");
  const [replayKey, setReplayKey] = useState(0);

  return (
    <div className="dark flex flex-col items-center justify-center gap-8 px-4 py-8 sm:px-8">
      <div className="max-w-[460px] text-center">
        <ReelText
          text="move over a word and its letters spin like reels, then stop one by one on the right letter"
          highlightWords={["right"]}
          preset={preset}
          replayKey={replayKey}
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <div
          role="group"
          aria-label="Reel preset"
          className="inline-flex items-center rounded-xl border border-line bg-tile p-1"
        >
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setPreset(p.id);
                setReplayKey((k) => k + 1);
              }}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                preset === p.id
                  ? "bg-surface text-ink ring-1 ring-line-2"
                  : "text-ink-3 hover:text-ink"
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setReplayKey((k) => k + 1)}
          className="inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-tile px-3 text-[12.5px] font-medium text-ink-2 transition-colors hover:text-ink"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Spin all
        </button>
      </div>
    </div>
  );
}
