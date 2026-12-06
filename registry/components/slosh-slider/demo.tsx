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
    <div className="dark flex flex-col items-center justify-center gap-8 px-4 py-10 sm:px-8">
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

        <button
          type="button"
          aria-label={sound ? "Mute sound" : "Enable sound"}
          aria-pressed={sound}
          onClick={() => setSound((s) => !s)}
          className="inline-flex h-[34px] cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-tile px-3 text-[12.5px] font-medium text-ink-2 transition-colors hover:text-ink"
        >
          {sound ? (
            <Volume2 className="h-3.5 w-3.5" />
          ) : (
            <VolumeX className="h-3.5 w-3.5 text-ink-3" />
          )}
          Sound
        </button>
      </div>
    </div>
  );
}
