"use client";

import React, { useId, useRef, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type WaitlistInputVariant = "pill" | "card" | "minimal";

export interface WaitlistInputProps {
  /** Layout variation */
  variant?: WaitlistInputVariant;
  /** Optional card heading (used in card variant) */
  heading?: string;
  /** Input placeholder */
  placeholder?: string;
  /** Submit button label */
  buttonLabel?: string;
  /** Initial subscriber count shown in social proof line */
  initialCount?: number;
  /** Called with the validated email address */
  onJoin?: (email: string) => void | Promise<void>;
  /** Additional CSS classes */
  className?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const AVATARS = [
  { initials: "AK", bg: "from-rose-500 to-orange-500" },
  { initials: "ML", bg: "from-amber-400 to-orange-500" },
  { initials: "SR", bg: "from-sky-400 to-indigo-500" },
];

export function WaitlistInput({
  variant = "pill",
  heading = "Get early access",
  placeholder = "you@company.com",
  buttonLabel = "Join waitlist",
  initialCount = 1480,
  onJoin,
  className,
}: WaitlistInputProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [status, setStatus] = useState<"idle" | "submitting" | "joined">("idle");
  const [count, setCount] = useState(initialCount);

  const isValid = EMAIL_RE.test(email.trim());
  const showError = touched && email.trim().length > 0 && !isValid;
  const errorId = `${uid}-err`;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const cleaned = email.trim();
    if (!EMAIL_RE.test(cleaned)) {
      inputRef.current?.focus();
      return;
    }

    setStatus("submitting");
    try {
      await onJoin?.(cleaned);
      setStatus("joined");
      setCount((c) => c + 1);
    } catch {
      setStatus("idle");
    }
  };

  const innerForm = (
    <form
      onSubmit={handleSubmit}
      noValidate
      className={cn(
        "flex w-full items-center gap-1.5 transition-colors",
        variant === "pill" &&
          "rounded-full bg-white p-1.5 dark:bg-[#0d0f18]",
        variant === "card" &&
          "rounded-xl border border-rose-200/80 bg-zinc-50 p-1 focus-within:border-rose-400/70 dark:border-white/12 dark:bg-[#090b12]/90 dark:focus-within:border-rose-400/50",
        variant === "minimal" &&
          "rounded-xl border border-rose-300/60 bg-white/80 p-1 focus-within:border-rose-400 dark:border-rose-400/25 dark:bg-[#0d0f18]/70 dark:focus-within:border-rose-400/60",
        showError && "border-rose-500 dark:border-rose-500"
      )}
    >
      <input
        ref={inputRef}
        type="email"
        autoComplete="email"
        value={email}
        disabled={status !== "idle"}
        aria-label="Email address"
        aria-invalid={showError ? "true" : "false"}
        aria-describedby={showError ? errorId : undefined}
        onBlur={() => setTouched(true)}
        onChange={(e) => {
          setEmail(e.target.value);
          if (status === "joined") setStatus("idle");
        }}
        placeholder={placeholder}
        className="h-9 min-w-0 flex-1 bg-transparent px-3 text-[13.5px] text-zinc-950 placeholder:text-zinc-400 focus:outline-none disabled:opacity-60 dark:text-white dark:placeholder:text-zinc-500"
      />

      <button
        type="submit"
        disabled={status === "submitting"}
        className={cn(
          "inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 px-4 text-[13px] font-semibold text-white transition-[filter,transform] hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 disabled:cursor-wait",
          variant === "pill" ? "rounded-full" : "rounded-lg",
          status === "joined"
            ? "bg-gradient-to-r from-emerald-500 to-teal-500 shadow-[0_4px_16px_rgba(16,185,129,0.4)]"
            : "bg-gradient-to-r from-rose-500 via-orange-500 to-amber-500 shadow-[0_4px_18px_rgba(244,63,94,0.4),inset_0_1px_0_rgba(255,255,255,0.28)]"
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          {status === "submitting" ? (
            <motion.span
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="inline-flex items-center gap-1.5"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Joining</span>
            </motion.span>
          ) : status === "joined" ? (
            <motion.span
              key="joined"
              initial={reduce ? false : { scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.14 }}
              className="inline-flex items-center gap-1.5"
            >
              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>On the list</span>
            </motion.span>
          ) : (
            <motion.span
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="inline-flex items-center gap-1.5"
            >
              <span>{buttonLabel}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </motion.span>
          )}
        </AnimatePresence>
      </button>
    </form>
  );

  const formRow =
    variant === "pill" ? (
      <div
        className={cn(
          "rounded-full p-[1.5px] shadow-[0_12px_34px_rgba(244,63,94,0.16)] transition-shadow focus-within:shadow-[0_14px_38px_rgba(244,63,94,0.28)]",
          showError
            ? "bg-rose-500"
            : "bg-gradient-to-r from-amber-400/70 via-rose-500/75 to-violet-500/70"
        )}
      >
        {innerForm}
      </div>
    ) : (
      innerForm
    );

  return (
    <div
      className={cn(
        "relative w-full max-w-[430px]",
        variant === "card" &&
          "overflow-hidden rounded-2xl border border-rose-200/80 bg-white p-5 shadow-[0_16px_40px_rgba(244,63,94,0.1)] dark:border-rose-400/20 dark:bg-[#0e1019] dark:shadow-[0_20px_50px_rgba(0,0,0,0.55),0_0_32px_rgba(244,63,94,0.1)]",
        className
      )}
    >
      {variant === "card" && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-12 h-40 w-56 rounded-full bg-gradient-to-br from-rose-500/20 via-amber-500/15 to-transparent blur-2xl"
          />
          <div className="relative z-10 mb-3.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/12 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase tracking-wide text-rose-600 ring-1 ring-rose-500/25 dark:text-rose-300 dark:ring-rose-400/30">
              <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
              Wave 4 · Open
            </span>
            <h3 className="mt-2 font-display text-[16.5px] font-semibold tracking-[-0.015em] text-zinc-950 dark:text-white">
              {heading}
            </h3>
            <p className="mt-0.5 text-[12.5px] text-zinc-500 dark:text-zinc-400">
              Monthly release notes and early invite waves. No spam.
            </p>
          </div>
        </>
      )}

      <div className="relative z-10">{formRow}</div>

      {/* Reserved fixed-height feedback line so layout never jumps */}
      <div className="relative z-10 mt-3 flex h-5 items-center justify-between px-1 text-[12px]">
        {showError ? (
          <span id={errorId} className="font-medium text-rose-500">
            Enter a valid email address
          </span>
        ) : (
          <div className="flex items-center gap-2">
            <div aria-hidden="true" className="flex -space-x-1.5">
              {AVATARS.map((a) => (
                <span
                  key={a.initials}
                  className={cn(
                    "grid h-5 w-5 place-items-center rounded-full bg-gradient-to-br font-mono text-[8.5px] font-bold text-white ring-2 ring-white dark:ring-[#0e1019]",
                    a.bg
                  )}
                >
                  {a.initials}
                </span>
              ))}
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] tabular-nums text-zinc-500 dark:text-zinc-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.7)]" />
              {count.toLocaleString()} developers waiting
            </span>
          </div>
        )}
        <span role="status" className="sr-only">
          {status === "joined" ? "You are on the waitlist." : ""}
        </span>
      </div>
    </div>
  );
}
