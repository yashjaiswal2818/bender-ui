"use client";

import React, { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  animate,
  AnimatePresence,
  motion,
  MotionConfig,
  useAnimationControls,
  useReducedMotion,
} from "motion/react";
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
  { initials: "AK", tone: "bg-zinc-700 text-zinc-100" },
  { initials: "ML", tone: "bg-zinc-600 text-zinc-100" },
  { initials: "SR", tone: "bg-zinc-500 text-zinc-950" },
];

function RollingCount({ value, reduce }: { value: number; reduce: boolean }) {
  const [shown, setShown] = useState(value);
  const prev = useRef(value);
  useEffect(() => {
    if (reduce) {
      setShown(value);
      prev.current = value;
      return;
    }
    const c = animate(prev.current, value, {
      duration: 0.8,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setShown(Math.round(v)),
    });
    prev.current = value;
    return () => c.stop();
  }, [value, reduce]);
  return <span className="tabular-nums">{shown.toLocaleString("en-US")}</span>;
}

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
  const shake = useAnimationControls();

  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [focused, setFocused] = useState(false);
  const [status, setStatus] = useState<"idle" | "submitting" | "joined">("idle");
  const [count, setCount] = useState(initialCount);

  const isValid = EMAIL_RE.test(email.trim());
  const showError = touched && email.trim().length > 0 && !isValid;
  const errorId = `${uid}-err`;
  const pill = variant === "pill";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    const cleaned = email.trim();
    if (!EMAIL_RE.test(cleaned)) {
      inputRef.current?.focus();
      if (!reduce) void shake.start({ x: [0, -7, 6, -4, 3, 0], transition: { duration: 0.42, ease: "easeOut" } });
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

  const field = (
    <motion.form
      onSubmit={handleSubmit}
      noValidate
      animate={shake}
      className={cn(
        "relative flex w-full items-center gap-1.5",
        pill ? "rounded-full p-1.5" : "rounded-[14px] p-1",
        variant === "minimal"
          ? "bg-transparent shadow-[inset_0_-1px_0_rgba(255,255,255,0.12)]"
          : "bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_8px_24px_-8px_rgba(0,0,0,0.12)] dark:bg-zinc-950 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_0_0_1px_rgba(255,255,255,0.09),0_16px_40px_-12px_rgba(0,0,0,0.7)]"
      )}
    >
      {/* Focus bloom */}
      <motion.span
        aria-hidden="true"
        className={cn("pointer-events-none absolute -inset-[3px]", pill ? "rounded-full" : "rounded-[17px]")}
        initial={false}
        animate={{
          opacity: focused || showError ? 1 : 0,
          scale: focused || showError ? 1 : 0.98,
          boxShadow: showError
            ? "0 0 0 3px rgba(244,63,94,0.28)"
            : "0 0 0 3px rgba(255,255,255,0.09), 0 0 24px 2px rgba(255,255,255,0.06)",
        }}
        transition={{ duration: 0.25 }}
      />

      <input
        ref={inputRef}
        type="email"
        autoComplete="email"
        value={email}
        disabled={status !== "idle"}
        aria-label="Email address"
        aria-invalid={showError ? "true" : "false"}
        aria-describedby={showError ? errorId : undefined}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          setTouched(true);
        }}
        onChange={(e) => setEmail(e.target.value)}
        placeholder={placeholder}
        className="relative h-9 min-w-0 flex-1 bg-transparent px-3 text-[14px] text-zinc-950 placeholder:text-zinc-400 focus:outline-none disabled:text-zinc-500 dark:text-white dark:placeholder:text-zinc-600"
      />

      <motion.button
        type="submit"
        layout
        disabled={status !== "idle"}
        whileTap={reduce || status !== "idle" ? undefined : { scale: 0.96 }}
        style={{ borderRadius: pill ? 999 : 10 }}
        className={cn(
          "relative inline-flex h-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden px-4 text-[13px] font-semibold tracking-[-0.01em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400 disabled:cursor-default",
          status === "joined"
            ? "bg-emerald-400 text-emerald-950"
            : "bg-zinc-900 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.15)] dark:bg-zinc-50 dark:text-zinc-950 dark:shadow-[inset_0_-1px_0_rgba(0,0,0,0.12)]"
        )}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={status}
            initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -12, filter: "blur(4px)", transition: { duration: 0.12 } }}
            className="inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            {status === "submitting" ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Joining
              </>
            ) : status === "joined" ? (
              <>
                <motion.span
                  initial={reduce ? false : { scale: 0, rotate: -45 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", bounce: 0.5, visualDuration: 0.4, delay: 0.05 }}
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </motion.span>
                You&apos;re in
              </>
            ) : (
              <>
                {buttonLabel}
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            )}
          </motion.span>
        </AnimatePresence>
      </motion.button>
    </motion.form>
  );

  return (
    <MotionConfig transition={reduce ? { duration: 0 } : { type: "spring", bounce: 0.2, visualDuration: 0.35 }}>
      <div
        className={cn(
          "relative w-full max-w-[440px]",
          variant === "card" &&
            "overflow-hidden rounded-[22px] bg-white p-6 shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_20px_50px_-16px_rgba(0,0,0,0.15)] dark:bg-[#0c0c0e] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.8)]",
          className
        )}
      >
        {variant === "card" && (
          <>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 h-48 w-80 -translate-x-1/2 rounded-full bg-white/[0.06] blur-3xl"
            />
            <div className="relative mb-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.04] px-2.5 py-0.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.18em] text-zinc-500 ring-1 ring-inset ring-black/[0.06] dark:bg-white/[0.04] dark:text-zinc-400 dark:ring-white/[0.08]">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-60 motion-reduce:hidden" />
                  <span className="relative h-1.5 w-1.5 rounded-full bg-emerald-400" />
                </span>
                Wave 4 · open
              </span>
              <h3 className="mt-3 font-display text-[22px] font-semibold tracking-[-0.03em] text-zinc-950 dark:text-zinc-50">
                {heading}
              </h3>
              <p className="mt-1 text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                Monthly release notes and early invites. Nothing else.
              </p>
            </div>
          </>
        )}

        <div className="relative">{field}</div>

        {/* Fixed-height feedback line: no layout jump */}
        <div className="relative mt-3 h-5 px-1 text-[12px]">
          <AnimatePresence mode="popLayout" initial={false}>
            {showError ? (
              <motion.span
                key="err"
                id={errorId}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                className="absolute inset-x-1 font-medium text-rose-400"
              >
                That email doesn&apos;t look quite right
              </motion.span>
            ) : status === "joined" ? (
              <motion.span
                key="joined"
                initial={{ opacity: 0, y: 6, filter: "blur(3px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                className="absolute inset-x-1 flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400"
              >
                You&apos;re
                <span className="font-semibold text-zinc-900 dark:text-zinc-100">
                  #<RollingCount value={count} reduce={reduce} />
                </span>
                in line. We&apos;ll write when your wave opens.
              </motion.span>
            ) : (
              <motion.div
                key="proof"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.1 } }}
                className="absolute inset-x-1 flex items-center gap-2"
              >
                <div aria-hidden="true" className="flex -space-x-1.5">
                  {AVATARS.map((a) => (
                    <span
                      key={a.initials}
                      className={cn(
                        "grid h-5 w-5 place-items-center rounded-full text-[7.5px] font-bold ring-2 ring-white dark:ring-zinc-950",
                        a.tone
                      )}
                    >
                      {a.initials}
                    </span>
                  ))}
                </div>
                <span className="text-zinc-500">
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">
                    <RollingCount value={count} reduce={reduce} />
                  </span>{" "}
                  developers already waiting
                </span>
              </motion.div>
            )}
          </AnimatePresence>
          <span role="status" className="sr-only">
            {status === "joined" ? "You are on the waitlist." : ""}
          </span>
        </div>
      </div>
    </MotionConfig>
  );
}
