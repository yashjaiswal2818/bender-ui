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
        style={{ background: "radial-gradient(70% 55% at 50% 0%, rgba(67,180,255,0.09), transparent 70%), linear-gradient(180deg, #1b1b1e, #121214)" }}
      >
        <header className="w-full text-center">
          <h3 className="font-display text-[20px] font-semibold tracking-[-0.025em] text-white">Catch up in one glance</h3>
        </header>
      <InboxPopover defaultItems={MESSAGES} defaultOpen />
      </div>
    </div>
  );
}
