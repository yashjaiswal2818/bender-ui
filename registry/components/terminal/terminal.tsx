"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Copy, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

export type TerminalTone = "default" | "muted" | "success" | "error" | "accent";

export interface TerminalLine {
  /** Line text */
  text: string;
  /** Colour */
  tone?: TerminalTone;
}

export interface TerminalStep {
  /** The command that gets typed */
  command: string;
  /** Lines printed after it runs */
  output?: (string | TerminalLine)[];
  /** How long the spinner shows before output, in ms */
  runFor?: number;
}

export interface TerminalProps {
  /** Commands and their output, played in order */
  steps: TerminalStep[];
  /** Window title */
  title?: string;
  /** Prompt shown before each command */
  prompt?: string;
  /** Milliseconds per typed character */
  typingSpeed?: number;
  /** Start over after a pause */
  loop?: boolean;
  /** Height of the scroll area in px */
  height?: number;
  /** Additional classes for the window */
  className?: string;
}

type Shown = { kind: "cmd"; text: string; done: boolean } | { kind: "spin" } | { kind: "out"; line: TerminalLine };

const TONE: Record<TerminalTone, string> = {
  default: "text-zinc-300",
  muted: "text-zinc-500",
  success: "text-emerald-400",
  error: "text-rose-400",
  accent: "text-sky-300",
};

const SPIN = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

function Spinner() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setI((n) => (n + 1) % SPIN.length), 80);
    return () => window.clearInterval(t);
  }, []);
  return <span className="text-sky-300">{SPIN[i]}</span>;
}

