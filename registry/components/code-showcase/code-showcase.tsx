"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Copy, FileCode2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type CodeShowcaseVariant = "window" | "minimal";

export interface CodeFileTab {
  /** Unique file identifier */
  id: string;
  /** Filename shown in the tab bar (e.g. "route.ts") */
  filename: string;
  /** Source code string */
  code: string;
  /** 1-based line numbers to highlight */
  highlightLines?: number[];
}

export interface CodeShowcaseProps {
  /** One or more code files */
  files: CodeFileTab[];
  /** Default active file id */
  defaultFileId?: string;
  /** Chrome variation */
  variant?: CodeShowcaseVariant;
  /** Show line numbers column */
  showLineNumbers?: boolean;
  /** Additional CSS classes */
  className?: string;
}

const TOKEN_RE =
  /(\/\/.*$|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|\b(?:import|export|from|const|let|async|await|return|default|function|type|interface|new|if|else)\b|\b(?:true|false|null|undefined)\b|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*(?=\s*\()|\b[A-Za-z_]\w*(?=\s*:))/gm;

function getFileIconColor(filename: string) {
  if (filename.endsWith(".tsx") || filename.endsWith(".jsx")) return "text-cyan-400";
  if (filename.endsWith(".ts") || filename.endsWith(".js")) return "text-sky-400";
  if (filename.endsWith(".json")) return "text-amber-400";
  if (filename.endsWith(".sh") || filename.endsWith(".bash")) return "text-emerald-400";
  if (filename.endsWith(".css")) return "text-pink-400";
  return "text-violet-400";
}

function renderHighlightedLine(line: string) {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;

  for (const match of line.matchAll(TOKEN_RE)) {
    const start = match.index ?? 0;
    const token = match[0];
    if (start > lastIndex) {
      parts.push(line.slice(lastIndex, start));
    }

    const nextChar = line.slice(start + token.length).trimStart()[0];
    let cls = "text-slate-200";
    if (token.startsWith("//")) cls = "text-slate-500 italic";
    else if (token.startsWith('"') || token.startsWith("'") || token.startsWith("`"))
      cls = "text-emerald-300";
    else if (/^(?:\d|true$|false$|null$|undefined$)/.test(token))
      cls = "text-amber-300";
    else if (nextChar === "(") cls = "text-sky-300";
    else if (nextChar === ":") cls = "text-rose-300";
    else cls = "text-violet-400";

    parts.push(
      <span key={key++} className={cls}>
        {token}
      </span>
    );
    lastIndex = start + token.length;
  }

  if (lastIndex < line.length) {
    parts.push(line.slice(lastIndex));
  }
  return parts.length ? parts : "\u00A0";
}

export function CodeShowcase({
  files,
  defaultFileId,
  variant = "window",
  showLineNumbers = true,
  className,
}: CodeShowcaseProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const timerRef = useRef<number | null>(null);
  const lastMsgRef = useRef("");

  const [activeId, setActiveId] = useState(defaultFileId ?? files[0]?.id ?? "");
  const [copied, setCopied] = useState(false);
  const [statusText, setStatusText] = useState("");

  const activeFile = files.find((f) => f.id === activeId) ?? files[0];
  const lines = useMemo(
    () => (activeFile ? activeFile.code.replace(/\n$/, "").split("\n") : []),
    [activeFile]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (!activeFile) return null;

  const highlightSet = new Set(activeFile.highlightLines ?? []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.code);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      setCopied(true);
      let msg = `Copied ${activeFile.filename}`;
      if (msg === lastMsgRef.current) msg += "\u00A0";
      lastMsgRef.current = msg;
      setStatusText(msg);

      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        setStatusText("");
      }, 1800);
    } catch {
      setStatusText("Copy failed");
    }
  };

  return (
    <div
      className={cn(
        "relative w-full max-w-[600px] overflow-hidden rounded-2xl border border-sky-400/18 bg-[#0b0e16] text-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.55),0_0_36px_rgba(56,189,248,0.08)]",
        className
      )}
    >
      {/* Subtle multi-color top hairline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20 h-px bg-gradient-to-r from-transparent via-sky-400/80 via-violet-400/75 to-transparent"
      />
      {/* Soft ambient top-left glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-16 h-44 w-64 rounded-full bg-sky-500/12 blur-3xl"
      />

      {/* Top file tab bar */}
      <div className="relative z-10 flex items-center justify-between gap-2 border-b border-white/10 bg-[#111522]/90 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          {variant === "window" && (
            <div aria-hidden="true" className="mr-1.5 flex items-center gap-1.5 pl-1">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56] shadow-[0_0_6px_rgba(255,95,86,0.45)]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e] shadow-[0_0_6px_rgba(255,189,46,0.45)]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f] shadow-[0_0_6px_rgba(39,201,63,0.45)]" />
            </div>
          )}

          <div
            role="tablist"
            aria-label="Code files"
            className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {files.map((file) => {
              const active = file.id === activeFile.id;
              return (
                <button
                  key={file.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveId(file.id)}
                  className={cn(
                    "relative inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400",
                    active ? "text-sky-100" : "text-slate-400 hover:text-slate-200"
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId={`${uid}-code-tab`}
                      transition={
                        reduce
                          ? { duration: 0.08 }
                          : { type: "spring", stiffness: 480, damping: 34 }
                      }
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-lg bg-gradient-to-b from-sky-500/18 to-violet-500/12 ring-1 ring-sky-400/30"
                    />
                  )}
                  <FileCode2
                    className={cn(
                      "relative z-10 h-3.5 w-3.5",
                      getFileIconColor(file.filename)
                    )}
                  />
                  <span className="relative z-10">{file.filename}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative flex shrink-0 items-center">
          <button
            type="button"
            onClick={handleCopy}
            aria-label={`Copy ${activeFile.filename}`}
            className={cn(
              "inline-flex min-h-7.5 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-[11.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400",
              copied
                ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-300"
                : "border-white/10 bg-white/[0.05] text-slate-300 hover:border-sky-400/30 hover:bg-sky-500/10 hover:text-sky-100"
            )}
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
          <span role="status" className="sr-only">
            {statusText}
          </span>
        </div>
      </div>

      {/* Code body */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.pre
          key={activeFile.id}
          initial={reduce ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="relative z-10 overflow-x-auto py-3.5 font-mono text-[12.5px] leading-[1.68] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <code>
            {lines.map((line, idx) => {
              const lineNum = idx + 1;
              const isHighlighted = highlightSet.has(lineNum);
              return (
                <div
                  key={idx}
                  className={cn(
                    "flex px-4",
                    isHighlighted &&
                      "border-l-2 border-sky-400 bg-gradient-to-r from-sky-400/16 via-violet-400/8 to-transparent pl-[14px]"
                  )}
                >
                  {showLineNumbers && (
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mr-4 inline-block w-5 shrink-0 select-none text-right tabular-nums",
                        isHighlighted ? "text-sky-300" : "text-slate-600"
                      )}
                    >
                      {lineNum}
                    </span>
                  )}
                  <span className="whitespace-pre text-slate-200">
                    {renderHighlightedLine(line)}
                  </span>
                </div>
              );
            })}
          </code>
        </motion.pre>
      </AnimatePresence>
    </div>
  );
}
