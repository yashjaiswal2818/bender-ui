"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { MentionInput, renderMentions, type MentionUser } from "./mention-input";

const face = (initials: string, bg: string) => (
  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white" style={{ background: bg }}>
    {initials}
  </span>
);

const PEOPLE: MentionUser[] = [
  { id: "mc", name: "Maya Chen", detail: "Design lead", avatar: face("MC", "#b7791f") },
  { id: "dk", name: "Daniel Kim", detail: "Frontend", avatar: face("DK", "#2f6f4f") },
  { id: "rs", name: "Rosa Silva", detail: "Product", avatar: face("RS", "#b4412c") },
  { id: "ta", name: "Tom Adeyemi", detail: "Backend", avatar: face("TA", "#2f5fd0") },
  { id: "al", name: "Ana Lima", detail: "Research", avatar: face("AL", "#7c6a4f") },
];

type Comment = { id: number; who: MentionUser; text: string; time: string };

export default function MentionInputDemo() {
  const [dark, setDark] = useState(false);
  const [text, setText] = useState("");
  const [comments, setComments] = useState<Comment[]>([
    { id: 1, who: PEOPLE[2], text: "First pass of the onboarding flow is up. @Maya Chen can you check the empty states?", time: "2h" },
  ]);
  const post = () => {
    if (!text.trim()) return;
    setComments((c) => [...c, { id: Date.now(), who: { id: "yj", name: "You", avatar: face("YJ", "#57534e") }, text: text.trim(), time: "now" }]);
    setText("");
  };

  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div className="relative w-full max-w-[520px] rounded-[22px] bg-[#f6f5f2] p-5 shadow-[0_0_0_1px_rgba(28,25,23,0.07)] dark:bg-[#0f0f0e] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.07)]">
        <div className="mb-4 flex items-center justify-between">
          <p className="text-[13px] font-semibold text-stone-800 dark:text-stone-200">
            Onboarding v2 <span className="ml-1 font-normal text-stone-400">Comments</span>
          </p>
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            aria-label={dark ? "Light mode" : "Dark mode"}
            className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg text-stone-500 transition-colors hover:bg-black/5 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100"
          >
            {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>
        </div>

        <ul className="mb-4 space-y-3.5">
          <AnimatePresence initial={false}>
            {comments.map((c) => (
              <motion.li key={c.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex gap-2.5">
                {c.who.avatar}
                <div className="min-w-0">
                  <p className="text-[12.5px]">
                    <span className="font-semibold text-stone-900 dark:text-stone-100">{c.who.name}</span>
                    <span className="ml-1.5 text-stone-400">{c.time}</span>
                  </p>
                  <p className="mt-0.5 whitespace-pre-wrap text-[13.5px] leading-relaxed text-stone-700 dark:text-stone-300">
                    {renderMentions(c.text, PEOPLE, (u, label, k) => (
                      <span key={k} className="rounded-[4px] bg-[#2f5fd0]/10 px-0.5 font-medium text-[#2f5fd0] dark:bg-blue-400/10 dark:text-blue-300">
                        {label}
                      </span>
                    ))}
                  </p>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        <div className="relative">
          <MentionInput users={PEOPLE} value={text} onChange={setText} onSubmit={post} placeholder="Reply… type @ to mention someone" />
          <div className="mt-2 flex items-center justify-between">
            <span className="text-[11.5px] text-stone-400">
              <kbd className="font-sans">⌘</kbd> Enter to send
            </span>
            <button
              type="button"
              onClick={post}
              disabled={!text.trim()}
              aria-label="Send"
              className="grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-stone-900 text-white transition-[opacity,transform] active:scale-95 disabled:cursor-not-allowed disabled:opacity-30 dark:bg-stone-50 dark:text-stone-900"
            >
              <ArrowUp className="h-4 w-4" strokeWidth={2.4} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