/** Light shell highlighting: program, flags, strings, URLs. */
function Highlight({ text }: { text: string }) {
  const parts = text.split(/(\s+)/);
  let first = true;
  return (
    <>
      {parts.map((p, i) => {
        if (/^\s+$/.test(p)) return p;
        let cls = "text-zinc-200";
        if (p === "&&" || p === "|") {
          cls = "text-zinc-500";
          first = true;
        } else if (first) {
          cls = "text-violet-300";
          first = false;
        } else if (p.startsWith("-")) cls = "text-sky-300";
        else if (/^["'].*["']$/.test(p)) cls = "text-amber-200";
        else if (/@|\//.test(p)) cls = "text-emerald-300";
        return (
          <span key={i} className={cls}>
            {p}
          </span>
        );
      })}
    </>
  );
}

const norm = (l: string | TerminalLine): TerminalLine => (typeof l === "string" ? { text: l } : l);

export function Terminal({
  steps,
  title = "zsh",
  prompt = "~",
  typingSpeed = 38,
  loop = false,
  height = 320,
  className,
}: TerminalProps) {
  const reduce = Boolean(useReducedMotion());
  const rootRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<Shown[]>([]);
  const [run, setRun] = useState(0);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [copied, setCopied] = useState(false);
  // Inline step arrays get a new identity every render; restart only when the content changes.
  const stepsKey = JSON.stringify(steps);
  const stepsRef = useRef(steps);
  stepsRef.current = steps;

  // Start when it scrolls into view.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setStarted(true);
        io.disconnect();
      }
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!started) return;
    let cancelled = false;
    const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
    const steps = stepsRef.current;
    setFinished(false);

    if (reduce) {
      const all: Shown[] = [];
      for (const s of steps) {
        all.push({ kind: "cmd", text: s.command, done: true });
        (s.output ?? []).forEach((l) => all.push({ kind: "out", line: norm(l) }));
      }
      setLines(all);
      setFinished(true);
      return;
    }

    (async () => {
      setLines([]);
      await wait(400);
      for (const s of steps) {
        if (cancelled) return;
        setLines((l) => [...l, { kind: "cmd", text: "", done: false }]);
        for (let i = 1; i <= s.command.length; i++) {
          if (cancelled) return;
          // Slight human jitter, a beat longer after spaces.
          await wait(typingSpeed * (0.6 + Math.random() * 0.8) + (s.command[i - 1] === " " ? typingSpeed : 0));
          setLines((l) => {
            const next = [...l];
            next[next.length - 1] = { kind: "cmd", text: s.command.slice(0, i), done: false };
            return next;
          });
        }
        await wait(260);
        setLines((l) => {
          const next = [...l];
          next[next.length - 1] = { kind: "cmd", text: s.command, done: true };
          return [...next, { kind: "spin" }];
        });
        await wait(s.runFor ?? 700);
        if (cancelled) return;
        setLines((l) => l.filter((x) => x.kind !== "spin"));
        for (const o of s.output ?? []) {
          if (cancelled) return;
          setLines((l) => [...l, { kind: "out", line: norm(o) }]);
          await wait(70);
        }
        await wait(380);
      }
      if (cancelled) return;
      setFinished(true);
      if (loop) {
        await wait(3200);
        if (!cancelled) setRun((r) => r + 1);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [started, run, stepsKey, typingSpeed, loop, reduce]);

  // Keep the newest line in view.
  useEffect(() => {
    const el = bodyRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [lines, reduce]);

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(steps.map((s) => s.command).join("\n"));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard blocked
    }
  }, [steps]);

  return (
    <div
      ref={rootRef}
      className={cn(
        "overflow-hidden rounded-[14px] bg-[#0c0c0f] font-mono text-[12.5px] leading-[1.7] shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_0_0_1px_rgba(255,255,255,0.08),0_30px_70px_-20px_rgba(0,0,0,0.85)]",
        className
      )}
    >
      <div className="flex items-center gap-2 border-b border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5">
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]/80" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/80" />
        </span>
        <span className="flex-1 text-center font-sans text-[11.5px] font-medium text-zinc-500">{title}</span>
        <button
          type="button"
          onClick={() => setRun((r) => r + 1)}
          aria-label="Replay"
          className="grid h-6 w-6 cursor-pointer place-items-center rounded-md text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-200 focus-visible:outline-1 focus-visible:outline-zinc-500"
        >
          <RotateCcw className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={copy}
          aria-label={copied ? "Copied" : "Copy commands"}
          className="grid h-6 w-6 cursor-pointer place-items-center rounded-md text-zinc-500 transition-colors hover:bg-white/[0.06] hover:text-zinc-200 focus-visible:outline-1 focus-visible:outline-zinc-500"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={copied ? "y" : "n"}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.5, opacity: 0 }}
              transition={{ type: "spring", bounce: 0.4, visualDuration: 0.25 }}
            >
              {copied ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>

      {/* Screen readers get the whole transcript at once */}
      <div className="sr-only">
        {steps.map((s, i) => (
          <div key={i}>
            <p>Command: {s.command}</p>
            {(s.output ?? []).map((o, j) => (
              <p key={j}>{norm(o).text}</p>
            ))}
          </div>
        ))}
      </div>

      <div ref={bodyRef} aria-hidden="true" className="overflow-y-auto px-4 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ height }}>
        {lines.map((l, i) => {
          if (l.kind === "cmd") {
            const typing = !l.done;
            return (
              <div key={i} className="flex gap-2 whitespace-pre-wrap break-all">
                <span className="shrink-0 text-emerald-400">{prompt}</span>
                <span className="shrink-0 text-zinc-600">$</span>
                <span>
                  <Highlight text={l.text} />
                  {typing && <span className="ml-px inline-block h-[1.05em] w-[7px] translate-y-[2px] animate-pulse bg-zinc-300" />}
                </span>
              </div>
            );
          }
          if (l.kind === "spin") {
            return (
              <div key={i} className="text-zinc-500">
                <Spinner /> <span>running…</span>
              </div>
            );
          }
          return (
            <motion.div
              key={i}
              initial={reduce ? false : { opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.18 }}
              className={cn("whitespace-pre-wrap", TONE[l.line.tone ?? "default"])}
            >
              {l.line.text || " "}
            </motion.div>
          );
        })}
        {finished && (
          <div className="flex gap-2">
            <span className="text-emerald-400">{prompt}</span>
            <span className="text-zinc-600">$</span>
            <span className="inline-block h-[1.05em] w-[7px] translate-y-[3px] animate-pulse bg-zinc-300" />
          </div>
        )}
      </div>
    </div>
  );
}
