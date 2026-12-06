"use client";

import React, { useMemo, useState } from "react";
import {
  CreditCard,
  FileText,
  FolderPlus,
  Home,
  Link2,
  Settings,
  Users,
} from "lucide-react";
import { CommandPalette, type CommandItem } from "./command-palette";

export default function CommandPaletteDemo() {
  const [lastAction, setLastAction] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const items = useMemo<CommandItem[]>(
    () => [
      {
        id: "new-project",
        label: "Create new project",
        group: "Actions",
        icon: <FolderPlus className="h-4 w-4" />,
        shortcut: ["N"],
        keywords: ["add", "workspace"],
      },
      {
        id: "copy-link",
        label: "Copy page URL",
        group: "Actions",
        icon: <Link2 className="h-4 w-4" />,
        shortcut: ["⌘", "C"],
        keywords: ["share", "clipboard"],
      },
      {
        id: "dashboard",
        label: "Go to Dashboard",
        group: "Navigation",
        icon: <Home className="h-4 w-4" />,
        shortcut: ["G", "H"],
      },
      {
        id: "docs",
        label: "Open Documentation",
        group: "Navigation",
        icon: <FileText className="h-4 w-4" />,
        shortcut: ["G", "D"],
      },
      {
        id: "team",
        label: "Manage Team",
        group: "Workspace",
        icon: <Users className="h-4 w-4" />,
        keywords: ["members", "invite"],
      },
      {
        id: "billing",
        label: "Billing & Invoices",
        group: "Workspace",
        icon: <CreditCard className="h-4 w-4" />,
        keywords: ["plan", "card"],
      },
      {
        id: "settings",
        label: "Workspace Settings",
        group: "Workspace",
        icon: <Settings className="h-4 w-4" />,
        shortcut: ["⌘", ","],
      },
    ],
    []
  );

  return (
    <div className="dark flex flex-col items-center justify-center gap-5 px-4 py-8 sm:px-8">
      <CommandPalette
        mode="inline"
        items={items}
        onCommand={(item) => setLastAction(item.label)}
      />

      <div className="flex flex-wrap items-center justify-center gap-3 text-[12.5px] text-ink-3">
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-tile px-3 py-1.5 font-medium text-ink-2 transition-colors hover:text-ink"
        >
          Open as modal
          <kbd className="rounded border border-line-2 bg-surface px-1.5 py-0.5 font-mono text-[10.5px] text-ink-3">
            ⌘K
          </kbd>
        </button>

        {lastAction && (
          <span className="text-ink-2">
            Selected: <strong className="font-medium text-ink">{lastAction}</strong>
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
