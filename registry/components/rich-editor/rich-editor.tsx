"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import { Bold, Check, Code2, Highlighter, Italic, Loader2, Quote, Type } from "lucide-react";
import { cn } from "@/lib/utils";

export type HighlightTone = "none" | "amber" | "sky" | "rose" | "emerald";

export interface RichEditorProps {
  /** Document title */
  initialTitle?: string;
  /** Initial editable note body */
  initialBody?: string;
  /** Additional CSS classes */
  className?: string;
}

const HIGHLIGHTS: { id: HighlightTone; label: string; swatch: string; mark: string }[] = [
  { id: "none", label: "None", swatch: "bg-transparent ring-1 ring-inset ring-zinc-600", mark: "" },
  { id: "amber", label: "Warm", swatch: "bg-amber-300", mark: "bg-amber-300/[0.055] ring-1 ring-inset ring-amber-300/25" },
  { id: "sky", label: "Blue", swatch: "bg-sky-300", mark: "bg-sky-300/[0.055] ring-1 ring-inset ring-sky-300/25" },
  { id: "rose", label: "Rose", swatch: "bg-rose-300", mark: "bg-rose-300/[0.055] ring-1 ring-inset ring-rose-300/25" },
  { id: "emerald", label: "Sage", swatch: "bg-emerald-300", mark: "bg-emerald-300/[0.055] ring-1 ring-inset ring-emerald-300/25" },
];

