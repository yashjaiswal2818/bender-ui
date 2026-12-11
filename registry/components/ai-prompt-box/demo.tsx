"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FileText, Moon, Sparkles, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { AiPromptBox, type PromptMessage } from "./ai-prompt-box";

const MODELS = [
  { id: "atlas-swift", label: "Atlas Swift", description: "Fast answers for everyday questions" },
  { id: "atlas-pro", label: "Atlas Pro", description: "Deeper reasoning for harder problems", badge: "Pro" },
  { id: "atlas-code", label: "Atlas Code", description: "Tuned for reading and writing code", badge: "New" },
];

const REPLIES: [RegExp, string][] = [
  [/email|write|draft/i, "Here's a short draft you can send as is:\n\nHi Priya, thanks for the walkthrough yesterday. The usage-based plan looks like the right fit for us. Could you send over the order form so we can get it signed this week?"],
  [/summar|tl;?dr/i, "Three things stand out. Revenue grew 12% week over week, driven mostly by the annual plan. Churn held flat at 1.8%. And trial-to-paid conversion dipped slightly after the onboarding change on Tuesday, which is worth a closer look."],
  [/code|function|bug|regex/i, "The bug is in the date comparison. You're comparing strings, so \"2026-9-10\" sorts after \"2026-10-01\". Parse both into Date objects first, or pad the month and day with zeros, and the ordering will be correct."],
];
const FALLBACK =
  "Good question. The short answer is that it depends on how often the data changes. If it updates more than once a minute, stream it; otherwise a cached request every few minutes is simpler, cheaper and easier to debug.";

type Msg = { id: number; role: "user" | "assistant"; text: string; files?: string[]; stopped?: boolean };

export default function AiPromptBoxDemo() {
  const [dark, setDark] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const stopRef = useRef<() => void>(() => {});
  const scroller = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" });
  }, [msgs]);

  const submit = (m: PromptMessage) => {
    const reply = REPLIES.find(([re]) => re.test(m.text))?.[1] ?? FALLBACK;
    const uid = nextId.current++;
    const aid = nextId.current++;
    setMsgs((prev) => [
      ...prev,
      { id: uid, role: "user", text: m.text, files: m.files.map((f) => f.name) },
      { id: aid, role: "assistant", text: "" },
    ]);
    setBusy(true);
    return new Promise<void>((resolve) => {
      const words = reply.split(/(\s+)/);
      let i = 0;
      let timer: ReturnType<typeof setTimeout>;
      const finish = (stopped: boolean) => {
        clearTimeout(timer);
        if (stopped) setMsgs((prev) => prev.map((x) => (x.id === aid ? { ...x, stopped: true } : x)));
        setBusy(false);
        resolve();
      };
      stopRef.current = () => finish(true);
      const tick = () => {
        i += 2;
        const text = words.slice(0, i).join("");
        setMsgs((prev) => prev.map((x) => (x.id === aid ? { ...x, text } : x)));
        if (i >= words.length) finish(false);
        else timer = setTimeout(tick, 38 + Math.random() * 40);
      };
      timer = setTimeout(tick, 650);
    });
  };

  const empty = msgs.length === 0;

  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div className="relative flex w-full max-w-[720px] flex-col overflow-hidden rounded-[24px] bg-[#f6f4ef] shadow-[0_0_0_1px_rgba(28,25,23,0.07)] dark:bg-[#0f0e0d] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.07)]">
        <div className="flex items-center justify-between px-5 pt-4">
          <span className="flex items-center gap-2 text-[13px] font-semibold text-stone-800 dark:text-stone-200">
            <span className="grid h-6 w-6 place-items-center rounded-lg bg-[#c2410c] text-white">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            Atlas
          </span>
          <span className="flex items-center gap-1">
            {!empty && (
              <button
                type="button"
                onClick={() => {
                  stopRef.current();
                  setMsgs([]);
                }}
                className="h-8 cursor-pointer rounded-lg px-2.5 text-[12px] font-medium text-stone-500 transition-colors hover:bg-black/5 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100"
              >
                New chat
              </button>
            )}
            <button
              type="button"
              onClick={() => setDark((d) => !d)}
              aria-label={dark ? "Light mode" : "Dark mode"}
              className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-stone-500 transition-colors hover:bg-black/5 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </span>
        </div>

        <div ref={scroller} className="relative h-[300px] overflow-y-auto px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            {empty ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8, filter: "blur(4px)" }}
                className="flex h-full flex-col items-center justify-center text-center"
              >
                <p className="text-[26px] font-semibold tracking-[-0.03em] text-stone-900 dark:text-stone-50">What are we working on?</p>
                <p className="mt-2 max-w-[360px] text-[13.5px] leading-relaxed text-stone-500 dark:text-stone-400">
                  Ask a question, drop in a file, or start from one of the ideas below.
                </p>
              </motion.div>
            ) : (
              <motion.ul key="thread" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-4 py-4">
                {msgs.map((m) => (
                  <motion.li
                    key={m.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: "spring", bounce: 0.15, visualDuration: 0.3 }}
                    className={cn("flex flex-col", m.role === "user" ? "items-end" : "items-start")}
                  >
                    {m.files && m.files.length > 0 && (
                      <span className="mb-1.5 flex flex-wrap justify-end gap-1">
                        {m.files.map((f) => (
                          <span key={f} className="flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11.5px] text-stone-600 shadow-[0_0_0_1px_rgba(28,25,23,0.07)] dark:bg-white/[0.05] dark:text-stone-300 dark:shadow-none">
                            <FileText className="h-3 w-3" /> {f}
                          </span>
                        ))}
                      </span>
                    )}
                    {m.role === "user" ? (
                      m.text && (
                        <p className="max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-stone-900 px-3.5 py-2 text-[14px] leading-relaxed text-stone-50 dark:bg-stone-100 dark:text-stone-900">
                          {m.text}
                        </p>
                      )
                    ) : m.text ? (
                      <>
                        <p className="max-w-[92%] whitespace-pre-wrap text-[14px] leading-[1.65] text-stone-800 dark:text-stone-200">{m.text}</p>
                        {m.stopped && <span className="mt-2 rounded-md bg-stone-900/[0.06] px-1.5 py-0.5 text-[11px] text-stone-500 dark:bg-white/[0.07] dark:text-stone-400">Stopped</span>}
                      </>
                    ) : m.stopped ? (
                      <span className="rounded-md bg-stone-900/[0.06] px-1.5 py-0.5 text-[11px] text-stone-500 dark:bg-white/[0.07] dark:text-stone-400">Stopped</span>
                    ) : (
                      <span className="flex h-6 items-center gap-1" aria-label="Thinking">
                        {[0, 1, 2].map((d) => (
                          <motion.span
                            key={d}
                            className="h-1.5 w-1.5 rounded-full bg-[#c2410c]"
                            animate={{ opacity: [0.25, 1, 0.25], y: [0, -2, 0] }}
                            transition={{ duration: 0.9, repeat: Infinity, delay: d * 0.15 }}
                          />
                        ))}
                      </span>
                    )}
                  </motion.li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>

        <div className="px-4 pb-4 pt-2">
          <AiPromptBox
            models={MODELS}
            defaultModel="atlas-pro"
            busy={busy}
            onSubmit={submit}
            onStop={() => stopRef.current()}
            placeholder="Ask Atlas anything…"
            suggestions={["Summarize this week's metrics", "Draft a reply to Priya", "Find the bug in my date sort"]}
            footer="Atlas can make mistakes. Check important details."
          />
        </div>
      </div>
    </div>
  );
}
