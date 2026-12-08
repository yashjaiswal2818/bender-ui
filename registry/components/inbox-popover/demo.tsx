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
    <div className="dark flex min-h-[300px] w-full items-start justify-center px-4 py-4 sm:px-8">
      <InboxPopover defaultItems={MESSAGES} defaultOpen />
    </div>
  );
}
