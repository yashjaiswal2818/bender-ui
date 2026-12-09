"use client";

import React, { useState } from "react";
import { Sun, Users, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { SloshSlider } from "./slosh-slider";

type PresetId = "volume" | "brightness" | "seats";

interface SliderPreset {
  id: PresetId;
  title: string;
  label: string;
  min: number;
  max: number;
  step: number;
  initial: number;
  format: (v: number) => string;
  icon: React.ComponentType<{ className?: string }>;
}

const PRESETS: readonly SliderPreset[] = [
  {
    id: "volume",
    title: "Volume",
    label: "Output volume",
    min: 0,
    max: 100,
    step: 1,
    initial: 64,
    format: (v) => `${v}%`,
    icon: Volume2,
  },
  {
    id: "brightness",
    title: "Brightness",
    label: "Display brightness",
    min: 0,
    max: 100,
    step: 1,
    initial: 78,
    format: (v) => `${v}%`,
    icon: Sun,
  },
  {
    id: "seats",
    title: "Seats",
    label: "Team seats",
    min: 1,
    max: 50,
    step: 1,
    initial: 14,
    format: (v) => `${v} seats`,
    icon: Users,
  },
] as const;

export default function SloshSliderDemo() {
  const [presetId, setPresetId] = useState<PresetId>("volume");
  const [sound, setSound] = useState(true);
  const [values, setValues] = useState<Record<PresetId, number>>({
    volume: 64,
    brightness: 78,
    seats: 14,
  });

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const Icon = preset.icon;

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-8">
      <div
        className="relative isolate flex w-full max-w-[560px] flex-col items-center gap-7 overflow-hidden rounded-[28px] px-6 pb-10 pt-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_0_1px_rgba(0,0,0,0.5),0_30px_80px_-24px_rgba(0,0,0,0.8)] justify-center"
        style={{ background: "radial-gradient(90% 70% at 50% 0%, rgba(245,181,61,0.30), transparent 70%), linear-gradient(180deg, #463409, #140e02)" }}
      >
        {/* Film grain keeps the colour from looking flat */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-[0.18] mix-blend-overlay" style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")" }} />
        <header className="w-full text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "rgba(245,181,61,0.85)" }}>Settings</p>
          <h3 className="mt-1.5 font-display text-[20px] font-semibold tracking-[-0.025em] text-white">Pull past the edge and feel it give</h3>
        </header>
      <div className="flex min-h-[82px] w-full items-center justify-center pt-4">
        <SloshSlider
          key={preset.id}
          label={preset.label}
          min={preset.min}
          max={preset.max}
          step={preset.step}
          value={values[preset.id]}
          onValueChange={(next) =>
            setValues((prev) => ({ ...prev, [preset.id]: next }))
          }
          formatValue={preset.format}
          sound={sound}
          icon={<Icon className="h-4 w-4" />}
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <div
          role="group"
          aria-label="Slider preset"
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

        <button
          type="button"
          aria-label={sound ? "Mute sound" : "Enable sound"}
          aria-pressed={sound}
          onClick={() => setSound((s) => !s)}
          className="inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-full bg-black/25 px-3.5 ring-1 ring-white/10 backdrop-blur text-[12.5px] font-medium text-white/80 transition-colors hover:text-white"
        >
          {sound ? (
            <Volume2 className="h-3.5 w-3.5" />
          ) : (
            <VolumeX className="h-3.5 w-3.5 text-white/60" />
          )}
          Sound
        </button>
      </div>
      </div>
    </div>
  );
}
