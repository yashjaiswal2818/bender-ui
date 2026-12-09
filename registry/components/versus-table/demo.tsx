"use client";

import React, { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { VersusTable, type VersusGroup } from "./versus-table";

// Made-up competitors for the demo.
const GROUPS: VersusGroup[] = [
  {
    label: "Planning",
    rows: [
      { label: "Issues, projects and cycles", us: true, them: { trackly: true, sheets: "partial", boardly: true } },
      { label: "Roadmaps", hint: "Timeline across teams", us: true, them: { trackly: "partial", sheets: false, boardly: true } },
      { label: "Docs next to the work", us: true, them: { trackly: false, sheets: true, boardly: false } },
    ],
  },
  {
    label: "Automation",
    rows: [
      { label: "Workflow rules", us: "Unlimited", them: { trackly: "25 / month", sheets: false, boardly: "100 / month" } },
      { label: "Git and deploy sync", us: true, them: { trackly: true, sheets: false, boardly: "partial" } },
      { label: "AI triage", hint: "Labels, owners and duplicates", us: true, them: { trackly: false, sheets: false, boardly: "partial" } },
    ],
  },
  {
    label: "Security and admin",
    rows: [
      { label: "SSO and SCIM", us: true, them: { trackly: "Enterprise only", sheets: true, boardly: "Enterprise only" } },
      { label: "Audit log", us: "Forever", them: { trackly: "90 days", sheets: "30 days", boardly: "1 year" } },
      { label: "EU data residency", us: true, them: { trackly: false, sheets: true, boardly: false } },
    ],
  },
];

export default function VersusTableDemo() {
  const [dark, setDark] = useState(false);
  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div className={cn("w-full max-w-[760px] rounded-[26px] p-6 transition-colors", dark ? "bg-stone-900" : "bg-[#f4f3ef]")}>
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <h3 className="font-display text-[24px] font-semibold tracking-[-0.03em] text-stone-900 dark:text-stone-50">Why teams switch to Northbeam</h3>
            <p className="mt-1 text-[13.5px] text-stone-500">An honest look, feature by feature.</p>
          </div>
          <button type="button" onClick={() => setDark((d) => !d)} aria-label={dark ? "Light mode" : "Dark mode"} className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-lg text-stone-500 transition-colors hover:bg-black/5 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100">
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
        <VersusTable
          product={{ name: "Northbeam", logo: <span className="grid h-5 w-5 place-items-center rounded-md bg-[#2f5fd0] text-[10px] font-bold text-white">N</span> }}
          competitors={[
            { id: "trackly", name: "Trackly" },
            { id: "sheets", name: "Sheetwise" },
            { id: "boardly", name: "Boardly" },
          ]}
          groups={GROUPS}
          cta={{ label: "Switch in a day", href: "#" }}
        />
      </div>
    </div>
  );
}
