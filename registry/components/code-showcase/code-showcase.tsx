"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import { Check, Copy, GitBranch } from "lucide-react";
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
  /** Dim lines that are not highlighted, until the code is hovered */
  focusMode?: boolean;
  /** Additional CSS classes */
  className?: string;
}

const TOKEN_RE =
  /(\/\/.*$|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`(?:[^`\\]|\\.)*`|\b(?:import|export|from|const|let|async|await|return|default|function|type|interface|new|if|else)\b|\b(?:true|false|null|undefined)\b|\b\d+(?:\.\d+)?\b|\b[A-Za-z_]\w*(?=\s*\()|\b[A-Za-z_]\w*(?=\s*:))/gm;

const LANG: Record<string, string> = {
  ts: "TypeScript",
  tsx: "TypeScript JSX",
  js: "JavaScript",
  jsx: "JavaScript JSX",
  json: "JSON",
  css: "CSS",
  sh: "Shell",
};

function fileDot(filename: string) {
  if (/\.(tsx|jsx)$/.test(filename)) return "bg-sky-400";
  if (/\.(ts|js)$/.test(filename)) return "bg-blue-400";
  if (filename.endsWith(".json")) return "bg-amber-400";
  if (filename.endsWith(".css")) return "bg-pink-400";
  return "bg-zinc-400";
}

function renderHighlightedLine(line: string) {
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let key = 0;

  for (const match of line.matchAll(TOKEN_RE)) {
    const start = match.index ?? 0;
    const token = match[0];
    if (start > lastIndex) parts.push(line.slice(lastIndex, start));

    const nextChar = line.slice(start + token.length).trimStart()[0];
    let cls: string;
    if (token.startsWith("//")) cls = "text-zinc-600 italic";
    else if (/^["'`]/.test(token)) cls = "text-[#e8c9a0]";
    else if (/^(?:\d|true$|false$|null$|undefined$)/.test(token)) cls = "text-[#f0a3b6]";
    else if (nextChar === "(") cls = "text-zinc-50";
    else if (nextChar === ":") cls = "text-[#a8c7fa]";
    else cls = "text-zinc-500";

    parts.push(
      <span key={key++} className={cls}>
        {token}
      </span>
    );
    lastIndex = start + token.length;
  }

  if (lastIndex < line.length) parts.push(line.slice(lastIndex));
  return parts.length ? parts : " ";
}

