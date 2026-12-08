"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Copy, Eye, EyeOff, Terminal } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CopySnippetTab {
  /** Unique tab identifier */
  id: string;
  /** Tab label (e.g. "npm", "pnpm", "bun") */
  label: string;
  /** Exact text copied to clipboard */
  code: string;
  /** Mask the value by default with a reveal toggle */
  secret?: boolean;
}

export interface CopySnippetProps {
  /** One or more snippet tabs */
  tabs: CopySnippetTab[];
  /** Default active tab id */
  defaultTabId?: string;
  /** Optional prefix prompt symbol (e.g. "$") */
  prompt?: string;
  /** Enable synthesized Web Audio copy click */
  sound?: boolean;
  /** Additional CSS classes */
  className?: string;
}

function playCopySnap(ctxRef: React.MutableRefObject<AudioContext | null>) {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") void ctx.resume();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.045);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  } catch {
    // AudioContext unavailable
  }
}

function legacyCopy(text: string): boolean {
  const prevFocus = document.activeElement as HTMLElement | null;
  const field = document.createElement("textarea");
  field.value = text;
  field.setAttribute("readonly", "");
  field.style.cssText = "position:fixed;inset-block-start:0;opacity:0";
  document.body.append(field);
  field.select();
  try {
    return document.execCommand("copy");
  } finally {
    field.remove();
    prevFocus?.focus({ preventScroll: true });
  }
}

export function CopySnippet({
  tabs,
  defaultTabId,
  prompt = "$",
  sound = true,
  className,
}: CopySnippetProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const audioRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);
  const lastAnnouncementRef = useRef("");

  const [activeId, setActiveId] = useState(defaultTabId ?? tabs[0]?.id ?? "");
  const [revealed, setRevealed] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const [statusText, setStatusText] = useState("");

  const activeTab = tabs.find((t) => t.id === activeId) ?? tabs[0];

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (!activeTab) return null;

  const isMasked = Boolean(activeTab.secret) && !revealed;
  const displayCode = isMasked
    ? `${activeTab.code.slice(0, 9)}${"•".repeat(Math.max(8, activeTab.code.length - 9))}`
    : activeTab.code;

  const report = (ok: boolean) => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setCopyState(ok ? "copied" : "failed");

    let message = ok ? "Copied" : "Copy failed";
    if (message === lastAnnouncementRef.current) message += "\u00A0";
    lastAnnouncementRef.current = message;
    setStatusText(message);

    timerRef.current = window.setTimeout(() => {
      setCopyState("idle");
      setStatusText("");
    }, 1800);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeTab.code);
      if (sound) playCopySnap(audioRef);
      report(true);
    } catch {
      const ok = legacyCopy(activeTab.code);
      if (ok && sound) playCopySnap(audioRef);
      report(ok);
    }
  };

  return (
    <div
      className={cn(
        "w-full max-w-[490px] overflow-hidden rounded-2xl border border-zinc-200/90 bg-white text-zinc-900 shadow-[0_12px_32px_rgba(0,0,0,0.08)] dark:border-white/12 dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_16px_42px_rgba(0,0,0,0.45)]",
        className
      )}
    >
      {/* Top tab strip */}
      {tabs.length > 1 && (
        <div className="flex items-center justify-between border-b border-zinc-200/80 px-3 py-2 dark:border-white/10">
          <div className="flex items-center gap-1">
            <Terminal className="mr-1.5 h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
            {tabs.map((tab) => {
              const active = tab.id === activeTab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveId(tab.id);
                    setRevealed(false);
                  }}
                  className={cn(
                    "relative cursor-pointer rounded-lg px-2.5 py-1 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400",
                    active
                      ? "text-zinc-950 dark:text-white"
                      : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId={`${uid}-tab`}
                      transition={
                        reduce
                          ? { duration: 0.08 }
                          : { type: "spring", stiffness: 480, damping: 34 }
                      }
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-lg bg-zinc-100 ring-1 ring-black/[0.04] dark:bg-white/[0.09] dark:ring-white/10"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Command / token body */}
      <div className="flex items-center justify-between gap-3 px-4 py-3.5">
        <div className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <code className="flex items-center gap-2 whitespace-nowrap font-mono text-[13px] text-zinc-900 dark:text-zinc-100">
            {prompt && !activeTab.secret && (
              <span aria-hidden="true" className="select-none text-zinc-400 dark:text-zinc-500">
                {prompt}
              </span>
            )}
            <span className={cn(isMasked && "tracking-wider text-zinc-500 dark:text-zinc-400")}>
              {displayCode}
            </span>
          </code>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {activeTab.secret && (
            <button
              type="button"
              aria-label={revealed ? "Hide secret value" : "Reveal secret value"}
              aria-pressed={revealed}
              onClick={() => setRevealed((r) => !r)}
              className="grid min-h-8 min-w-8 cursor-pointer place-items-center rounded-lg border border-zinc-200/80 bg-zinc-50 text-zinc-500 transition-colors hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-white/10 dark:bg-zinc-800/80 dark:text-zinc-400 dark:hover:text-white"
            >
              {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            </button>
          )}

          <div className="relative flex items-center">
            <button
              type="button"
              onClick={handleCopy}
              aria-label={`Copy ${activeTab.label}`}
              data-copied={copyState === "copied" ? "" : undefined}
              data-failed={copyState === "failed" ? "" : undefined}
              className="inline-flex min-h-8 min-w-8 cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-200/80 bg-zinc-50 px-2.5 text-[12px] font-medium text-zinc-700 transition-colors hover:bg-zinc-100 hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-white/10 dark:bg-zinc-800/80 dark:text-zinc-200 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              <AnimatePresence mode="wait" initial={false}>
                {copyState === "copied" ? (
                  <motion.span
                    key="check"
                    initial={reduce ? false : { scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.7, opacity: 0 }}
                    transition={{ duration: 0.14 }}
                    className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400"
                  >
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    <span>Copied</span>
                  </motion.span>
                ) : (
                  <motion.span
                    key="copy"
                    initial={reduce ? false : { scale: 0.85, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.85, opacity: 0 }}
                    transition={{ duration: 0.12 }}
                    className="inline-flex items-center gap-1"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy</span>
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            <span role="status" className="sr-only">
              {statusText}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
