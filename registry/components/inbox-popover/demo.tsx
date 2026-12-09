"use client";

import React from "react";
import { InboxPopover, type InboxMessage } from "./inbox-popover";

const MESSAGES: InboxMessage[] = [
  {
    id: "m-1",
    actor: "CM",
    title: "Claire approved PR #418",
    time: "2m ago",
    unread: true,
  },
  {
    id: "m-2",
    actor: "DP",
    title: "Devon commented on Billing flow",
    time: "19m ago",
    unread: true,
  },
  {
    id: "m-3",
    actor: "CI",
    title: "Production build #892 succeeded",
    time: "1h ago",
    unread: false,
  },
];

export default function InboxPopoverDemo() {
  return (
    <div className="dark flex w-full items-center justify-center px-4 py-8">
      <div
        className="relative isolate flex w-full max-w-[560px] flex-col items-center gap-7 overflow-hidden rounded-[28px] px-6 pb-10 pt-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_0_1px_rgba(0,0,0,0.5),0_30px_80px_-24px_rgba(0,0,0,0.8)] min-h-[420px] justify-start"
        style={{ background: "radial-gradient(90% 70% at 50% 0%, rgba(67,180,255,0.30), transparent 70%), linear-gradient(180deg, #0d3655, #04121d)" }}
      >
        {/* Film grain keeps the colour from looking flat */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-[0.18] mix-blend-overlay" style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")" }} />
        <header className="w-full text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "rgba(67,180,255,0.85)" }}>Notifications</p>
          <h3 className="mt-1.5 font-display text-[20px] font-semibold tracking-[-0.025em] text-white">Catch up in one glance</h3>
        </header>
      <InboxPopover defaultItems={MESSAGES} defaultOpen />
      </div>
    </div>
  );
}
