"use client";

import React, { useState } from "react";
import { Check, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { TagInput, type TagSuggestion } from "./tag-input";

const face = (initials: string, bg: string) => (
  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white" style={{ background: bg }}>
    {initials}
  </span>
);

const TEAM: TagSuggestion[] = [
  { value: "maya@northbeam.io", label: "Maya Chen", icon: face("MC", "#b7791f") },
  { value: "daniel@northbeam.io", label: "Daniel Kim", icon: face("DK", "#2f6f4f") },
  { value: "rosa@northbeam.io", label: "Rosa Silva", icon: face("RS", "#b4412c") },
  { value: "tom@northbeam.io", label: "Tom Adeyemi", icon: face("TA", "#2f5fd0") },
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function TagInputDemo() {
  const [dark, setDark] = useState(false);
  const [emails, setEmails] = useState<string[]>(["maya@northbeam.io", "daniel@northbeam"]);
  const [role, setRole] = useState<"Member" | "Admin">("Member");
  const [sent, setSent] = useState(false);
  const valid = emails.filter((e) => EMAIL.test(e));
  const blocked = valid.length !== emails.length || emails.length === 0;

  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div className="relative w-full max-w-[480px] rounded-[22px] bg-[#f6f5f2] p-6 shadow-[0_0_0_1px_rgba(28,25,23,0.07)] dark:bg-[#0f0f0e] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.07)]">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-stone-900 dark:text-stone-50">Invite to Northbeam</h3>
            <p className="mt-0.5 text-[12.5px] text-stone-500 dark:text-stone-400">Paste a list or press Enter after each email.</p>
          </div>
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            aria-label={dark ? "Light mode" : "Dark mode"}
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-stone-500 transition-colors hover:bg-black/5 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        <TagInput
          className="mt-5"
          value={emails}
          onChange={(v) => {
            setEmails(v);
            setSent(false);
          }}
          suggestions={TEAM}
          normalize={(s) => s.trim().toLowerCase()}
          validate={(t) => (EMAIL.test(t) ? null : `"${t}" is not a complete email address.`)}
          max={10}
          placeholder="name@company.com"
        />

        <div className="mt-5 flex items-center justify-between gap-3">
          <div role="radiogroup" aria-label="Role" className="flex rounded-lg bg-stone-900/[0.05] p-0.5 dark:bg-white/[0.06]">
            {(["Member", "Admin"] as const).map((r) => (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={role === r}
                onClick={() => setRole(r)}
                className={cn(
                  "h-8 cursor-pointer rounded-md px-3 text-[12.5px] font-medium transition-colors",
                  role === r ? "bg-white text-stone-900 shadow-[0_1px_2px_rgba(28,25,23,0.1)] dark:bg-stone-800 dark:text-stone-100" : "text-stone-500",
                )}
              >
                {r}
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={blocked}
            onClick={() => setSent(true)}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-stone-900 px-4 text-[13px] font-semibold text-white transition-[opacity,transform] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-35 dark:bg-stone-50 dark:text-stone-900"
          >
            {sent ? (
              <>
                <Check className="h-4 w-4" /> Invites sent
              </>
            ) : (
              `Send ${valid.length || ""} invite${valid.length === 1 ? "" : "s"}`
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