/** Each digit rolls vertically when it changes. */
function RollingNumber({ value, reduce }: { value: number; reduce: boolean }) {
  const digits = String(value).split("");
  return (
    <span className="inline-flex overflow-hidden tabular-nums">
      {digits.map((d, i) => (
        <span key={digits.length - i} className="relative inline-block">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={d}
              initial={reduce ? false : { y: "70%", opacity: 0, filter: "blur(2px)" }}
              animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
              exit={reduce ? { opacity: 0 } : { y: "-70%", opacity: 0, filter: "blur(2px)" }}
              transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }}
              className="inline-block"
            >
              {d}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
}

export function RichEditor({
  initialTitle = "Q4 release brief",
  initialBody = "Ship tactile feedback across every primary flow. Prioritise zero layout shift, a clear typographic hierarchy, and a response under 150 ms for anything the hand touches.",
  className,
}: RichEditorProps) {
  const reduce = Boolean(useReducedMotion());
  const [title, setTitle] = useState(initialTitle);
  const [body, setBody] = useState(initialBody);
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isCode, setIsCode] = useState(false);
  const [isQuote, setIsQuote] = useState(true);
  const [highlight, setHighlight] = useState<HighlightTone>("amber");
  const [saving, setSaving] = useState(false);
  const saveTimer = useRef<number | null>(null);
  const first = useRef(true);

  // Simulated autosave: flips to "Saving" while you type, settles after a pause.
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    setSaving(true);
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => setSaving(false), 900);
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
  }, [title, body, isBold, isItalic, isCode, isQuote, highlight]);

  const stats = useMemo(() => {
    const words = body.trim() ? body.trim().split(/\s+/).length : 0;
    return { words, chars: body.length, minutes: Math.max(1, Math.round(words / 220)) };
  }, [body]);

  const activeHighlight = HIGHLIGHTS.find((h) => h.id === highlight) ?? HIGHLIGHTS[0];

  const formats = [
    { id: "bold", label: "Bold", icon: Bold, active: isBold, toggle: () => setIsBold((v) => !v) },
    { id: "italic", label: "Italic", icon: Italic, active: isItalic, toggle: () => setIsItalic((v) => !v) },
    { id: "code", label: "Monospace", icon: Code2, active: isCode, toggle: () => setIsCode((v) => !v) },
    { id: "quote", label: "Callout", icon: Quote, active: isQuote, toggle: () => setIsQuote((v) => !v) },
  ];

  return (
    <MotionConfig transition={reduce ? { duration: 0 } : { type: "spring", bounce: 0.2, visualDuration: 0.32 }}>
      <div
        className={cn(
          "relative w-full max-w-[600px] overflow-hidden rounded-[20px] border border-white/[0.07] bg-[#0c0c0e] text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_1px_2px_rgba(0,0,0,0.5),0_30px_80px_-24px_rgba(0,0,0,0.8)]",
          className
        )}
      >
        {/* Chrome */}
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2 text-[12px]">
            <span className="grid h-6 w-6 place-items-center rounded-[7px] bg-white/[0.06] text-zinc-300 ring-1 ring-inset ring-white/[0.08]">
              <Type className="h-3.5 w-3.5" />
            </span>
            <span className="text-zinc-500">Product</span>
            <span className="text-zinc-700">/</span>
            <span className="font-medium text-zinc-200">Specs</span>
          </div>

          <span className="inline-flex h-6 items-center gap-1.5 overflow-hidden rounded-full bg-white/[0.04] px-2.5 font-mono text-[10px] text-zinc-400 ring-1 ring-inset ring-white/[0.06]">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={saving ? "saving" : "saved"}
                initial={{ opacity: 0, y: 8, filter: "blur(3px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -8, filter: "blur(3px)" }}
                className="inline-flex items-center gap-1.5"
              >
                {saving ? (
                  <Loader2 className="h-3 w-3 animate-spin text-zinc-500" />
                ) : (
                  <Check className="h-3 w-3 text-emerald-400" strokeWidth={3} />
                )}
                {saving ? "Saving" : "Saved"}
              </motion.span>
            </AnimatePresence>
          </span>
        </div>

        {/* Document */}
        <div className="relative px-8 pb-6 pt-4">
          {/* Floating toolbar */}
          <motion.div
            initial={reduce ? false : { opacity: 0, y: 8, scale: 0.96, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            transition={{ type: "spring", bounce: 0.25, visualDuration: 0.5, delay: 0.15 }}
            role="toolbar"
            aria-label="Text formatting"
            className="mb-5 inline-flex items-center gap-0.5 rounded-[14px] bg-zinc-900/90 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.07),0_0_0_1px_rgba(255,255,255,0.06),0_12px_32px_-8px_rgba(0,0,0,0.7)] backdrop-blur-xl"
          >
            {formats.map((btn) => {
              const Icon = btn.icon;
              return (
                <motion.button
                  key={btn.id}
                  type="button"
                  aria-pressed={btn.active}
                  aria-label={btn.label}
                  title={btn.label}
                  onClick={btn.toggle}
                  whileTap={reduce ? undefined : { scale: 0.88 }}
                  className={cn(
                    "relative grid h-8 w-8 cursor-pointer place-items-center rounded-[10px] transition-colors focus-visible:outline-2 focus-visible:outline-zinc-400",
                    btn.active ? "text-zinc-950" : "text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-100"
                  )}
                >
                  <AnimatePresence initial={false}>
                    {btn.active && (
                      <motion.span
                        initial={{ opacity: 0, scale: 0.6 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.6, transition: { duration: 0.12 } }}
                        className="absolute inset-0 rounded-[10px] bg-zinc-100 shadow-[inset_0_-1px_0_rgba(0,0,0,0.15)]"
                      />
                    )}
                  </AnimatePresence>
                  <Icon className="relative h-3.5 w-3.5" strokeWidth={btn.active ? 2.6 : 2} />
                </motion.button>
              );
            })}

            <span className="mx-1.5 h-4 w-px bg-white/[0.08]" />

            <Highlighter className="mx-1 h-3.5 w-3.5 text-zinc-500" />
            <div className="flex items-center gap-0.5 pr-1">
              {HIGHLIGHTS.map((h) => {
                const active = highlight === h.id;
                return (
                  <button
                    key={h.id}
                    type="button"
                    aria-label={`Highlight ${h.label}`}
                    aria-pressed={active}
                    title={h.label}
                    onClick={() => setHighlight(h.id)}
                    className="relative grid h-7 w-6 cursor-pointer place-items-center rounded-[8px] focus-visible:outline-2 focus-visible:outline-zinc-400"
                  >
                    {active && (
                      <motion.span
                        layoutId="rich-editor-swatch"
                        className="absolute inset-0 rounded-[8px] bg-white/[0.08] ring-1 ring-inset ring-white/[0.1]"
                      />
                    )}
                    <motion.span
                      animate={{ scale: active ? 1 : 0.78 }}
                      className={cn("relative h-3 w-3 rounded-full", h.swatch)}
                    />
                  </button>
                );
              })}
            </div>
          </motion.div>

          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            aria-label="Document title"
            className="w-full bg-transparent font-display text-[26px] font-semibold leading-tight tracking-[-0.035em] text-zinc-50 placeholder:text-zinc-700 focus:outline-none"
            placeholder="Untitled"
          />
          <div className="mt-1.5 flex items-center gap-2 text-[11.5px] text-zinc-500">
            <span className="grid h-4 w-4 place-items-center rounded-full bg-violet-400/20 text-[7.5px] font-bold text-violet-200">
              MC
            </span>
            Maya Chen
            <span className="text-zinc-700">·</span>
            Edited just now
          </div>

          <motion.div
            layout
            className={cn(
              "relative mt-5 rounded-[12px] transition-colors duration-300",
              isQuote ? "bg-white/[0.025] py-3.5 pl-5 pr-4 ring-1 ring-inset ring-white/[0.05]" : "py-0 pl-0 pr-0"
            )}
          >
            <AnimatePresence initial={false}>
              {isQuote && (
                <motion.span
                  initial={{ scaleY: 0, opacity: 0 }}
                  animate={{ scaleY: 1, opacity: 1 }}
                  exit={{ scaleY: 0, opacity: 0 }}
                  className="absolute bottom-3 left-2 top-3 w-[3px] origin-top rounded-full bg-zinc-500"
                />
              )}
            </AnimatePresence>
            <textarea
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              aria-label="Document body"
              className={cn(
                "block w-full resize-none bg-transparent text-[14.5px] leading-[1.7] text-zinc-300 transition-[color,font-weight] duration-200 focus:outline-none",
                isBold && "font-semibold text-zinc-100",
                isItalic && "italic",
                isCode && "font-mono text-[13px] leading-[1.75] text-zinc-200"
              )}
              style={{ fontVariationSettings: isBold ? '"wght" 600' : undefined }}
            />
            {/* Highlight wash behind the text */}
            <motion.span
              aria-hidden="true"
              animate={{ opacity: highlight === "none" ? 0 : 1 }}
              className={cn(
                "pointer-events-none absolute inset-0 rounded-[12px]",
                activeHighlight.mark
              )}
            />
          </motion.div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-white/[0.05] px-5 py-2.5 font-mono text-[10.5px] text-zinc-500">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <RollingNumber value={stats.words} reduce={reduce} /> words
            </span>
            <span className="text-zinc-700">·</span>
            <span className="inline-flex items-center gap-1">
              <RollingNumber value={stats.chars} reduce={reduce} /> chars
            </span>
            <span className="text-zinc-700">·</span>
            <span>{stats.minutes} min read</span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-zinc-400">
            <span className={cn("h-2 w-2 rounded-full", activeHighlight.swatch)} />
            {highlight === "none" ? "No highlight" : activeHighlight.label}
          </span>
        </div>
      </div>
    </MotionConfig>
  );
}
