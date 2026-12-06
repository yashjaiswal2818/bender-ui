"use client";

import React, { useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SpringAccordionItem {
  /** Unique item identifier */
  id: string;
  /** Visible question or section title */
  title: string;
  /** Expandable body content */
  content: ReactNode;
  /** Optional muted tag on the right side of the header */
  meta?: string;
}

export interface SpringAccordionProps {
  /** Accordion items to render */
  items: SpringAccordionItem[];
  /** Allow multiple items open simultaneously */
  multiple?: boolean;
  /** Initially expanded item id(s) */
  defaultOpen?: string | string[];
  /** Enable synthesized Web Audio toggle click */
  sound?: boolean;
  /** Additional CSS classes on the outer container */
  className?: string;
}

function playToggleClick(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  opening: boolean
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
    const freq = opening ? 520 : 390;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.75, now + 0.028);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  } catch {
    // AudioContext unavailable
  }
}

export function SpringAccordion({
  items,
  multiple = false,
  defaultOpen,
  sound = true,
  className,
}: SpringAccordionProps) {
  const reduce = useReducedMotion();
  const baseId = useId();
  const audioRef = useRef<AudioContext | null>(null);

  const [openIds, setOpenIds] = useState<string[]>(() => {
    if (!defaultOpen) return items[0] ? [items[0].id] : [];
    return Array.isArray(defaultOpen) ? defaultOpen : [defaultOpen];
  });

  const toggle = (id: string) => {
    const isOpen = openIds.includes(id);
    if (sound) playToggleClick(audioRef, !isOpen);
    setOpenIds((prev) => {
      if (isOpen) return prev.filter((item) => item !== id);
      return multiple ? [...prev, id] : [id];
    });
  };

  return (
    <div
      className={cn(
        "w-full max-w-[540px] divide-y divide-zinc-200/90 overflow-hidden rounded-2xl border border-zinc-200/90 bg-white dark:divide-white/10 dark:border-white/12 dark:bg-zinc-900",
        className
      )}
    >
      {items.map((item) => {
        const isOpen = openIds.includes(item.id);
        const triggerId = `${baseId}-trigger-${item.id}`;
        const panelId = `${baseId}-panel-${item.id}`;

        return (
          <div key={item.id}>
            <h3>
              <button
                id={triggerId}
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
                className="flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900/30 dark:hover:bg-white/[0.03] dark:focus-visible:ring-white/30"
              >
                <span className="text-[14.5px] font-medium tracking-[-0.01em] text-zinc-950 dark:text-zinc-100">
                  {item.title}
                </span>

                <span className="flex shrink-0 items-center gap-3">
                  {item.meta && (
                    <span className="text-[12px] text-zinc-400 dark:text-zinc-500">
                      {item.meta}
                    </span>
                  )}
                  <motion.span
                    aria-hidden="true"
                    animate={{ rotate: isOpen ? 45 : 0 }}
                    transition={
                      reduce
                        ? { duration: 0.08 }
                        : { type: "spring", stiffness: 420, damping: 28 }
                    }
                    className="flex h-6 w-6 items-center justify-center rounded-full border border-zinc-200/90 bg-zinc-50 text-zinc-600 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-300"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </motion.span>
                </span>
              </button>
            </h3>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  initial={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  animate={reduce ? { opacity: 1 } : { height: "auto", opacity: 1 }}
                  exit={reduce ? { opacity: 0 } : { height: 0, opacity: 0 }}
                  transition={
                    reduce
                      ? { duration: 0.1 }
                      : {
                          height: { type: "spring", stiffness: 360, damping: 34 },
                          opacity: { duration: 0.18 },
                        }
                  }
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-4 pt-0.5 text-[13.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {item.content}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
