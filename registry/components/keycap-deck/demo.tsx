"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { KeycapDeck, type KeycapItem } from "./keycap-deck";

const ACTIONS: { chord: string[]; label: string }[] = [
  { chord: ["cmd", "shift", "p"], label: "Run task" },
  { chord: ["cmd", "k"], label: "Open command menu" },
  { chord: ["enter"], label: "Ship to production" },
  { chord: ["esc"], label: "Dismiss" },
];

export default function KeycapDeckDemo() {
  const [held, setHeld] = useState<string[]>([]);
  const [action, setAction] = useState<{ id: number; label: string } | null>(null);
  const counter = useRef(0);

  const keys = useMemo<KeycapItem[]>(
    () => [
      { id: "esc", label: "esc", matchKeys: ["Escape"], accent: "coral" },
      { id: "cmd", label: "⌘", sub: "cmd", matchKeys: ["Meta"], wide: true },
      { id: "shift", label: "⇧", sub: "shift", matchKeys: ["Shift"], wide: true },
      { id: "k", label: "K", matchKeys: ["k"] },
      { id: "p", label: "P", matchKeys: ["p"] },
      { id: "enter", label: "↵", sub: "ship", matchKeys: ["Enter"], wide: true, accent: "cobalt" },
    ],
    []
  );

  useEffect(() => {
    if (held.length === 0) return;
    const hit = ACTIONS.find((a) => a.chord.length === held.length && a.chord.every((k) => held.includes(k)));
    if (hit) {
      counter.current += 1;
      setAction({ id: counter.current, label: hit.label });
    }
  }, [held]);

  const labelFor = (id: string) => keys.find((k) => k.id === id)?.label ?? id;

  return (
    <div className="dark flex w-full flex-col items-center justify-center gap-6 px-4 py-10 sm:px-8">
      {/* Chord readout */}
      <div className="flex h-11 min-w-[280px] items-center justify-center gap-3 rounded-full bg-zinc-950 px-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.06),0_16px_40px_-12px_rgba(0,0,0,0.7)]">
        <div className="flex items-center gap-1">
          <AnimatePresence mode="popLayout" initial={false}>
            {held.length === 0 ? (
              <motion.span
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.08 } }}
                className="font-mono text-[11px] text-zinc-500"
              >
                Try ⌘ K or ⌘ ⇧ P
              </motion.span>
            ) : (
              held.map((id) => (
                <motion.kbd
                  key={id}
                  layout
                  initial={{ opacity: 0, scale: 0.6, y: 4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.1 } }}
                  transition={{ type: "spring", bounce: 0.35, visualDuration: 0.25 }}
                  className="grid h-6 min-w-6 place-items-center rounded-[6px] bg-white/[0.08] px-1.5 font-mono text-[11px] text-zinc-100 ring-1 ring-inset ring-white/[0.1]"
                >
                  {labelFor(id)}
                </motion.kbd>
              ))
            )}
          </AnimatePresence>
        </div>
        <AnimatePresence mode="popLayout">
          {action && (
            <motion.span
              key={action.id}
              initial={{ opacity: 0, x: -6, filter: "blur(4px)" }}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, filter: "blur(4px)", transition: { duration: 0.1 } }}
              transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }}
              className="flex items-center gap-2 border-l border-white/10 pl-3 text-[12px] font-medium text-zinc-200"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              {action.label}
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <KeycapDeck keys={keys} onPressedChange={setHeld} />
    </div>
  );
}
