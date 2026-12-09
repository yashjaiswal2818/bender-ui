"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BarChart3, BookOpen, CircleDot, FolderKanban, Home, Inbox, Layers, Moon, Settings, Sun, Users, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppSidebar, type SidebarSection } from "./app-sidebar";

const SECTIONS: SidebarSection[] = [
  {
    id: "main",
    items: [
      { id: "home", label: "Home", icon: <Home /> },
      { id: "inbox", label: "Inbox", icon: <Inbox />, badge: 4 },
      { id: "issues", label: "My issues", icon: <CircleDot />, badge: 12 },
    ],
  },
  {
    id: "workspace",
    label: "Workspace",
    items: [
      {
        id: "projects",
        label: "Projects",
        icon: <FolderKanban />,
        children: [
          { id: "p-launch", label: "Q1 launch" },
          { id: "p-billing", label: "Billing v2" },
          { id: "p-mobile", label: "Mobile app" },
        ],
      },
      { id: "cycles", label: "Cycles", icon: <Layers /> },
      { id: "insights", label: "Insights", icon: <BarChart3 /> },
      { id: "automations", label: "Automations", icon: <Zap />, badge: "New" },
    ],
  },
  {
    id: "org",
    label: "Organisation",
    items: [
      { id: "members", label: "Members", icon: <Users /> },
      { id: "docs", label: "Handbook", icon: <BookOpen /> },
      { id: "settings", label: "Settings", icon: <Settings /> },
    ],
  },
];

const TITLES: Record<string, string> = {
  home: "Good morning, Mira", inbox: "Inbox", issues: "My issues", "p-launch": "Q1 launch", "p-billing": "Billing v2", "p-mobile": "Mobile app",
  cycles: "Cycles", insights: "Insights", automations: "Automations", members: "Members", docs: "Handbook", settings: "Settings",
};

export default function AppSidebarDemo() {
  const [active, setActive] = useState("p-launch");
  const [dark, setDark] = useState(false);

  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div className="flex h-[640px] w-full max-w-[900px] overflow-hidden rounded-[22px] bg-white shadow-[0_0_0_1px_rgba(28,25,23,0.08),0_30px_70px_-24px_rgba(28,25,23,0.35)] dark:bg-stone-950 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_30px_80px_-24px_rgba(0,0,0,0.85)]">
        <AppSidebar
          sections={SECTIONS}
          active={active}
          onNavigate={setActive}
          workspaces={[
            { id: "nb", name: "Northbeam", detail: "Business · 24 seats" },
            { id: "sb", name: "Smallbatch", detail: "Team · 6 seats" },
            { id: "pp", name: "Personal", detail: "Free" },
          ]}
          usage={{ label: "Storage", used: 38, total: 50, unit: "GB" }}
          user={{ name: "Mira Lindqvist", email: "mira@northbeam.app" }}
        />
        <main className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-14 items-center justify-between border-b border-stone-100 px-6 dark:border-white/[0.06]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.h3
                key={active}
                initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
                transition={{ type: "spring", bounce: 0, visualDuration: 0.3 }}
                className="text-[15px] font-semibold tracking-[-0.015em] text-stone-900 dark:text-stone-50"
              >
                {TITLES[active]}
              </motion.h3>
            </AnimatePresence>
            <button type="button" onClick={() => setDark((d) => !d)} aria-label={dark ? "Light mode" : "Dark mode"} className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100">
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </header>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ type: "spring", bounce: 0, visualDuration: 0.4 }}
              className="grid flex-1 grid-cols-3 content-start gap-3 p-6"
            >
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className={cn("rounded-xl bg-stone-50 p-4 ring-1 ring-stone-100 dark:bg-white/[0.02] dark:ring-white/[0.05]", i === 0 && "col-span-2", i === 3 && "row-span-2")}>
                  <div className="h-2 w-1/3 rounded-full bg-stone-200 dark:bg-white/[0.08]" />
                  <div className="mt-3 h-2 w-2/3 rounded-full bg-stone-100 dark:bg-white/[0.05]" />
                  <div className="mt-2 h-2 w-1/2 rounded-full bg-stone-100 dark:bg-white/[0.05]" />
                  {i === 0 && <div className="mt-4 h-16 rounded-lg bg-[linear-gradient(90deg,rgba(194,65,12,0.14),rgba(194,65,12,0.04))]" />}
                </div>
              ))}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
