"use client";

import React, { useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, Copy, Star } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CtaAction {
  label: string;
  href?: string;
  onClick?: () => void;
}

export interface CtaSectionProps {
  /** Small line above the headline */
  eyebrow?: string;
  /** Headline; wrap a phrase in <em> to tint it with the accent */
  title: ReactNode;
  /** Supporting line */
  description?: string;
  /** Main button */
  primary: CtaAction;
  /** Quiet second button */
  secondary?: CtaAction;
  /** A command people can copy, e.g. an install line */
  command?: string;
  /** Social proof: initials or image URLs, a rating and a line */
  proof?: { people: string[]; rating?: number; text: string };
  /** Words that drift along the bottom band */
  ticker?: string[];
  /** Accent colour, any CSS colour */
  accent?: string;
  /** Additional classes */
  className?: string;
}

const TONES = ["#e9d5c3", "#d6e4dc", "#dfe3ef", "#efdcdc", "#e8e2cf"];

function Action({ a, kind }: { a: CtaAction; kind: "primary" | "secondary" }) {
  const cls =
    kind === "primary"
      ? "group inline-flex h-11 items-center gap-2 rounded-full bg-[var(--accent)] px-6 text-[14px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_8px_24px_-8px_var(--accent)] transition-[filter,transform] hover:brightness-110 active:scale-[0.98]"
      : "inline-flex h-11 items-center rounded-full px-6 text-[14px] font-semibold text-stone-800 shadow-[0_0_0_1px_rgba(28,25,23,0.14)] transition-colors hover:bg-white dark:text-stone-100 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.14)] dark:hover:bg-white/[0.05]";
  const inner = (
    <>
      {a.label}
      {kind === "primary" && <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />}
    </>
  );
  return a.href ? (
    <a href={a.href} onClick={a.onClick} className={cn(cls, "cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]")}>
      {inner}
    </a>
  ) : (
    <button type="button" onClick={a.onClick} className={cn(cls, "cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]")}>
      {inner}
    </button>
  );
}

export function CtaSection({ eyebrow, title, description, primary, secondary, command, proof, ticker, accent = "#2f5d50", className }: CtaSectionProps) {
  const reduce = Boolean(useReducedMotion());
  const [copied, setCopied] = useState(false);
  const rise = (i: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 14, filter: "blur(6px)" },
          whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
          viewport: { once: true, amount: 0.4 },
          transition: { type: "spring" as const, bounce: 0, visualDuration: 0.7, delay: i * 0.08 },
        };

  return (
    <section
      className={cn("relative isolate overflow-hidden rounded-[28px] bg-[#f6f4ef] px-6 pb-0 pt-16 text-center sm:px-10 dark:bg-stone-950", className)}
      style={{ ["--accent" as string]: accent }}
    >
      {/* Hairline grid that fades out from the middle, plus a soft accent glow behind the headline */}
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 text-stone-900/[0.06] [mask-image:radial-gradient(60%_70%_at_50%_40%,#000,transparent)] dark:text-white/[0.06]"
        style={{ backgroundImage: "linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)", backgroundSize: "44px 44px" }}
      />
      <div aria-hidden="true" className="absolute left-1/2 top-10 -z-10 h-56 w-[70%] -translate-x-1/2 rounded-full opacity-25 blur-3xl" style={{ background: accent }} />

      {eyebrow && (
        <motion.p {...rise(0)} className="text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
          {eyebrow}
        </motion.p>
      )}
      <motion.h2 {...rise(1)} className="mx-auto mt-3 max-w-[640px] font-display text-[34px] font-semibold leading-[1.05] tracking-[-0.04em] text-stone-900 sm:text-[48px] dark:text-stone-50 [&_em]:not-italic [&_em]:text-[var(--accent)]">
        {title}
      </motion.h2>
      {description && (
        <motion.p {...rise(2)} className="mx-auto mt-4 max-w-[460px] text-[15px] leading-relaxed text-stone-600 dark:text-stone-400">
          {description}
        </motion.p>
      )}
      <motion.div {...rise(3)} className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Action a={primary} kind="primary" />
        {secondary && <Action a={secondary} kind="secondary" />}
      </motion.div>

      {command && (
        <motion.div {...rise(4)} className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(command);
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1600);
              } catch {
                // clipboard blocked
              }
            }}
            aria-label={copied ? "Copied" : `Copy command: ${command}`}
            className="group inline-flex h-9 cursor-pointer items-center gap-3 rounded-full bg-white/70 pl-4 pr-1.5 font-mono text-[12.5px] text-stone-700 shadow-[0_0_0_1px_rgba(28,25,23,0.08)] backdrop-blur transition-colors hover:bg-white dark:bg-white/[0.04] dark:text-stone-300 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)] dark:hover:bg-white/[0.07]"
          >
            <span className="text-stone-400">$</span>
            {command}
            <span className="grid h-6 w-6 place-items-center rounded-full bg-stone-100 text-stone-500 transition-colors group-hover:text-stone-900 dark:bg-white/[0.06] dark:group-hover:text-stone-100">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={copied ? "y" : "n"} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }}>
                  {copied ? <Check className="h-3 w-3 text-emerald-600" strokeWidth={3} /> : <Copy className="h-3 w-3" />}
                </motion.span>
              </AnimatePresence>
            </span>
          </button>
        </motion.div>
      )}

      {proof && (
        <motion.div {...rise(5)} className="mt-8 flex items-center justify-center gap-3">
          <span className="flex -space-x-2">
            {proof.people.slice(0, 5).map((p, i) =>
              /^(https?:)?\//.test(p) ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={p} src={p} alt="" className="h-8 w-8 rounded-full object-cover ring-2 ring-[#f6f4ef] dark:ring-stone-950" />
              ) : (
                <span key={p + i} className="grid h-8 w-8 place-items-center rounded-full text-[10.5px] font-semibold text-stone-700 ring-2 ring-[#f6f4ef] dark:ring-stone-950" style={{ background: TONES[i % TONES.length] }}>
                  {p}
                </span>
              )
            )}
          </span>
          <span className="text-left text-[12.5px] leading-tight text-stone-500">
            {proof.rating !== undefined && (
              <span className="flex items-center gap-0.5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className={cn("h-3 w-3", i < Math.round(proof.rating!) ? "fill-amber-400 text-amber-400" : "text-stone-300")} />
                ))}
                <span className="ml-1 font-semibold text-stone-800 dark:text-stone-200">{proof.rating.toFixed(1)}</span>
              </span>
            )}
            {proof.text}
          </span>
        </motion.div>
      )}

      {/* Ticker band */}
      {ticker?.length ? (
        <div className="relative -mx-6 mt-14 overflow-hidden border-t border-stone-200/80 py-4 sm:-mx-10 dark:border-white/[0.06] [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
          <motion.div
            className="flex w-max gap-10 whitespace-nowrap text-[13px] font-medium text-stone-500"
            animate={reduce ? undefined : { x: ["0%", "-50%"] }}
            transition={{ duration: ticker.length * 4, repeat: Infinity, ease: "linear" }}
          >
            {[...ticker, ...ticker].map((t, i) => (
              <span key={i} aria-hidden={i >= ticker.length || undefined} className="flex items-center gap-10">
                {t}
                <span className="h-1 w-1 rounded-full bg-[var(--accent)] opacity-60" />
              </span>
            ))}
          </motion.div>
        </div>
      ) : (
        <div className="pb-16" />
      )}
    </section>
  );
}
