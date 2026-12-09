"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Archive, Clock, Pin, PinOff, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { SwipeRow } from "./swipe-actions";

type Mail = { id: string; from: string; initials: string; tone: string; subject: string; preview: string; time: string; unread?: boolean; pinned?: boolean };

const INBOX: Mail[] = [
  { id: "1", from: "Mira Lindqvist", initials: "ML", tone: "bg-rose-400/20 text-rose-200", subject: "Final cut is ready for review", preview: "Pushed v7 to the shared drive. The colour grade on the harbour scene finally sits right.", time: "9:41", unread: true },
  { id: "2", from: "Linear", initials: "Li", tone: "bg-indigo-400/20 text-indigo-200", subject: "ENG-2141 moved to In Review", preview: "Dev Kapoor moved Edge cache invalidation to In Review.", time: "9:12", unread: true },
  { id: "3", from: "Theo Park", initials: "TP", tone: "bg-amber-400/20 text-amber-200", subject: "Dinner Thursday?", preview: "There's a new place on Thorvald Meyers that does a tasting menu. 19:30 works?", time: "8:55" },
  { id: "4", from: "Stripe", initials: "St", tone: "bg-sky-400/20 text-sky-200", subject: "Your payout of $4,812.40 is on the way", preview: "Expected to arrive on Friday, December 11.", time: "Yesterday" },
  { id: "5", from: "Rin Sato", initials: "RS", tone: "bg-emerald-400/20 text-emerald-200", subject: "Type specimen, round two", preview: "Tightened the italics and added the tabular figures you asked for.", time: "Yesterday" },
  { id: "6", from: "Figma", initials: "Fi", tone: "bg-fuchsia-400/20 text-fuchsia-200", subject: "Maya commented on Onboarding v3", preview: "“Can the progress bar ease out instead of linear?”", time: "Mon" },
];

export default function SwipeActionsDemo() {
  const [mails, setMails] = useState(INBOX);
  const [toast, setToast] = useState<{ mail: Mail; index: number; verb: string; key: number } | null>(null);
  const timer = useRef<number | null>(null);
  const counter = useRef(0);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  const remove = (id: string, verb: string) => {
    const index = mails.findIndex((m) => m.id === id);
    const mail = mails[index];
    setMails((list) => list.filter((m) => m.id !== id));
    counter.current += 1;
    setToast({ mail, index, verb, key: counter.current });
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setToast(null), 4200);
  };

  const undo = () => {
    if (!toast) return;
    const { mail, index } = toast;
    setMails((list) => {
      const next = [...list];
      next.splice(index, 0, mail);
      return next;
    });
    setToast(null);
  };

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-8">
      <div className="relative w-full max-w-[440px] overflow-hidden rounded-[22px] bg-[#0c0c0e] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)]">
        <header className="flex items-end justify-between px-5 pb-3 pt-5">
          <div>
            <h3 className="font-display text-[22px] font-semibold tracking-[-0.03em] text-zinc-50">Inbox</h3>
            <p className="mt-0.5 text-[12px] text-zinc-500">
              <span className="tabular-nums">{mails.filter((m) => m.unread).length}</span> unread
            </p>
          </div>
          <button
            type="button"
            onClick={() => setMails(INBOX)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[11.5px] text-zinc-500 transition-colors hover:bg-white/[0.05] hover:text-zinc-200"
          >
            <RotateCcw className="h-3 w-3" />
            Reset
          </button>
        </header>

        <ul className="h-[408px] overflow-y-auto pb-12 border-t [mask-image:linear-gradient(to_bottom,#000_86%,transparent)] border-white/[0.05] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <AnimatePresence initial={false}>
            {mails.map((m, i) => (
              <motion.li
                key={m.id}
                layout
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0, transition: { type: "spring", stiffness: 500, damping: 45 } }}
                transition={{ type: "spring", stiffness: 500, damping: 45 }}
                className="overflow-hidden border-b border-white/[0.05]"
              >
                <SwipeRow
                  hint={i === 0}
                  leading={[
                    {
                      id: "pin",
                      label: m.pinned ? "Unpin" : "Pin",
                      icon: m.pinned ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />,
                      color: "#d97706",
                    },
                  ]}
                  trailing={[
                    { id: "archive", label: "Archive", icon: <Archive className="h-4 w-4" />, color: "#059669" },
                    { id: "snooze", label: "Snooze", icon: <Clock className="h-4 w-4" />, color: "#4f46e5" },
                  ]}
                  onAction={(id) => {
                    if (id === "pin") {
                      setMails((list) => {
                        const next = list.map((x) => (x.id === m.id ? { ...x, pinned: !x.pinned } : x));
                        return [...next.filter((x) => x.pinned), ...next.filter((x) => !x.pinned)];
                      });
                      return "keep";
                    }
                    remove(m.id, id === "archive" ? "Archived" : "Snoozed until tomorrow");
                  }}
                  className="bg-[#0c0c0e]"
                >
                  <button
                    type="button"
                    onClick={() => setMails((list) => list.map((x) => (x.id === m.id ? { ...x, unread: false } : x)))}
                    className="flex w-full cursor-pointer gap-3 px-5 py-3.5 text-left transition-colors hover:bg-white/[0.02]"
                  >
                    <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full text-[11px] font-bold", m.tone)}>
                      {m.initials}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cn("truncate text-[13.5px] tracking-[-0.01em]", m.unread ? "font-semibold text-zinc-50" : "font-medium text-zinc-300")}>
                          {m.from}
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5 text-[11px] tabular-nums text-zinc-500">
                          {m.pinned && <Pin className="h-3 w-3 fill-amber-400 text-amber-400" />}
                          {m.time}
                        </span>
                      </span>
                      <span className={cn("mt-0.5 block truncate text-[12.5px]", m.unread ? "text-zinc-200" : "text-zinc-400")}>
                        {m.subject}
                      </span>
                      <span className="mt-0.5 block truncate text-[12px] text-zinc-600">{m.preview}</span>
                    </span>
                    {m.unread && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-sky-400" />}
                  </button>
                </SwipeRow>
              </motion.li>
            ))}
          </AnimatePresence>
          {mails.length === 0 && (
            <li className="flex h-full flex-col items-center justify-center gap-1 text-center">
              <span className="text-[13px] font-medium text-zinc-300">Inbox zero</span>
              <span className="text-[12px] text-zinc-600">Enjoy it while it lasts.</span>
            </li>
          )}
        </ul>

        {/* Undo toast */}
        <div className="pointer-events-none absolute inset-x-0 bottom-4 flex justify-center">
          <AnimatePresence mode="popLayout">
            {toast && (
              <motion.div
                key={toast.key}
                initial={{ opacity: 0, y: 24, scale: 0.94, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: 12, scale: 0.96, filter: "blur(4px)", transition: { duration: 0.16 } }}
                transition={{ type: "spring", bounce: 0.3, visualDuration: 0.4 }}
                className="pointer-events-auto flex items-center gap-3 rounded-full bg-zinc-100 py-1.5 pl-4 pr-1.5 text-[12.5px] text-zinc-900 shadow-[0_16px_40px_-10px_rgba(0,0,0,0.8)]"
              >
                <span className="max-w-[190px] truncate">
                  <span className="font-semibold">{toast.verb}</span>
                  <span className="text-zinc-500"> · {toast.mail.from}</span>
                </span>
                <button
                  type="button"
                  onClick={undo}
                  className="cursor-pointer rounded-full bg-zinc-900 px-3 py-1 text-[12px] font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 active:scale-95"
                >
                  Undo
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
