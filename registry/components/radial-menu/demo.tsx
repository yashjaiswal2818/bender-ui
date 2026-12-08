"use client";

import React, { useMemo, useState } from "react";
import {
  Bookmark,
  Copy,
  Crop,
  Download,
  Pencil,
  Share2,
} from "lucide-react";
import { RadialMenu, type RadialMenuItem } from "./radial-menu";

export default function RadialMenuDemo() {
  const [picked, setPicked] = useState<string | null>(null);

  const items = useMemo<RadialMenuItem[]>(
    () => [
      { id: "edit", label: "Edit", icon: <Pencil className="h-4 w-4" /> },
      { id: "crop", label: "Crop", icon: <Crop className="h-4 w-4" /> },
      { id: "copy", label: "Duplicate", icon: <Copy className="h-4 w-4" /> },
      { id: "save", label: "Bookmark", icon: <Bookmark className="h-4 w-4" /> },
      { id: "share", label: "Share", icon: <Share2 className="h-4 w-4" /> },
      { id: "export", label: "Export", icon: <Download className="h-4 w-4" /> },
    ],
    []
  );

  return (
    <div className="dark flex flex-col items-center justify-center gap-5 px-4 py-6 sm:px-8">
      <RadialMenu
        items={items}
        defaultOpen
        onSelect={(item) => setPicked(item.label)}
      />

      <p className="h-5 text-[12.5px] text-ink-3">
        {picked ? (
          <>
            Action: <strong className="font-medium text-ink">{picked}</strong>
          </>
        ) : (
          "Click the center button to collapse, or pick a node"
        )}
      </p>
    </div>
  );
}
