"use client";

import React, { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion, type PanInfo } from "motion/react";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CardSwapItem {
  /** Unique card identifier */
  id: string;
  /** Optional small category eyebrow */
  tag?: string;
  /** Card title */
  title: string;
  /** Supporting copy */
  description?: string;
  /** Optional custom accent tint */
  accent?: string;
  /** Optional custom footer content */
  footer?: ReactNode;
}

export interface CardSwapProps {
  /** Ordered deck of cards (minimum 2) */
  cards: CardSwapItem[];
  /** Automatically cycle cards every N milliseconds (0 disables autoplay) */
  autoPlayMs?: number;
  /** Enable synthesized Web Audio card-flick tick */
  sound?: boolean;
  /** Called whenever a new card reaches the front */
  onChange?: (card: CardSwapItem) => void;
  /** Additional CSS classes */
  className?: string;
}

function playSwapSound(ctxRef: React.MutableRefObject<AudioContext | null>) {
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
    osc.type = "sine";
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.045);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  } catch {
    // AudioContext unavailable
  }
}

export function CardSwap({
  cards,
  autoPlayMs = 0,
  sound = true,
  onChange,
  className,
}: CardSwapProps) {
  const reduce = Boolean(useReducedMotion());
  const audioRef = useRef<AudioContext | null>(null);
  const [deck, setDeck] = useState<CardSwapItem[]>(cards);
  const [paused, setPaused] = useState(false);

  const cycleNext = useCallback(() => {
    setDeck((prev) => {
      if (prev.length < 2) return prev;
      const [first, ...rest] = prev;
      const nextDeck = [...rest, first];
      onChange?.(nextDeck[0]);
      return nextDeck;
    });
    if (sound) playSwapSound(audioRef);
  }, [onChange, sound]);

  useEffect(() => {
    if (!autoPlayMs || paused || reduce) return;
    const id = window.setInterval(cycleNext, autoPlayMs);
    return () => window.clearInterval(id);
  }, [autoPlayMs, cycleNext, paused, reduce]);

  const handleDragEnd = (
    _e: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    const swipedFar = Math.abs(info.offset.x) > 75 || Math.abs(info.offset.y) > 70;
    const swipedFast = Math.abs(info.velocity.x) > 360;
    if (swipedFar || swipedFast) {
      cycleNext();
    }
  };

  return (
    <div
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      className={cn(
        "relative flex h-[236px] w-full max-w-[360px] select-none items-center justify-center pt-5",
        className
      )}
    >
      {deck.map((card, index) => {
        const isFront = index === 0;
        const depth = Math.min(index, 3);
        const y = -depth * 14;
        const scale = 1 - depth * 0.055;
        const opacity = index > 3 ? 0 : 1 - depth * 0.16;

        return (
          <motion.div
            key={card.id}
            style={{
              zIndex: deck.length - index,
            }}
            drag={isFront && !reduce ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.55}
            whileDrag={isFront ? { rotate: 4, scale: 1.02 } : undefined}
            onDragEnd={isFront ? handleDragEnd : undefined}
            onClick={isFront ? cycleNext : undefined}
            animate={{
              y,
              scale,
              opacity,
              rotate: isFront ? 0 : index % 2 === 0 ? 1.2 : -1.2,
            }}
            transition={
              reduce
                ? { duration: 0.12 }
                : { type: "spring", stiffness: 360, damping: 28, mass: 0.78 }
            }
            role={isFront ? "button" : undefined}
            tabIndex={isFront ? 0 : -1}
            aria-label={isFront ? `${card.title}. Click or drag to cycle deck.` : undefined}
            onKeyDown={
              isFront
                ? (e) => {
                    if (e.key === "Enter" || e.key === " " || e.key === "ArrowRight") {
                      e.preventDefault();
                      cycleNext();
                    }
                  }
                : undefined
            }
            className={cn(
              "absolute inset-x-0 bottom-0 flex h-[196px] flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-5 shadow-[0_14px_34px_rgba(0,0,0,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-white/14 dark:bg-zinc-900 dark:shadow-[0_18px_44px_rgba(0,0,0,0.55)]",
              isFront ? "cursor-grab active:cursor-grabbing" : "pointer-events-none"
            )}
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                {card.tag && (
                  <span
                    style={card.accent ? { color: card.accent } : undefined}
                    className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-zinc-500 dark:text-zinc-400"
                  >
                    {card.tag}
                  </span>
                )}
                <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                  {String(cards.findIndex((c) => c.id === card.id) + 1).padStart(2, "0")}/
                  {String(cards.length).padStart(2, "0")}
                </span>
              </div>
              <h3 className="mt-2.5 font-display text-[17.5px] font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
                {card.title}
              </h3>
              {card.description && (
                <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                  {card.description}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between pt-2 text-[12px] text-zinc-400">
              {card.footer ?? <span>Drag or click to cycle</span>}
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
