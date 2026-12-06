"use client";

import React, { useMemo, useState } from "react";
import {
  FileText,
  FolderPlus,
  Home,
  Link2,
  Settings,
} from "lucide-react";
import { CommandPalette, type CommandItem } from "./command-palette";

export default function CommandPaletteDemo() {
  const [lastAction, setLastAction] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const items = useMemo<CommandItem[]>(
    () => [
      {
        id: "new-project",
        label: "New project",
        group: "Actions",
        icon: <FolderPlus className="h-3.5 w-3.5" />,
        shortcut: ["N"],
        keywords: ["create", "workspace"],
      },
      {
        id: "copy-link",
        label: "Copy page URL",
        group: "Actions",
        icon: <Link2 className="h-3.5 w-3.5" />,
        shortcut: ["⌘", "C"],
        keywords: ["share", "clipboard"],
      },
      {
        id: "dashboard",
        label: "Go to Dashboard",
        group: "Navigation",
        icon: <Home className="h-3.5 w-3.5" />,
        shortcut: ["G", "H"],
      },
      {
        id: "docs",
        label: "Documentation",
        group: "Navigation",
        icon: <FileText className="h-3.5 w-3.5" />,
        shortcut: ["G", "D"],
      },
      {
        id: "settings",
        label: "Settings",
        group: "Navigation",
        icon: <Settings className="h-3.5 w-3.5" />,
        shortcut: ["⌘", ","],
      },
    ],
    []
  );

  return (
    <div className="dark flex flex-col items-center justify-center gap-4 px-2 py-2">
      <CommandPalette
        mode="inline"
        items={items}
        onCommand={(item) => setLastAction(item.label)}
      />

      <div className="flex flex-wrap items-center justify-center gap-3 text-[12px] text-ink-3">
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-line bg-tile px-2.5 py-1 font-medium text-ink-2 transition-colors hover:text-ink"
        >
          Open modal
          <kbd className="rounded border border-line-2 bg-surface px-1 py-0.5 font-mono text-[10px] text-ink-3">
            ⌘K
          </kbd>
        </button>

        {lastAction && (
          <span className="text-ink-2">
            Ran <strong className="font-medium text-ink">{lastAction}</strong>
          </span>
        )}
      </div>

      <CommandPalette
        mode="modal"
        open={modalOpen}
        onOpenChange={setModalOpen}
        items={items}
        onCommand={(item) => setLastAction(item.label)}
      />
    </div>
  );
}
