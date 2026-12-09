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
    <div className="dark flex w-full items-center justify-center px-4 py-8">
      <div
        className="relative isolate flex w-full max-w-[560px] flex-col items-center gap-7 overflow-hidden rounded-[28px] px-6 pb-10 pt-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_0_1px_rgba(0,0,0,0.5),0_30px_80px_-24px_rgba(0,0,0,0.8)] justify-center"
        style={{ background: "radial-gradient(90% 70% at 50% 0%, rgba(255,95,162,0.30), transparent 70%), linear-gradient(180deg, #46122f, #14050f)" }}
      >
        {/* Film grain keeps the colour from looking flat */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-[0.18] mix-blend-overlay" style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")" }} />
        <header className="w-full text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "rgba(255,95,162,0.85)" }}>Workspace activity</p>
          <h3 className="mt-1.5 font-display text-[20px] font-semibold tracking-[-0.025em] text-white">Stacked, never scattered</h3>
        </header>
      <div className="flex min-h-[120px] w-full items-start justify-center">
        {toasts.length > 0 ? (
          <ToastStack toasts={toasts} onDismiss={dismiss} />
        ) : (
          <button
            type="button"
            onClick={() => setToasts(INITIAL_TOASTS)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black/25 px-4 ring-1 ring-white/10 backdrop-blur py-2 text-[13px] font-medium text-white/80 transition-colors hover:text-white"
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
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black/25 px-3.5 ring-1 ring-white/10 backdrop-blur py-1.5 text-[12.5px] font-medium text-white/80 transition-colors hover:text-white"
        >
          <Plus className="h-3.5 w-3.5" />
          Default
        </button>
        <button
          type="button"
          onClick={() => pushToast(1)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black/25 px-3.5 ring-1 ring-white/10 backdrop-blur py-1.5 text-[12.5px] font-medium text-white/80 transition-colors hover:text-white"
        >
          <Plus className="h-3.5 w-3.5 text-emerald-400" />
          Success
        </button>
        <button
          type="button"
          onClick={() => pushToast(2)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black/25 px-3.5 ring-1 ring-white/10 backdrop-blur py-1.5 text-[12.5px] font-medium text-white/80 transition-colors hover:text-white"
        >
          <Plus className="h-3.5 w-3.5 text-rose-400" />
          Error
        </button>
      </div>
      </div>
    </div>
  );
}
