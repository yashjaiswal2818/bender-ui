"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { FolderPreview, type FolderTone } from "./folder-preview";

const TONES: readonly { id: FolderTone; label: string }[] = [
  { id: "cobalt", label: "Cobalt" },
  { id: "obsidian", label: "Obsidian" },
  { id: "amber", label: "Amber" },
  { id: "emerald", label: "Emerald" },
];

export default function FolderPreviewDemo() {
  const [tone, setTone] = useState<FolderTone>("cobalt");
  const [openedFile, setOpenedFile] = useState<string | null>(null);

  return (
    <div className="dark flex flex-col items-center justify-center gap-6 px-4 py-6 sm:px-8">
      <FolderPreview
        defaultOpen
        tone={tone}
        title="Press & Brand Kit"
        subtitle={openedFile ? `Selected ${openedFile}` : "3 files · 186 KB"}
        onFileSelect={(f) => setOpenedFile(f.name)}
      />

      <div
        role="group"
        aria-label="Folder color"
        className="inline-flex items-center rounded-xl border border-line bg-tile p-1"
      >
        {TONES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTone(t.id)}
            className={cn(
              "cursor-pointer rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors",
              tone === t.id
                ? "bg-surface text-ink ring-1 ring-line-2"
                : "text-ink-3 hover:text-ink"
            )}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}
