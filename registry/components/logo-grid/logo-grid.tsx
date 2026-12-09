"use client";

import React, { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface GridLogo {
  /** Company name, used as the accessible label */
  name: string;
  /** The mark: an <img>, an inline SVG or a styled wordmark */
  logo: ReactNode;
}

export interface LogoGridProps {
  /** All logos. Anything beyond the visible cells rotates in. */
  logos: GridLogo[];
  /** Visible cells */
  cells?: number;
  /** Columns on wide screens */
  columns?: number;
  /** Milliseconds between swaps */
  interval?: number;
  /** Additional classes for the grid */
  className?: string;
}

export function LogoGrid({ logos, cells = 8, columns = 4, interval = 1800, className }: LogoGridProps) {
  const reduce = Boolean(useReducedMotion());
  const rootRef = useRef<HTMLDivElement>(null);
  const count = Math.min(cells, logos.length);
  const [shown, setShown] = useState(() => Array.from({ length: count }, (_, i) => i));
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(false);
  const lastCell = useRef(-1);
  const cursor = useRef(count);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (reduce || hovered || !visible || logos.length <= count) return;
    const t = window.setInterval(() => {
      setShown((cur) => {
        // A different cell each time, never the one that just changed.
        let cell = Math.floor(Math.random() * count);
        if (cell === lastCell.current) cell = (cell + 1 + Math.floor(Math.random() * (count - 1))) % count;
        lastCell.current = cell;
        // Next logo in the queue that isn't already on screen.
        let next = cursor.current % logos.length;
        let guard = 0;
        while (cur.includes(next) && guard++ < logos.length) next = (next + 1) % logos.length;
        cursor.current = next + 1;
        const out = [...cur];
        out[cell] = next;
        return out;
      });
    }, interval);
    return () => window.clearInterval(t);
  }, [reduce, hovered, visible, logos.length, count, interval]);

  return (
    <div
      ref={rootRef}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      className={cn(
        "grid grid-cols-2 overflow-hidden rounded-2xl bg-zinc-200/70 gap-px ring-1 ring-zinc-200 sm:grid-cols-[repeat(var(--cols),minmax(0,1fr))] dark:bg-white/[0.06] dark:ring-white/[0.06]",
        className
      )}
      style={{ ["--cols" as string]: columns }}
    >
      {shown.map((li, cell) => {
        const l = logos[li];
        return (
          <div key={cell} className="group relative h-24 overflow-hidden bg-white dark:bg-[#0c0c0e]">
            <AnimatePresence initial={false} mode="popLayout">
              <motion.div
                key={l.name}
                role="img"
                aria-label={l.name}
                className="absolute inset-0 grid place-items-center text-zinc-500 transition-colors duration-300 group-hover:text-zinc-900 dark:text-zinc-500 dark:group-hover:text-zinc-100"
                initial={{ y: "60%", opacity: 0, filter: "blur(6px)" }}
                animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
                exit={{ y: "-60%", opacity: 0, filter: "blur(6px)" }}
                transition={{ type: "spring", bounce: 0.15, visualDuration: 0.6 }}
              >
                {l.logo}
              </motion.div>
            </AnimatePresence>
            {/* Soft light that follows the hovered cell */}
            <span className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_120%,rgba(0,0,0,0.04),transparent)] opacity-0 transition-opacity duration-300 group-hover:opacity-100 dark:bg-[radial-gradient(60%_80%_at_50%_120%,rgba(255,255,255,0.06),transparent)]" />
          </div>
        );
      })}
    </div>
  );
}
