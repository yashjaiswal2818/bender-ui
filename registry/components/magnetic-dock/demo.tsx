"use client";

import React, { useMemo, useState } from "react";
import {
  Compass,
  Folder,
  Home,
  Inbox,
  Search,
  Settings,
  Terminal,
  Volume2,
  VolumeX,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { MagneticDock, type MagneticDockItem } from "./magnetic-dock";

const MAGNIFICATION_LEVELS = [
  { id: "subtle", label: "Subtle", value: 56 },
  { id: "standard", label: "Standard", value: 68 },
  { id: "dramatic", label: "Dramatic", value: 82 },
] as const;

export default function MagneticDockDemo() {
  const [activeId, setActiveId] = useState("home");
  const [magId, setMagId] = useState<(typeof MAGNIFICATION_LEVELS)[number]["id"]>("standard");
  const [sound, setSound] = useState(true);

  const items = useMemo<MagneticDockItem[]>(
    () => [
      { id: "home", label: "Home", icon: <Home className="h-[18px] w-[18px]" /> },
      { id: "search", label: "Search", icon: <Search className="h-[18px] w-[18px]" /> },
      { id: "inbox", label: "Inbox", icon: <Inbox className="h-[18px] w-[18px]" />, badge: 4 },
      { id: "explore", label: "Explore", icon: <Compass className="h-[18px] w-[18px]" /> },
      { id: "projects", label: "Projects", icon: <Folder className="h-[18px] w-[18px]" /> },
      { id: "terminal", label: "Console", icon: <Terminal className="h-[18px] w-[18px]" /> },
      { id: "settings", label: "Settings", icon: <Settings className="h-[18px] w-[18px]" /> },
    ],
    []
  );

  const activeItem = items.find((i) => i.id === activeId) ?? items[0];
  const magLevel =
    MAGNIFICATION_LEVELS.find((m) => m.id === magId) ?? MAGNIFICATION_LEVELS[1];

  return (
    <div className="dark flex flex-col items-center justify-center gap-8 px-4 py-10 sm:px-8">
      <div className="text-center">
        <div className="font-display text-lg font-semibold tracking-tight text-ink">
          {activeItem.label}
        </div>
        <p className="mt-0.5 text-[12.5px] text-ink-3">
          Glide across the dock or use arrow keys
        </p>
      </div>

      <div className="flex min-h-[108px] items-end justify-center pt-6">
        <MagneticDock
          items={items}
          activeId={activeId}
          onSelect={setActiveId}
          magnification={magLevel.value}
          sound={sound}
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <div
          role="group"
          aria-label="Magnification level"
          className="inline-flex items-center rounded-xl border border-line bg-tile p-1"
        >
          {MAGNIFICATION_LEVELS.map((level) => (
            <button
              key={level.id}
              type="button"
              onClick={() => setMagId(level.id)}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                magId === level.id
                  ? "bg-surface text-ink ring-1 ring-line-2"
                  : "text-ink-3 hover:text-ink"
              )}
            >
              {level.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          aria-label={sound ? "Mute dock sound" : "Enable dock sound"}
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
