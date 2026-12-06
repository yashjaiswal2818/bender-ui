"use client";

import React, { useState } from "react";
import { Send, Trash2, Upload, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { SlideConfirm, type SlideConfirmTone } from "./slide-confirm";

interface ActionPreset {
  id: string;
  title: string;
  label: string;
  releaseLabel: string;
  loadingLabel: string;
  confirmedLabel: string;
  tone: SlideConfirmTone;
  icon: React.ComponentType<{ className?: string }>;
}

const PRESETS: readonly ActionPreset[] = [
  {
    id: "publish",
    title: "Publish",
    label: "Slide to publish",
    releaseLabel: "Release to publish",
    loadingLabel: "Publishing…",
    confirmedLabel: "Published",
    tone: "default",
    icon: Upload,
  },
  {
    id: "delete",
    title: "Delete",
    label: "Slide to delete project",
    releaseLabel: "Release to delete",
    loadingLabel: "Deleting…",
    confirmedLabel: "Project deleted",
    tone: "destructive",
    icon: Trash2,
  },
  {
    id: "transfer",
    title: "Transfer",
    label: "Slide to send $240",
    releaseLabel: "Release to send",
    loadingLabel: "Sending…",
    confirmedLabel: "Transfer sent",
    tone: "emerald",
    icon: Send,
  },
] as const;

export default function SlideConfirmDemo() {
  const [presetId, setPresetId] = useState<string>("publish");
  const [sound, setSound] = useState(true);
  const [runKey, setRunKey] = useState(0);

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];

  const handleSwitch = (id: string) => {
    setPresetId(id);
    setRunKey((k) => k + 1);
  };

  return (
    <div className="dark flex flex-col items-center justify-center gap-8 px-4 py-10 sm:px-8">
      <div className="flex min-h-[88px] w-full items-center justify-center">
        <SlideConfirm
          key={`${preset.id}-${runKey}`}
          label={preset.label}
          releaseLabel={preset.releaseLabel}
          loadingLabel={preset.loadingLabel}
          confirmedLabel={preset.confirmedLabel}
          tone={preset.tone}
          sound={sound}
          allowReset
          onConfirm={() => new Promise((r) => setTimeout(r, 650))}
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <div
          role="group"
          aria-label="Action preset"
          className="inline-flex items-center rounded-xl border border-line bg-tile p-1"
        >
          {PRESETS.map((item) => {
            const Icon = item.icon;
            const active = item.id === preset.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSwitch(item.id)}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                  active
                    ? "bg-surface text-ink ring-1 ring-line-2"
                    : "text-ink-3 hover:text-ink"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.title}
              </button>
            );
          })}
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
