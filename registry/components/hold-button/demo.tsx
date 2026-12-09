"use client";

import React, { useState } from "react";
import {
  Archive,
  CheckCircle2,
  KeyRound,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { HoldButton, type HoldButtonTone } from "./hold-button";

interface HoldPreset {
  id: string;
  name: string;
  label: string;
  holdingLabel: string;
  confirmedLabel: string;
  tone: HoldButtonTone;
  icon: React.ComponentType<{ className?: string }>;
}

const PRESETS: readonly HoldPreset[] = [
  {
    id: "delete",
    name: "Delete",
    label: "Hold to delete",
    holdingLabel: "Deleting…",
    confirmedLabel: "Deleted",
    tone: "destructive",
    icon: Trash2,
  },
  {
    id: "archive",
    name: "Archive",
    label: "Hold to archive",
    holdingLabel: "Archiving…",
    confirmedLabel: "Archived",
    tone: "default",
    icon: Archive,
  },
  {
    id: "confirm",
    name: "Approve",
    label: "Hold to approve",
    holdingLabel: "Approving…",
    confirmedLabel: "Approved",
    tone: "emerald",
    icon: CheckCircle2,
  },
  {
    id: "revoke",
    name: "Revoke",
    label: "Hold to revoke key",
    holdingLabel: "Revoking…",
    confirmedLabel: "Key revoked",
    tone: "amber",
    icon: KeyRound,
  },
] as const;

const DURATIONS = [
  { label: "0.8s", ms: 800 },
  { label: "1.2s", ms: 1200 },
  { label: "1.8s", ms: 1800 },
] as const;

export default function HoldButtonDemo() {
  const [presetId, setPresetId] = useState<string>("delete");
  const [duration, setDuration] = useState<number>(1200);
  const [sound, setSound] = useState<boolean>(true);
  const [runKey, setRunKey] = useState<number>(0);

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const Icon = preset.icon;

  const selectPreset = (id: string) => {
    setPresetId(id);
    setRunKey((k) => k + 1);
  };

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-8">
      <div
        className="relative isolate flex w-full max-w-[560px] flex-col items-center gap-7 overflow-hidden rounded-[28px] px-6 pb-10 pt-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_0_1px_rgba(0,0,0,0.5),0_30px_80px_-24px_rgba(0,0,0,0.8)] justify-center"
        style={{ background: "radial-gradient(90% 70% at 50% 0%, rgba(255,90,79,0.30), transparent 70%), linear-gradient(180deg, #4a1117, #170507)" }}
      >
        {/* Film grain keeps the colour from looking flat */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-[0.18] mix-blend-overlay" style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")" }} />
        <header className="w-full text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "rgba(255,90,79,0.85)" }}>Danger zone</p>
          <h3 className="mt-1.5 font-display text-[20px] font-semibold tracking-[-0.025em] text-white">Hold to make it count</h3>
        </header>
      <div className="flex min-h-[78px] items-center justify-center">
        <HoldButton
          key={`${preset.id}-${duration}-${runKey}`}
          label={preset.label}
          holdingLabel={preset.holdingLabel}
          confirmedLabel={preset.confirmedLabel}
          tone={preset.tone}
          duration={duration}
          sound={sound}
          allowReset
          icon={<Icon className="h-4 w-4" />}
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <div
          role="group"
          aria-label="Button tone"
          className="inline-flex items-center rounded-full bg-black/25 p-1 ring-1 ring-white/10 backdrop-blur"
        >
          {PRESETS.map((item) => {
            const active = item.id === preset.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectPreset(item.id)}
                className={cn(
                  "cursor-pointer rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                  active
                    ? "bg-white text-zinc-900 shadow-[0_2px_10px_rgba(0,0,0,0.3)]"
                    : "text-white/65 hover:text-white"
                )}
              >
                {item.name}
              </button>
            );
          })}
        </div>

        <div
          role="group"
          aria-label="Hold duration"
          className="inline-flex items-center rounded-full bg-black/25 p-1 ring-1 ring-white/10 backdrop-blur"
        >
          {DURATIONS.map((d) => (
            <button
              key={d.ms}
              type="button"
              onClick={() => {
                setDuration(d.ms);
                setRunKey((k) => k + 1);
              }}
              className={cn(
                "cursor-pointer rounded-full px-2.5 py-1.5 text-[12px] font-medium tabular-nums transition-colors",
                duration === d.ms
                  ? "bg-white text-zinc-900 shadow-[0_2px_10px_rgba(0,0,0,0.3)]"
                  : "text-white/65 hover:text-white"
              )}
            >
              {d.label}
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
