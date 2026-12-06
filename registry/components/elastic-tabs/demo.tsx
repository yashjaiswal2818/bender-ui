"use client";

import React, { useMemo, useState } from "react";
import {
  Activity,
  GitBranch,
  LayoutGrid,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  ElasticTabs,
  type ElasticTabItem,
  type ElasticTabsFeel,
  type ElasticTabsVariant,
} from "./elastic-tabs";

const FEELS: readonly { id: ElasticTabsFeel; label: string }[] = [
  { id: "crisp", label: "Crisp" },
  { id: "bouncy", label: "Bouncy" },
  { id: "liquid", label: "Liquid" },
];

const VARIANTS: readonly { id: ElasticTabsVariant; label: string }[] = [
  { id: "pill", label: "Pill" },
  { id: "underline", label: "Underline" },
];

export default function ElasticTabsDemo() {
  const [active, setActive] = useState("overview");
  const [feel, setFeel] = useState<ElasticTabsFeel>("bouncy");
  const [variant, setVariant] = useState<ElasticTabsVariant>("pill");
  const [sound, setSound] = useState(true);

  const tabs = useMemo<ElasticTabItem[]>(
    () => [
      {
        id: "overview",
        label: "Overview",
        icon: <LayoutGrid className="h-3.5 w-3.5" />,
      },
      {
        id: "releases",
        label: "Releases",
        icon: <GitBranch className="h-3.5 w-3.5" />,
        badge: 12,
      },
      {
        id: "activity",
        label: "Activity",
        icon: <Activity className="h-3.5 w-3.5" />,
      },
      {
        id: "settings",
        label: "Settings",
        icon: <SlidersHorizontal className="h-3.5 w-3.5" />,
      },
    ],
    []
  );

  return (
    <div className="dark flex flex-col items-center justify-center gap-8 px-4 py-10 sm:px-8">
      <div className="flex min-h-[56px] w-full items-center justify-center overflow-x-auto py-1">
        <ElasticTabs
          tabs={tabs}
          value={active}
          onValueChange={setActive}
          feel={feel}
          variant={variant}
          sound={sound}
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <div
          role="group"
          aria-label="Spring feel"
          className="inline-flex items-center rounded-xl border border-line bg-tile p-1"
        >
          {FEELS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFeel(f.id)}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                feel === f.id
                  ? "bg-surface text-ink ring-1 ring-line-2"
                  : "text-ink-3 hover:text-ink"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div
          role="group"
          aria-label="Tab style"
          className="inline-flex items-center rounded-xl border border-line bg-tile p-1"
        >
          {VARIANTS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setVariant(v.id)}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                variant === v.id
                  ? "bg-surface text-ink ring-1 ring-line-2"
                  : "text-ink-3 hover:text-ink"
              )}
            >
              {v.label}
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
