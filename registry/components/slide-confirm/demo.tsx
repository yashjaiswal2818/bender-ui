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
    <div className="dark flex w-full items-center justify-center px-4 py-8">
      <div
        className="relative isolate flex w-full max-w-[560px] flex-col items-center gap-7 overflow-hidden rounded-[28px] px-6 pb-10 pt-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_0_1px_rgba(0,0,0,0.5),0_30px_80px_-24px_rgba(0,0,0,0.8)] justify-center"
        style={{ background: "radial-gradient(90% 70% at 50% 0%, rgba(79,124,255,0.30), transparent 70%), linear-gradient(180deg, #16295e, #070d22)" }}
      >
        {/* Film grain keeps the colour from looking flat */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-[0.18] mix-blend-overlay" style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")" }} />
        <header className="w-full text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "rgba(79,124,255,0.85)" }}>Irreversible actions</p>
          <h3 className="mt-1.5 font-display text-[20px] font-semibold tracking-[-0.025em] text-white">Slide when you mean it</h3>
        </header>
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
          className="inline-flex items-center rounded-full bg-black/25 p-1 ring-1 ring-white/10 backdrop-blur"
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
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                  active
                    ? "bg-white text-zinc-900 shadow-[0_2px_10px_rgba(0,0,0,0.3)]"
                    : "text-white/65 hover:text-white"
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
