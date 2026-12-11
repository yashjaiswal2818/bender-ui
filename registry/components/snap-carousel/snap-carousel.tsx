"use client";

import React, { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SnapCarouselProps<T> {
  items: T[];
  renderItem: (item: T, index: number) => ReactNode;
  /** Accessible name for the carousel, e.g. "Featured stays". */
  label: string;
  /** Card width as a CSS length. Default "min(78%, 320px)". */
  itemWidth?: string;
  /** Gap between cards in px. Default 16. */
  gap?: number;
  /** Content on the left of the control row, e.g. a heading. */
  header?: ReactNode;
  /** "start" lines cards up from the left edge, like a shelf; "center" centres the current card. Default "start". */
  align?: "start" | "center";
  /** Space before the first card and after the last in "start" mode, in px. Default 24. */
  inset?: number;
  /** How much cards recede as they leave focus (0 turns it off). Default 1. */
  depth?: number;
  className?: string;
}

/**
 * A horizontal carousel built on native scroll snapping, so trackpads, touch and scroll
 * wheels all feel right. Cards ease into focus as they reach the centre and the others
 * recede slightly. On desktop you can also drag it with the mouse and flick it; it settles
 * on the nearest card. Arrow buttons, a position bar, and the arrow keys on the focused
 * track move one card at a time, and nothing moves on its own.
 */
export function SnapCarousel<T>({
  items,
  renderItem,
  label,
  itemWidth = "min(78%, 320px)",
  gap = 16,
  header,
  align = "start",
  inset = 24,
  depth = 1,
  className,
}: SnapCarouselProps<T>) {
  const reduce = useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [edges, setEdges] = useState({ start: true, end: false });
  const drag = useRef<{ x: number; left: number; t: number; vx: number; moved: boolean } | null>(null);
  const raf = useRef(0);

  const paint = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const anchor = align === "center" ? el.scrollLeft + el.clientWidth / 2 : el.scrollLeft + inset;
    let best = 0;
    let bestD = Infinity;
    cards.current.forEach((c, i) => {
      if (!c) return;
      const ref = align === "center" ? c.offsetLeft + c.offsetWidth / 2 : c.offsetLeft;
      const d = (ref - anchor) / (c.offsetWidth + gap);
      if (Math.abs(d) < bestD) {
        bestD = Math.abs(d);
        best = i;
      }
      if (!reduce && depth > 0) {
        // Centre mode: recede with distance from the middle. Start mode: recede only as a card slides off either edge.
        let k: number;
        if (align === "center") k = Math.min(Math.abs(d), 1.5) * depth;
        else {
          const left = c.offsetLeft - el.scrollLeft;
          const right = left + c.offsetWidth;
          const visible = Math.max(0, Math.min(right, el.clientWidth) - Math.max(left, 0)) / c.offsetWidth;
          k = (1 - visible) * 1.4 * depth;
        }
        const inner = c.firstElementChild as HTMLElement | null;
        if (inner) {
          inner.style.transform = `scale(${(1 - k * 0.06).toFixed(4)})`;
          inner.style.opacity = (1 - k * 0.28).toFixed(3);
        }
      }
    });
    setActive(best);
    setEdges({ start: el.scrollLeft < 4, end: el.scrollLeft > el.scrollWidth - el.clientWidth - 4 });
  }, [gap, depth, reduce, align, inset]);

  useEffect(() => {
    paint();
    const el = track.current;
    if (!el) return;
    const ro = new ResizeObserver(paint);
    ro.observe(el);
    return () => ro.disconnect();
  }, [paint, items.length]);

  const go = (i: number) => {
    const el = track.current;
    const c = cards.current[Math.max(0, Math.min(items.length - 1, i))];
    if (!el || !c) return;
    const left = align === "center" ? c.offsetLeft + c.offsetWidth / 2 - el.clientWidth / 2 : c.offsetLeft - inset;
    el.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
  };

  const btn =
    "grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-white text-stone-700 shadow-[0_0_0_1px_rgba(28,25,23,0.1),0_1px_2px_rgba(28,25,23,0.06)] transition-[opacity,transform,color] hover:text-stone-950 active:scale-95 disabled:cursor-default disabled:opacity-35 dark:bg-stone-800 dark:text-stone-200 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)]";

  return (
    <section aria-roledescription="carousel" aria-label={label} className={cn("w-full", className)}>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div className="min-w-0">{header}</div>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" className={btn} aria-label="Previous" disabled={edges.start} onClick={() => go(active - 1)}>
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" className={btn} aria-label="Next" disabled={edges.end} onClick={() => go(active + 1)}>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={track}
        tabIndex={0}
        onScroll={() => {
          cancelAnimationFrame(raf.current);
          raf.current = requestAnimationFrame(paint);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            go(active + (e.key === "ArrowRight" ? 1 : -1));
          }
        }}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || e.button !== 0) return;
          const el = track.current!;
          drag.current = { x: e.clientX, left: el.scrollLeft, t: performance.now(), vx: 0, moved: false };
          el.style.scrollSnapType = "none";
          el.style.scrollBehavior = "auto";
        }}
        onPointerMove={(e) => {
          const g = drag.current;
          if (!g) return;
          const dx = e.clientX - g.x;
          if (!g.moved && Math.abs(dx) > 4) {
            g.moved = true;
            track.current!.setPointerCapture(e.pointerId);
          }
          if (!g.moved) return;
          const now = performance.now();
          const next = g.left - dx;
          g.vx = (next - track.current!.scrollLeft) / Math.max(1, now - g.t);
          g.t = now;
          track.current!.scrollLeft = next;
        }}
        onPointerUp={() => {
          const g = drag.current;
          drag.current = null;
          const el = track.current!;
          if (!g || !g.moved) {
            el.style.scrollSnapType = "";
            el.style.scrollBehavior = "";
            return;
          }
          el.dataset.dragged = "1";
          setTimeout(() => delete el.dataset.dragged, 0);
          // Coast in the direction of the flick, then let snapping take the nearest card.
          const target = el.scrollLeft + g.vx * 180;
          el.style.scrollSnapType = "";
          el.style.scrollBehavior = "";
          const mid = align === "center" ? target + el.clientWidth / 2 : target + inset;
          let best = 0;
          let bestD = Infinity;
          cards.current.forEach((c, i) => {
            if (!c) return;
            const d = Math.abs((align === "center" ? c.offsetLeft + c.offsetWidth / 2 : c.offsetLeft) - mid);
            if (d < bestD) {
              bestD = d;
              best = i;
            }
          });
          go(best);
        }}
        onClickCapture={(e) => {
          // A drag should not count as a click on the card underneath.
          if ((e.currentTarget as HTMLElement).dataset.dragged === "1") e.preventDefault();
        }}
        style={{ gap, scrollPaddingInline: align === "start" ? inset : undefined }}
        className="flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-2xl outline-none [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-stone-400 [&::-webkit-scrollbar]:hidden"
      >
        <div aria-hidden className="shrink-0" style={{ width: align === "center" ? `calc(50% - ${itemWidth} / 2 - ${gap}px)` : Math.max(0, inset - gap) }} />
        {items.map((it, i) => (
          <div
            key={i}
            ref={(el) => {
              cards.current[i] = el;
            }}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${items.length}`}
            className={cn("shrink-0", align === "center" ? "snap-center" : "snap-start")}
            style={{ width: itemWidth }}
          >
            <div className="origin-center transition-[transform,opacity] duration-150 ease-out will-change-transform">{renderItem(it, i)}</div>
          </div>
        ))}
        <div aria-hidden className="shrink-0" style={{ width: align === "center" ? `calc(50% - ${itemWidth} / 2 - ${gap}px)` : Math.max(0, inset - gap) }} />
      </div>

      <div className="mt-5 flex items-center justify-center gap-1.5" aria-hidden>
        {items.map((_, i) => (
          <button
            key={i}
            type="button"
            tabIndex={-1}
            onClick={() => go(i)}
            className="group grid h-4 cursor-pointer place-items-center px-0.5"
          >
            <motion.span
              animate={{ width: i === active ? 22 : 6, opacity: i === active ? 1 : 0.35 }}
              transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }}
              className="block h-1.5 rounded-full bg-stone-800 group-hover:opacity-70 dark:bg-stone-200"
            />
          </button>
        ))}
      </div>
      <p className="sr-only" aria-live="polite">
        {`Item ${active + 1} of ${items.length}`}
      </p>
    </section>
  );
}