export function CodeShowcase({
  files,
  defaultFileId,
  variant = "window",
  showLineNumbers = true,
  focusMode = true,
  className,
}: CodeShowcaseProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const timerRef = useRef<number | null>(null);

  const [activeId, setActiveId] = useState(defaultFileId ?? files[0]?.id ?? "");
  const [copied, setCopied] = useState(false);
  const [statusText, setStatusText] = useState("");
  const [codeHover, setCodeHover] = useState(false);

  const activeFile = files.find((f) => f.id === activeId) ?? files[0];
  const lines = useMemo(() => (activeFile ? activeFile.code.replace(/\n$/, "").split("\n") : []), [activeFile]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  if (!activeFile) return null;

  const highlightSet = new Set(activeFile.highlightLines ?? []);
  const dimOthers = focusMode && highlightSet.size > 0 && !codeHover;
  const ext = activeFile.filename.split(".").pop() ?? "";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(activeFile.code);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      setCopied(true);
      setStatusText(`Copied ${activeFile.filename}`);
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        setStatusText("");
      }, 1800);
    } catch {
      setStatusText("Copy failed");
    }
  };

  return (
    <MotionConfig transition={reduce ? { duration: 0 } : { type: "spring", bounce: 0.15, visualDuration: 0.35 }}>
      <div
        className={cn(
          "group/window relative w-full max-w-[620px] overflow-hidden rounded-[18px] bg-[#0c0c0e] text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_0_0_1px_rgba(255,255,255,0.08),0_30px_80px_-24px_rgba(0,0,0,0.85)]",
          className
        )}
      >
        {/* Title bar */}
        <div className="relative flex items-center justify-between gap-2 border-b border-white/[0.06] bg-white/[0.015] px-3 py-2">
          <div className="flex min-w-0 items-center gap-3">
            {variant === "window" && (
              <div aria-hidden="true" className="flex items-center gap-1.5 pl-1">
                {["group-hover/window:bg-[#ff5f57]", "group-hover/window:bg-[#febc2e]", "group-hover/window:bg-[#28c840]"].map((c) => (
                  <span
                    key={c}
                    className={cn("h-[11px] w-[11px] rounded-full bg-zinc-700 shadow-[inset_0_0_0_0.5px_rgba(0,0,0,0.4)] transition-colors duration-300", c)}
                  />
                ))}
              </div>
            )}

            <div
              role="tablist"
              aria-label="Code files"
              className="flex min-w-0 items-center overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
                      "relative inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 font-mono text-[11.5px] transition-colors focus-visible:outline-2 focus-visible:outline-zinc-400",
                      active ? "text-zinc-100" : "text-zinc-500 hover:text-zinc-300"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId={`${uid}-code-tab`}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-[8px] bg-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
                      />
                    )}
                    <span className={cn("relative h-1.5 w-1.5 rounded-full", fileDot(file.filename), !active && "opacity-50")} />
                    <span className="relative">{file.filename}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative flex shrink-0 items-center">
            <motion.button
              type="button"
              onClick={handleCopy}
              aria-label={`Copy ${activeFile.filename}`}
              whileTap={reduce ? undefined : { scale: 0.9 }}
              className={cn(
                "relative grid h-7 w-7 cursor-pointer place-items-center rounded-[8px] transition-colors focus-visible:outline-2 focus-visible:outline-zinc-400",
                copied ? "text-emerald-400" : "text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"
              )}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={copied ? "check" : "copy"}
                  initial={{ opacity: 0, scale: 0.4, filter: "blur(3px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.4, filter: "blur(3px)" }}
                  transition={{ type: "spring", bounce: 0.4, visualDuration: 0.3 }}
                >
                  {copied ? <Check className="h-3.5 w-3.5" strokeWidth={2.8} /> : <Copy className="h-3.5 w-3.5" />}
                </motion.span>
              </AnimatePresence>
            </motion.button>

            {/* Toast */}
            <AnimatePresence>
              {copied && (
                <motion.span
                  initial={{ opacity: 0, x: 6, scale: 0.9 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 4, transition: { duration: 0.15 } }}
                  className="pointer-events-none absolute right-9 whitespace-nowrap rounded-full bg-emerald-400/10 px-2 py-0.5 font-mono text-[10.5px] text-emerald-300 ring-1 ring-inset ring-emerald-400/20"
                >
                  Copied
                </motion.span>
              )}
            </AnimatePresence>
            <span role="status" className="sr-only">
              {statusText}
            </span>
          </div>
        </div>

        {/* Code */}
        <div
          className="relative"
          onPointerEnter={() => setCodeHover(true)}
          onPointerLeave={() => setCodeHover(false)}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.pre
              key={activeFile.id}
              initial={{ opacity: 0, filter: "blur(4px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, filter: "blur(4px)", transition: { duration: 0.12 } }}
              className="overflow-x-auto py-4 font-mono text-[12.5px] leading-[1.75] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <code>
                {lines.map((line, idx) => {
                  const lineNum = idx + 1;
                  const hot = highlightSet.has(lineNum);
                  return (
                    <motion.div
                      key={idx}
                      initial={reduce ? false : { opacity: 0, x: -4 }}
                      animate={{ opacity: dimOthers && !hot ? 0.38 : 1, x: 0 }}
                      transition={{
                        opacity: { duration: 0.35, delay: reduce ? 0 : idx * 0.018 },
                        x: { type: "spring", bounce: 0.1, visualDuration: 0.4, delay: reduce ? 0 : idx * 0.018 },
                      }}
                      className="relative flex px-4"
                    >
                      {hot && (
                        <>
                          <motion.span
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-r from-sky-400/[0.09] via-sky-400/[0.03] to-transparent"
                            initial={reduce ? false : { opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.5, delay: reduce ? 0 : 0.2 }}
                          />
                          <motion.span
                            aria-hidden="true"
                            className="absolute bottom-0 left-0 top-0 w-[2px] origin-top bg-sky-400"
                            initial={reduce ? false : { scaleY: 0 }}
                            animate={{ scaleY: 1 }}
                            transition={{ type: "spring", bounce: 0, visualDuration: 0.35, delay: reduce ? 0 : 0.15 + idx * 0.03 }}
                          />
                        </>
                      )}
                      {showLineNumbers && (
                        <span
                          aria-hidden="true"
                          className={cn(
                            "relative mr-5 inline-block w-5 shrink-0 select-none text-right tabular-nums",
                            hot ? "text-sky-300/90" : "text-zinc-700"
                          )}
                        >
                          {lineNum}
                        </span>
                      )}
                      <span className="relative whitespace-pre text-zinc-300">{renderHighlightedLine(line)}</span>
                    </motion.div>
                  );
                })}
              </code>
            </motion.pre>
          </AnimatePresence>
        </div>

        {/* Status bar */}
        <div className="flex items-center justify-between border-t border-white/[0.05] px-4 py-1.5 font-mono text-[10px] text-zinc-600">
          <span className="inline-flex items-center gap-1.5">
            <GitBranch className="h-3 w-3" />
            main
          </span>
          <span className="flex items-center gap-3 tabular-nums">
            <span>{lines.length} lines</span>
            <span>UTF-8</span>
            <span className="text-zinc-500">{LANG[ext] ?? ext.toUpperCase()}</span>
          </span>
        </div>
      </div>
    </MotionConfig>
  );
}
