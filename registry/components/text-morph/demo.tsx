"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Loader2 } from "lucide-react";
import { TextMorph } from "./text-morph";

const WORDS = ["crafted", "inevitable", "considered", "alive"] as const;
const STATES = ["Publish release", "Publishing", "Published"] as const;

export default function TextMorphDemo() {
  const reduce = useReducedMotion();
  const [wordIdx, setWordIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [btnIdx, setBtnIdx] = useState(0);

  useEffect(() => {
    if (paused) return;
    const t = setInterval(() => setWordIdx((i) => (i + 1) % WORDS.length), 2600);
    return () => clearInterval(t);
  }, [paused]);

  useEffect(() => {
    if (btnIdx !== 1) return;
    const t = setTimeout(() => setBtnIdx(2), 1400);
    return () => clearTimeout(t);
  }, [btnIdx]);

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="relative w-full max-w-[520px] overflow-hidden rounded-[24px] border border-white/[0.08] bg-zinc-950 px-8 pb-8 pt-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_30px_80px_-24px_rgba(0,0,0,0.75)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-48 w-[420px] -translate-x-1/2 rounded-full bg-indigo-500/20 blur-3xl"
        />

        <div className="relative flex items-center gap-2">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-400 opacity-60 motion-reduce:hidden" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-indigo-400" />
          </span>
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-500">
            Release 4.0 · Now shipping
          </span>
        </div>

        <h2
          className="relative mt-5 font-display text-[38px] font-semibold leading-[1.05] tracking-[-0.035em] text-zinc-50"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          Interfaces that
          <br />
          feel{" "}
          <button
            type="button"
            onClick={() => setWordIdx((i) => (i + 1) % WORDS.length)}
            className="cursor-pointer rounded-md text-indigo-300 [text-shadow:0_0_24px_rgba(129,140,248,0.45)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-400"
          >
            <TextMorph as="span">{WORDS[wordIdx]}</TextMorph>
          </button>
          <span className="text-zinc-600">.</span>
        </h2>

        <p className="relative mt-4 max-w-[360px] text-[13.5px] leading-relaxed text-zinc-400">
          Every state change is a chance to explain itself. Letters that persist
          glide into place; only what changed enters.
        </p>

        <div className="relative mt-7 flex items-center gap-3">
          <motion.button
            type="button"
            layout
            whileTap={reduce ? undefined : { scale: 0.97 }}
            transition={{ type: "spring", bounce: 0.2, visualDuration: 0.35 }}
            onClick={() => setBtnIdx((i) => (i === 2 ? 0 : i === 0 ? 1 : i))}
            style={{ borderRadius: 999 }}
            className="inline-flex h-10 cursor-pointer items-center gap-2 bg-zinc-50 px-5 text-[13.5px] font-semibold tracking-[-0.01em] text-zinc-950 shadow-[inset_0_-1px_0_rgba(0,0,0,0.12),0_8px_24px_-6px_rgba(255,255,255,0.25)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {btnIdx > 0 && (
                <motion.span
                  key={btnIdx}
                  initial={{ opacity: 0, scale: 0.4, filter: "blur(4px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.4, filter: "blur(4px)" }}
                  transition={{ type: "spring", bounce: 0.3, visualDuration: 0.3 }}
                >
                  {btnIdx === 1 ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={3} />
                  )}
                </motion.span>
              )}
            </AnimatePresence>
            <TextMorph as="span">{STATES[btnIdx]}</TextMorph>
          </motion.button>
          <span className="font-mono text-[11px] tabular-nums text-zinc-600">v4.0.0</span>
        </div>
      </div>
    </div>
  );
}
