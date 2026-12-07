"use client";

import React, {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, MessageSquare, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MorphPopoverProps {
  /** Label shown on the resting trigger pill and morphed header */
  triggerLabel?: string;
  /** Optional leading icon on the resting trigger pill */
  icon?: ReactNode;
  /** Textarea placeholder text */
  placeholder?: string;
  /** Submit button label */
  submitLabel?: string;
  /** Confirmation message shown briefly after submitting */
  successLabel?: string;
  /** Start in the expanded morphed state */
  defaultOpen?: boolean;
  /** Called with the submitted note text */
  onSubmit?: (value: string) => void | Promise<void>;
  /** Enable synthesized Web Audio tactile ticks */
  sound?: boolean;
  /** Additional CSS classes on the outer anchor wrapper */
  className?: string;
}

function playMorphTick(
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
    osc.frequency.exponentialRampToValueAtTime(freq * 0.74, now + 0.028);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  } catch {
    // AudioContext unavailable
  }
}

export function MorphPopover({
  triggerLabel = "Send feedback",
  icon,
  placeholder = "What could feel smoother on this page?",
  submitLabel = "Send note",
  successLabel = "Note received",
  defaultOpen = false,
  onSubmit,
  sound = true,
  className,
}: MorphPopoverProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<number | null>(null);

  const [open, setOpen] = useState(defaultOpen);
  const [value, setValue] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const close = useCallback(
    (restoreFocus = false) => {
      setOpen(false);
      if (sound) playMorphTick(audioRef, 360, 0.11);
      if (restoreFocus) {
        window.setTimeout(() => triggerRef.current?.focus(), 20);
      }
    },
    [sound]
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        close(false);
      }
    };
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close(true);
      }
    };

    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [close, open]);

  const handleOpen = () => {
    setSubmitted(false);
    setOpen(true);
    if (sound) playMorphTick(audioRef, 520, 0.14);
    window.setTimeout(() => textareaRef.current?.focus(), 50);
  };

  const handleSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || submitted) return;

    await onSubmit?.(trimmed);
    setSubmitted(true);
    if (sound) {
      playMorphTick(audioRef, 620, 0.16);
      window.setTimeout(() => playMorphTick(audioRef, 880, 0.18), 55);
    }

    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setOpen(false);
      setValue("");
      setSubmitted(false);
    }, 950);
  };

  const spring = reduce
    ? { duration: 0.12 }
    : ({ type: "spring", stiffness: 440, damping: 32, mass: 0.8 } as const);

  return (
    <div
      ref={rootRef}
      className={cn(
        "relative inline-flex min-h-[210px] w-full max-w-[340px] items-center justify-center",
        className
      )}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {!open ? (
          <motion.button
            key="trigger"
            ref={triggerRef}
            type="button"
            layoutId={`${uid}-shell`}
            transition={spring}
            onClick={handleOpen}
            style={{ borderRadius: 9999 }}
            className="inline-flex h-10 cursor-pointer items-center gap-2 border border-zinc-200/90 bg-white px-4 text-[13.5px] font-medium text-zinc-900 shadow-[0_2px_10px_rgba(0,0,0,0.06)] transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:border-white/14 dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_6px_20px_rgba(0,0,0,0.4)] dark:hover:bg-zinc-800/90 dark:focus-visible:ring-white/40"
          >
            <span className="text-zinc-500 dark:text-zinc-400">
              {icon ?? <MessageSquare className="h-3.5 w-3.5" />}
            </span>
            <motion.span layoutId={`${uid}-label`}>{triggerLabel}</motion.span>
          </motion.button>
        ) : (
          <motion.form
            key="panel"
            role="dialog"
            aria-label={triggerLabel}
            layoutId={`${uid}-shell`}
            transition={spring}
            onSubmit={handleSubmit}
            style={{ borderRadius: 18 }}
            className="w-full overflow-hidden border border-zinc-200/90 bg-white text-zinc-900 shadow-[0_18px_48px_rgba(0,0,0,0.14)] dark:border-white/14 dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_22px_54px_rgba(0,0,0,0.6)]"
          >
            <div className="flex items-center justify-between border-b border-zinc-200/80 px-3.5 py-2.5 dark:border-white/10">
              <motion.span
                layoutId={`${uid}-label`}
                className="text-[13px] font-medium text-zinc-700 dark:text-zinc-200"
              >
                {triggerLabel}
              </motion.span>
              <button
                type="button"
                aria-label="Close popover"
                onClick={() => close(true)}
                className="grid h-6 w-6 cursor-pointer place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-zinc-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {submitted ? (
              <motion.div
                initial={reduce ? false : { opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.18 }}
                className="flex h-[132px] flex-col items-center justify-center gap-2 px-4 text-center"
              >
                <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  <Check className="h-4 w-4 stroke-[2.5]" />
                </span>
                <span className="text-[13.5px] font-medium text-zinc-900 dark:text-zinc-100">
                  {successLabel}
                </span>
              </motion.div>
            ) : (
              <motion.div
                initial={reduce ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.16, delay: 0.04 }}
              >
                <textarea
                  ref={textareaRef}
                  rows={3}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                      e.preventDefault();
                      void handleSubmit();
                    }
                  }}
                  placeholder={placeholder}
                  aria-label={placeholder}
                  className="block w-full resize-none bg-transparent px-3.5 py-3 text-[13.5px] leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500"
                />
                <div className="flex items-center justify-between border-t border-zinc-200/80 bg-zinc-50/70 px-3 py-2 dark:border-white/10 dark:bg-white/[0.02]">
                  <span className="font-mono text-[11px] text-zinc-400 dark:text-zinc-500">
                    ⌘ + Enter
                  </span>
                  <button
                    type="submit"
                    disabled={!value.trim()}
                    className="inline-flex h-7 cursor-pointer items-center rounded-lg bg-zinc-950 px-3 text-[12px] font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-white dark:text-zinc-950"
                  >
                    {submitLabel}
                  </button>
                </div>
              </motion.div>
            )}
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
