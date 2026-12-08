"use client";
/* eslint-disable @next/next/no-img-element -- plain <img> so the component runs in any React app */

import React, { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FanGalleryCard {
  id: string;
  title: string;
  category: string;
  metric: string;
  /** Surface background class (shown behind / instead of the image) */
  surface: string;
  /** Subtle indicator dot color */
  dot: string;
  /** Optional cover image URL */
  image?: string;
}

export interface FanGalleryProps {
  /** 3 to 7 showcase cards */
  cards: FanGalleryCard[];
  /** Initial focused card index */
  defaultIndex?: number;
  /** Additional CSS classes */
  className?: string;
}

const SPRING = { type: "spring", stiffness: 260, damping: 26, mass: 0.9 } as const;

export function FanGallery({ cards, defaultIndex = 2, className }: FanGalleryProps) {
  const reduce = Boolean(useReducedMotion());
  const [active, setActive] = useState(
    Math.min(Math.max(defaultIndex, 0), Math.max(cards.length - 1, 0))
  );
  const [hovered, setHovered] = useState<number | null>(null);
  const [dir, setDir] = useState<1 | -1>(1);

  if (cards.length === 0) return null;

  const focused = cards[active];

  const go = (i: number) => {
    setDir(i >= active ? 1 : -1);
    setActive(i);
  };
  const step = (d: -1 | 1) => {
    setDir(d);
    setActive((i) => (i + d + cards.length) % cards.length);
  };

  return (
    <div
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label="Showcase"
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") step(-1);
        if (e.key === "ArrowRight") step(1);
      }}
      className={cn(
        "relative flex w-full max-w-[660px] flex-col items-center overflow-hidden rounded-[24px] border border-white/[0.07] bg-zinc-950 px-4 pb-5 pt-8 text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_30px_80px_-24px_rgba(0,0,0,0.75)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500",
        className
      )}
    >
      {/* Ambient floor light */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 left-1/2 h-24 w-[420px] -translate-x-1/2 rounded-[50%] bg-white/[0.05] blur-2xl"
      />

      <div className="relative flex h-[300px] w-full items-start justify-center pt-1" style={{ perspective: 1200 }}>
        {cards.map((card, i) => {
          const offset = i - active;
          const abs = Math.abs(offset);
          const isFront = offset === 0;

          // Hover parts the fan: cards on either side of the hovered one lean away.
          let spread = 0;
          if (hovered !== null && hovered !== active && !isFront) {
            if (i === hovered) spread = 0;
            else spread = Math.sign(i - hovered) * 18;
          }
          const isHovered = hovered === i && !isFront;

          const x = offset * 82 + spread;
          const y = abs * 16 + (isHovered ? -22 : 0);
          const rotate = offset * 8 + (isHovered ? -offset * 2 : 0);
          const scale = isFront ? 1 : Math.max(0.8, 1 - abs * 0.07);
          const zIndex = 50 - abs * 2 + (isHovered ? 1 : 0);

          return (
            <motion.button
              key={card.id}
              type="button"
              onClick={() => go(i)}
              onPointerEnter={() => setHovered(i)}
              onPointerLeave={() => setHovered(null)}
              aria-label={`Show ${card.title}`}
              aria-current={isFront}
              tabIndex={-1}
              initial={reduce ? false : { y: 80, opacity: 0, rotate: 0 }}
              animate={{
                x,
                y,
                rotate,
                scale,
                opacity: abs > 2 ? 0 : 1,
                transition: reduce ? { duration: 0 } : { ...SPRING, delay: 0 },
              }}
              whileTap={reduce ? undefined : { scale: scale * 0.97 }}
              style={{ zIndex, transformOrigin: "50% 120%" }}
              className={cn(
                "absolute h-[250px] w-[188px] cursor-pointer overflow-hidden rounded-[18px] p-[5px] text-left",
                "bg-[linear-gradient(180deg,#2a2a2e,#141416)] shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_1px_2px_rgba(0,0,0,0.6),0_24px_48px_-16px_rgba(0,0,0,0.8)]"
              )}
            >
              <div className={cn("relative size-full overflow-hidden rounded-[13px]", card.surface)}>
                {card.image && (
                  <motion.img
                    src={card.image}
                    alt=""
                    draggable={false}
                    animate={{ scale: isFront ? 1.04 : 1.14 }}
                    transition={reduce ? { duration: 0 } : { duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-0 size-full object-cover"
                  />
                )}
                {/* Matte darkening for cards out of focus */}
                <motion.div
                  className="absolute inset-0 bg-zinc-950"
                  animate={{ opacity: isFront ? 0 : isHovered ? 0.15 : 0.4 }}
                  transition={{ duration: 0.4 }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/5 to-black/20" />
                <div className="absolute inset-0 rounded-[13px] ring-1 ring-inset ring-white/10" />

                <div className="absolute inset-x-3 top-3 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-black/35 px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-[0.14em] text-white/85 ring-1 ring-inset ring-white/10 backdrop-blur-md">
                    <span className={cn("h-1.5 w-1.5 rounded-full", card.dot)} />
                    {card.category}
                  </span>
                  <span className="font-mono text-[9.5px] tabular-nums text-white/60">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>

                <div className="absolute inset-x-3 bottom-3">
                  <div className="font-display text-[16px] font-semibold leading-tight tracking-[-0.025em] text-white">
                    {card.title}
                  </div>
                  <motion.div
                    animate={{ opacity: isFront ? 1 : 0, y: isFront ? 0 : 6 }}
                    transition={{ duration: 0.35, delay: isFront ? 0.15 : 0 }}
                    className="mt-0.5 font-mono text-[10.5px] tabular-nums text-white/65"
                  >
                    {card.metric}
                  </motion.div>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Caption & controls */}
      <div className="relative z-10 mt-3 flex w-full max-w-[440px] items-center justify-between gap-3 rounded-full border border-white/[0.07] bg-white/[0.03] py-1.5 pl-4 pr-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
        <div className="flex min-w-0 items-center gap-2.5 overflow-hidden">
          <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", focused.dot)} />
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.span
              key={focused.id}
              custom={dir}
              initial={{ opacity: 0, y: dir * 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: dir * -10, filter: "blur(4px)", transition: { duration: 0.12 } }}
              transition={{ type: "spring", bounce: 0.15, visualDuration: 0.3 }}
              className="truncate text-[13px] font-medium tracking-[-0.01em] text-zinc-100"
            >
              {focused.title}
            </motion.span>
          </AnimatePresence>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <div className="mr-1 flex items-center gap-1" aria-hidden="true">
            {cards.map((c, i) => (
              <motion.span
                key={c.id}
                animate={{ width: i === active ? 14 : 4, opacity: i === active ? 1 : 0.35 }}
                transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }}
                className="h-1 rounded-full bg-zinc-200"
              />
            ))}
          </div>
          <button
            type="button"
            aria-label="Previous card"
            onClick={() => step(-1)}
            className="grid h-7 w-7 cursor-pointer place-items-center rounded-full bg-white/[0.06] text-zinc-300 transition-colors hover:bg-white/[0.12] hover:text-white focus-visible:outline-2 focus-visible:outline-zinc-400 active:scale-95"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Next card"
            onClick={() => step(1)}
            className="grid h-7 w-7 cursor-pointer place-items-center rounded-full bg-white/[0.06] text-zinc-300 transition-colors hover:bg-white/[0.12] hover:text-white focus-visible:outline-2 focus-visible:outline-zinc-400 active:scale-95"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
