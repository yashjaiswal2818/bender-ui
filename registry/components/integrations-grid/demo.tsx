"use client";

import React, { useState } from "react";
import { BarChart3, Bell, Calendar, Cloud, CreditCard, FileText, GitBranch, Inbox, LifeBuoy, MessageSquare, Moon, Sun, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { IntegrationsGrid, type Integration } from "./integrations-grid";

// Made-up apps for the demo. Swap in real marks for your product.
const ITEMS: Integration[] = [
  { id: "chatter", name: "Chatter", category: "Communication", description: "Post updates to channels and create issues from any message.", icon: <MessageSquare />, color: "#5b4b8a", connected: true, tag: "Popular" },
  { id: "gitlane", name: "Gitlane", category: "Engineering", description: "Link branches and pull requests; close issues on merge.", icon: <GitBranch />, color: "#2b2b2b", connected: true },
  { id: "ledgerly", name: "Ledgerly", category: "Finance", description: "Sync invoices and flag failed payments for follow-up.", icon: <CreditCard />, color: "#2f6f4f" },
  { id: "calmly", name: "Calmly", category: "Productivity", description: "Turn meetings into agendas and action items automatically.", icon: <Calendar />, color: "#b7791f" },
  { id: "deskhelp", name: "Deskhelp", category: "Support", description: "Escalate tickets to engineering with full context attached.", icon: <LifeBuoy />, color: "#b4412c", tag: "New" },
  { id: "pagewise", name: "Pagewise", category: "Productivity", description: "Embed live issues and roadmaps inside your docs.", icon: <FileText />, color: "#3f5f8f" },
  { id: "skyhost", name: "Skyhost", category: "Engineering", description: "See deploy status on every issue and roll back from one place.", icon: <Cloud />, color: "#1f7a8c" },
  { id: "metricly", name: "Metricly", category: "Analytics", description: "Attach funnels and charts to the work that moved them.", icon: <BarChart3 />, color: "#7c5a2e" },
  { id: "pingr", name: "Pingr", category: "Communication", description: "Page the on-call owner when a priority issue opens.", icon: <Bell />, color: "#8a3b5b", tag: "Beta" },
  { id: "mailbox", name: "Mailbox", category: "Support", description: "Forward customer emails straight into triage.", icon: <Inbox />, color: "#4a6b3d" },
  { id: "flowkit", name: "Flowkit", category: "Productivity", description: "Run multi-step automations across 400 apps.", icon: <Zap />, color: "#c2410c" },
];

export default function IntegrationsGridDemo() {
  const [dark, setDark] = useState(false);
  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div className={cn("w-full max-w-[940px] rounded-[26px] p-6 transition-colors", dark ? "bg-stone-900" : "bg-[#f4f3ef]")}>
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-[24px] font-semibold tracking-[-0.03em] text-stone-900 dark:text-stone-50">Integrations</h3>
            <p className="mt-1 text-[13.5px] text-stone-500">Bring the tools you already use. Connect in one click.</p>
          </div>
          <button type="button" onClick={() => setDark((d) => !d)} aria-label={dark ? "Light mode" : "Dark mode"} className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-lg text-stone-500 transition-colors hover:bg-black/5 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100">
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
        <IntegrationsGrid items={ITEMS} onToggle={() => new Promise<void>((r) => setTimeout(r, 700))} />
      </div>
    </div>
  );
}
