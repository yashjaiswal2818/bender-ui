"use client";

import React, {
  useId,
  useRef,
  useState,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type OtpInputStatus = "idle" | "error" | "success";

export interface OtpInputProps {
  /** Number of digit slots */
  length?: number;
  /** Controlled code string */
  value?: string;
  /** Initial code string when uncontrolled */
  defaultValue?: string;
  /** Called whenever the code changes */
  onChange?: (value: string) => void;
  /** Called once all slots are filled */
  onComplete?: (value: string) => void;
  /** Visual validation status */
  status?: OtpInputStatus;
  /** Enable synthesized Web Audio keystroke ticks */
  sound?: boolean;
  /** Disable input */
  disabled?: boolean;
  /** Accessible label for the code input group */
  ariaLabel?: string;
  /** Additional CSS classes */
  className?: string;
}

function playKeyTick(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  freq: number,
  gainPeak = 0.14
) {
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
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.025);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.032);
  } catch {
    // AudioContext unavailable
  }
}

export function OtpInput({
  length = 6,
  value: controlledValue,
  defaultValue = "",
  onChange,
  onComplete,
  status = "idle",
  sound = true,
  disabled = false,
  ariaLabel = "One-time verification code",
  className,
}: OtpInputProps) {
  const reduce = useReducedMotion();
  const baseId = useId();
  const audioRef = useRef<AudioContext | null>(null);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [internalValue, setInternalValue] = useState(
    defaultValue.replace(/\D/g, "").slice(0, length)
  );
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  const rawValue = (controlledValue ?? internalValue)
    .replace(/\D/g, "")
    .slice(0, length);

  const digits = Array.from({ length }, (_, i) => rawValue[i] ?? "");

  const updateCode = (next: string) => {
    const cleaned = next.replace(/\D/g, "").slice(0, length);
    setInternalValue(cleaned);
    onChange?.(cleaned);
    if (cleaned.length === length) {
      if (sound) {
        playKeyTick(audioRef, 620, 0.16);
        window.setTimeout(() => playKeyTick(audioRef, 880, 0.18), 60);
      }
      onComplete?.(cleaned);
    }
  };

  const handleDigitChange = (index: number, char: string) => {
    const clean = char.replace(/\D/g, "");
    if (!clean) return;
    const arr = [...digits];
    arr[index] = clean[clean.length - 1];
    const next = arr.join("");
    if (sound) playKeyTick(audioRef, 440 + index * 32, 0.13);
    updateCode(next);
    if (index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>, index: number) => {
    if (e.key === "Backspace") {
      e.preventDefault();
      const arr = [...digits];
      if (arr[index]) {
        arr[index] = "";
        updateCode(arr.join(""));
        if (sound) playKeyTick(audioRef, 320, 0.11);
      } else if (index > 0) {
        arr[index - 1] = "";
        updateCode(arr.join(""));
        if (sound) playKeyTick(audioRef, 300, 0.11);
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < length - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, length);
    if (!pasted) return;
    updateCode(pasted);
    const focusAt = Math.min(pasted.length, length - 1);
    inputRefs.current[focusAt]?.focus();
  };

  return (
    <motion.div
      role="group"
      aria-label={ariaLabel}
      animate={
        status === "error" && !reduce
          ? { x: [0, -7, 7, -4, 4, 0] }
          : { x: 0 }
      }
      transition={{ duration: 0.34, ease: "easeOut" }}
      className={cn("inline-flex items-center gap-2", className)}
    >
      {digits.map((digit, index) => {
        const isFocused = focusedIndex === index;
        const showDivider = length === 6 && index === 3;

        return (
          <React.Fragment key={index}>
            {showDivider && (
              <span
                aria-hidden="true"
                className="mx-0.5 h-[2px] w-2 rounded-full bg-zinc-300 dark:bg-zinc-700"
              />
            )}
            <div className="relative">
              {isFocused && (
                <motion.span
                  layoutId={`${baseId}-focus-ring`}
                  transition={
                    reduce
                      ? { duration: 0.06 }
                      : { type: "spring", stiffness: 520, damping: 36 }
                  }
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute -inset-[2px] rounded-[14px] ring-2",
                    status === "error"
                      ? "ring-rose-500/80"
                      : status === "success"
                        ? "ring-emerald-500/80"
                        : "ring-zinc-900 dark:ring-white"
                  )}
                />
              )}

              <input
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={1}
                disabled={disabled}
                aria-label={`Digit ${index + 1} of ${length}`}
                value={digit}
                onFocus={() => setFocusedIndex(index)}
                onBlur={() => setFocusedIndex(null)}
                onChange={(e) => handleDigitChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(e, index)}
                onPaste={handlePaste}
                className={cn(
                  "h-13 w-11 rounded-xl border bg-white text-center font-mono text-[19px] font-semibold tabular-nums text-transparent caret-transparent shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)] transition-colors focus:outline-none dark:bg-zinc-900 sm:h-14 sm:w-12",
                  status === "error"
                    ? "border-rose-400 dark:border-rose-500/60"
                    : status === "success"
                      ? "border-emerald-500 dark:border-emerald-500/60"
                      : "border-zinc-200/90 dark:border-white/12",
                  disabled && "cursor-not-allowed opacity-50"
                )}
              />

              {/* Animated visible digit overlay */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center font-mono text-[19px] font-semibold tabular-nums text-zinc-950 dark:text-zinc-100"
              >
                {digit ? (
                  <motion.span
                    key={`${index}-${digit}`}
                    initial={reduce ? false : { scale: 0.65, opacity: 0, y: 4 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 520, damping: 28 }}
                  >
                    {digit}
                  </motion.span>
                ) : isFocused ? (
                  <span className="h-5 w-[1.5px] animate-pulse rounded-full bg-zinc-900 dark:bg-white" />
                ) : null}
              </span>
            </div>
          </React.Fragment>
        );
      })}
    </motion.div>
  );
}
