"use client";

import React, { useState } from "react";
import { Bug, MessageSquare, Share2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { MorphPopover } from "./morph-popover";

const PRESETS = [
  {
    id: "feedback",
    name: "Feedback",
    triggerLabel: "Send feedback",
    placeholder: "What could feel smoother on this page?",
    submitLabel: "Send note",
    successLabel: "Feedback sent",
    icon: MessageSquare,
  },
  {
    id: "issue",
    name: "Bug report",
    triggerLabel: "Report an issue",
    placeholder: "Describe what happened and where…",
    submitLabel: "File issue",
    successLabel: "Issue logged",
    icon: Bug,
  },
  {
    id: "note",
    name: "Quick note",
    triggerLabel: "Leave a comment",
    placeholder: "Add context for the team…",
    submitLabel: "Post comment",
    successLabel: "Comment posted",
    icon: Share2,
  },
] as const;

export default function MorphPopoverDemo() {
  const [presetId, setPresetId] = useState<string>("feedback");
  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];
  const Icon = preset.icon;

  return (
    <div className="dark flex flex-col items-center justify-center gap-6 px-4 py-6 sm:px-8">
      <MorphPopover
        key={preset.id}
        defaultOpen
        triggerLabel={preset.triggerLabel}
        placeholder={preset.placeholder}
        submitLabel={preset.submitLabel}
        successLabel={preset.successLabel}
        icon={<Icon className="h-3.5 w-3.5" />}
      />

      <div
        role="group"
        aria-label="Popover preset"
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
            {item.name}
          </button>
        ))}
      </div>
    </div>
  );
}
