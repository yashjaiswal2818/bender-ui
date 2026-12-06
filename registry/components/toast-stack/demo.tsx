"use client";

import React, { useRef, useState } from "react";
import { Plus, RotateCcw } from "lucide-react";
import { ToastStack, type ToastItem, type ToastTone } from "./toast-stack";

const INITIAL_TOASTS: ToastItem[] = [
  {
    id: "t-1",
    title: "Invoice #1042 paid",
    description: "Receipt sent to billing@acme.co",
    tone: "default",
  },
  {
    id: "t-2",
    title: "Domain verified",
    description: "ui.benderai.app is now active",
    tone: "success",
  },
  {
    id: "t-3",
    title: "Changes saved",
    description: "Updated 4 files in main branch",
    tone: "success",
  },
];

const TEMPLATES: readonly { title: string; description: string; tone: ToastTone }[] = [
  {
    title: "Copied to clipboard",
    description: "Share link ready to paste",
    tone: "default",
  },
  {
    title: "Release published",
    description: "Live across all edge regions",
    tone: "success",
  },
  {
    title: "Upload failed",
    description: "File exceeds the 10 MB limit",
    tone: "error",
  },
];

export default function ToastStackDemo() {
  const [toasts, setToasts] = useState<ToastItem[]>(INITIAL_TOASTS);
  const counterRef = useRef(4);

  const dismiss = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const pushToast = (index: number) => {
    const tpl = TEMPLATES[index];
    const id = `t-${counterRef.current++}`;
    setToasts((prev) => [
      ...prev,
      {
        id,
        title: tpl.title,
        description: tpl.description,
        tone: tpl.tone,
        action:
          tpl.tone === "error"
            ? { label: "Retry", onClick: () => dismiss(id) }
            : { label: "Undo", onClick: () => dismiss(id) },
      },
    ]);
  };

  return (
    <div className="dark flex flex-col items-center justify-center gap-7 px-4 py-10 sm:px-8">
      <div className="flex min-h-[120px] w-full items-start justify-center">
        {toasts.length > 0 ? (
          <ToastStack toasts={toasts} onDismiss={dismiss} />
        ) : (
          <button
            type="button"
            onClick={() => setToasts(INITIAL_TOASTS)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-tile px-3.5 py-2 text-[13px] font-medium text-ink-2 transition-colors hover:text-ink"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restore stack
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => pushToast(0)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-tile px-3 py-1.5 text-[12.5px] font-medium text-ink-2 transition-colors hover:text-ink"
        >
          <Plus className="h-3.5 w-3.5" />
          Default
        </button>
        <button
          type="button"
          onClick={() => pushToast(1)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-tile px-3 py-1.5 text-[12.5px] font-medium text-ink-2 transition-colors hover:text-ink"
        >
          <Plus className="h-3.5 w-3.5 text-emerald-400" />
          Success
        </button>
        <button
          type="button"
          onClick={() => pushToast(2)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-tile px-3 py-1.5 text-[12.5px] font-medium text-ink-2 transition-colors hover:text-ink"
        >
          <Plus className="h-3.5 w-3.5 text-rose-400" />
          Error
        </button>
      </div>
    </div>
  );
}
