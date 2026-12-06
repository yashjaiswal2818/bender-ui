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
    <div className="dark flex flex-col items-center justify-center gap-8 px-4 py-10 sm:px-8">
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
          className="inline-flex items-center rounded-xl border border-line bg-tile p-1"
        >
          {PRESETS.map((item) => {
            const active = item.id === preset.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectPreset(item.id)}
                className={cn(
                  "cursor-pointer rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                  active
                    ? "bg-surface text-ink ring-1 ring-line-2"
                    : "text-ink-3 hover:text-ink"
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
          className="inline-flex items-center rounded-xl border border-line bg-tile p-1"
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
                "cursor-pointer rounded-lg px-2.5 py-1.5 text-[12px] font-medium tabular-nums transition-colors",
                duration === d.ms
                  ? "bg-surface text-ink ring-1 ring-line-2"
                  : "text-ink-3 hover:text-ink"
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
