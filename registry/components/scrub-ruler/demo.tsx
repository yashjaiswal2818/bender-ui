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
    <div className="dark flex w-full items-center justify-center px-4 py-8">
      <div
        className="relative isolate flex w-full max-w-[560px] flex-col items-center gap-7 overflow-hidden rounded-[28px] px-6 pb-10 pt-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_0_1px_rgba(0,0,0,0.5),0_30px_80px_-24px_rgba(0,0,0,0.8)] justify-center"
        style={{ background: "radial-gradient(90% 70% at 50% 0%, rgba(45,224,200,0.30), transparent 70%), linear-gradient(180deg, #0a403b, #031413)" }}
      >
        {/* Film grain keeps the colour from looking flat */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-[0.18] mix-blend-overlay" style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")" }} />
        <header className="w-full text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "rgba(45,224,200,0.85)" }}>Fine control</p>
          <h3 className="mt-1.5 font-display text-[20px] font-semibold tracking-[-0.025em] text-white">Precise to the tick</h3>
        </header>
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
        className="inline-flex items-center rounded-full bg-black/25 p-1 ring-1 ring-white/10 backdrop-blur"
      >
        {PRESETS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setPresetId(item.id)}
            className={cn(
              "cursor-pointer rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors",
              presetId === item.id
                ? "bg-white text-zinc-900 shadow-[0_2px_10px_rgba(0,0,0,0.3)]"
                : "text-white/65 hover:text-white"
            )}
          >
            {item.title}
          </button>
        ))}
      </div>
      </div>
    </div>
  );
}
