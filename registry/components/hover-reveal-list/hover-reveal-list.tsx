"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform, useVelocity } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export type RevealItem = {
  id: string;
  title: string;
  /** Short line on the right, e.g. "Residential · 2026". */
  meta?: string;
  /** Preview image URL. */
  image: string;
  imageAlt?: string;
  href?: string;
};

export interface HoverRevealListProps {
  items: RevealItem[];
  /** Show 01, 02… before each title. Default true. */
  numbered?: boolean;
  /** Preview width in px. Default 300. */
  previewWidth?: number;
  /** Preview aspect ratio (width / height). Default 4 / 3. */
  previewAspect?: number;
  onSelect?: (item: RevealItem) => void;
  className?: string;
}

/**
 * An editorial index of projects or articles. Hovering a row brings up its image, which
 * follows the cursor on a soft spring and leans with your movement; moving to another row
 * wipes the next image in from below. The other rows dim so the one under the cursor
 * reads first. Keyboard focus shows the preview beside the focused row, and on touch
 * screens each row shows a small thumbnail instead.
 */
export function HoverRevealList({
  items,
  numbered = true,
  previewWidth = 300,
  previewAspect = 4 / 3,
  onSelect,
  className,
}: HoverRevealListProps) {
  const reduce = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState<number | null>(null);
  const [mode, setMode] = useState<"pointer" | "focus">("pointer");
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 220, damping: 26, mass: 0.6 });
  const sy = useSpring(my, { stiffness: 220, damping: 26, mass: 0.6 });
  const vx = useVelocity(sx);
  const rotate = useTransform(vx, [-1500, 0, 1500], [-7, 0, 7], { clamp: true });
  const ph = previewWidth / previewAspect;

  useEffect(() => {
    items.forEach((it) => {
      const img = new Image();
      img.src = it.image;
    });
  }, [items]);

  const place = (x: number, y: number, jump = false) => {
    mx.set(x);
    my.set(y);
    if (jump || reduce) {
      sx.jump(x);
      sy.jump(y);
    }
  };

  const fromPointer = (e: React.PointerEvent) => {
    const r = root.current!.getBoundingClientRect();
    const x = Math.min(Math.max(e.clientX - r.left + 24, 0), r.width - previewWidth * 0.4);
    const y = e.clientY - r.top - ph / 2;
    place(x, y, active === null);
  };

  const fromRow = (el: HTMLElement) => {
    const r = root.current!.getBoundingClientRect();
    const rr = el.getBoundingClientRect();
    place(r.width - previewWidth - 120, rr.top - r.top + rr.height / 2 - ph / 2, active === null);
  };

  const shown = active !== null;

  return (
    <div
      ref={root}
      className={cn("relative", className)}
      onPointerLeave={(e) => {
        if (e.pointerType === "mouse") setActive(null);
      }}
    >
      <ul role="list" className="relative z-10">
        {items.map((it, i) => {
          const on = active === i;
          const dim = shown && !on;
          const Tag = it.href ? "a" : "button";
          return (
            <li key={it.id} className="border-t border-current/10 last:border-b">
              <Tag
                {...(it.href ? { href: it.href } : { type: "button" as const })}
                onPointerEnter={(e: React.PointerEvent) => {
                  if (e.pointerType !== "mouse") return;
                  setMode("pointer");
                  fromPointer(e);
                  setActive(i);
                }}
                onPointerMove={(e: React.PointerEvent) => e.pointerType === "mouse" && fromPointer(e)}
                onFocus={(e: React.FocusEvent<HTMLElement>) => {
                  if (!e.currentTarget.matches(":focus-visible")) return;
                  setMode("focus");
                  fromRow(e.currentTarget);
                  setActive(i);
                }}
                onBlur={() => mode === "focus" && setActive(null)}
                onClick={() => onSelect?.(it)}
                className="group flex w-full cursor-pointer items-center gap-4 py-5 text-left outline-none focus-visible:bg-current/[0.04] sm:gap-6 sm:py-6"
              >
                {numbered && (
                  <span
                    className={cn(
                      "w-7 shrink-0 font-mono text-[12px] tabular-nums transition-opacity duration-300",
                      dim ? "opacity-20" : "opacity-45",
                    )}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                )}
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate text-[clamp(24px,4.2vw,44px)] font-medium leading-[1.05] tracking-[-0.035em] transition-[opacity,transform] duration-300 ease-out",
                    dim && "opacity-25",
                    on && !reduce && "translate-x-2",
                  )}
                >
                  {it.title}
                </span>
                {it.meta && (
                  <span className={cn("hidden shrink-0 text-[13px] transition-opacity duration-300 sm:block", dim ? "opacity-20" : "opacity-55")}>
                    {it.meta}
                  </span>
                )}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.image} alt="" className="hidden h-12 w-16 shrink-0 rounded-md object-cover [@media(hover:none)]:block" />
                <ArrowUpRight
                  className={cn(
                    "h-5 w-5 shrink-0 transition-[opacity,transform] duration-300 [@media(hover:none)]:hidden",
                    on ? "translate-x-0 opacity-100" : "-translate-x-1 opacity-0",
                  )}
                />
              </Tag>
            </li>
          );
        })}
      </ul>

      <motion.div
        aria-hidden
        style={{ x: sx, y: sy, rotate: reduce || mode === "focus" ? 0 : rotate, width: previewWidth, height: ph }}
        animate={{ opacity: shown ? 1 : 0, scale: shown ? 1 : 0.85 }}
        transition={{ type: "spring", bounce: 0.15, visualDuration: 0.3 }}
        className="pointer-events-none absolute left-0 top-0 z-20 overflow-hidden rounded-xl shadow-[0_24px_60px_-20px_rgba(20,15,10,0.5),0_0_0_1px_rgba(20,15,10,0.06)] [@media(hover:none)]:hidden"
      >
        <AnimatePresence initial={false}>
          {active !== null && (
            <motion.img
              key={items[active].id}
              src={items[active].image}
              alt={items[active].imageAlt ?? ""}
              initial={reduce ? { opacity: 0 } : { clipPath: "inset(100% 0% 0% 0%)", scale: 1.15 }}
              animate={reduce ? { opacity: 1 } : { clipPath: "inset(0% 0% 0% 0%)", scale: 1 }}
              exit={{ opacity: 0, transition: { delay: 0.35, duration: 0.01 } }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
