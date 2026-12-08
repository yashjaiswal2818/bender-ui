"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { ScrubRuler } from "./scrub-ruler";

type RulerPresetId = "rotation" | "exposure" | "tempo";

const PRESETS: readonly {
  id: RulerPresetId;
  title: string;
  label: string;
  min: number;
  max: number;
  step: number;
  initial: number;
  format: (v: number) => string;
}[] = [
  {
    id: "rotation",
    title: "Rotation",
    label: "Canvas angle",
    min: -45,
    max: 45,
    step: 1,
    initial: 0,
    format: (v) => `${v > 0 ? "+" : ""}${v}°`,
  },
  {
    id: "exposure",
    title: "Exposure",
    label: "Exposure compensation",
    min: -2,
    max: 2,
    step: 0.1,
    initial: 0.4,
    format: (v) => `${v > 0 ? "+" : ""}${v.toFixed(1)} EV`,
  },
  {
    id: "tempo",
    title: "Tempo",
    label: "Playback tempo",
    min: 60,
    max: 180,
    step: 2,
    initial: 120,
    format: (v) => `${v} BPM`,
  },
];

export default function ScrubRulerDemo() {
  const [presetId, setPresetId] = useState<RulerPresetId>("rotation");
  const [values, setValues] = useState<Record<RulerPresetId, number>>({
    rotation: 0,
    exposure: 0.4,
    tempo: 120,
  });

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];

  return (
    <div className="dark flex flex-col items-center justify-center gap-7 px-4 py-8 sm:px-8">
      <ScrubRuler
        key={preset.id}
        label={preset.label}
        min={preset.min}
        max={preset.max}
        step={preset.step}
        defaultValue={preset.initial}
        value={values[preset.id]}
        onValueChange={(v) =>
          setValues((prev) => ({ ...prev, [preset.id]: v }))
        }
        formatValue={preset.format}
      />

      <div
        role="group"
        aria-label="Ruler preset"
        className="inline-flex items-center rounded-xl border border-line bg-tile p-1"
      >
        {PRESETS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setPresetId(item.id)}
            className={cn(
              "cursor-pointer rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors",
              presetId === item.id
                ? "bg-surface text-ink ring-1 ring-line-2"
                : "text-ink-3 hover:text-ink"
            )}
          >
            {item.title}
          </button>
        ))}
      </div>
    </div>
  );
}
