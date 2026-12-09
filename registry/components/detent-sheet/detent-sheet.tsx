"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { cn } from "@/lib/utils";

export interface DetentSheetProps {
  /** Sheet content */
  children: ReactNode;
  /** Page shown behind the sheet; it recedes as the sheet rises */
  behind?: ReactNode;
  /** Sheet heights as fractions of the container, lowest first */
  detents?: number[];
  /** Controlled detent index */
  detent?: number;
  /** Initial detent index when uncontrolled */
  defaultDetent?: number;
  /** Called when the sheet settles on a detent */
  onDetentChange?: (index: number) => void;
  /** Content pinned above the scroll area (search bar, title) */
  header?: ReactNode;
  /** Accessible name for the sheet */
  label?: string;
  /** Additional classes for the outer container (give it a height) */
  className?: string;
}

const SPRING = { type: "spring", stiffness: 420, damping: 40, mass: 0.9 } as const;

function rubber(over: number, dim: number) {
  // iOS-style rubber band: resistance grows the further you pull.
  return (1 - 1 / ((over * 0.55) / dim + 1)) * dim;
}

export function DetentSheet({
  children,
  behind,
  detents = [0.16, 0.5, 0.94],
  detent: controlled,
  defaultDetent = 1,
  onDetentChange,
  header,
  label = "Sheet",
  className,
}: DetentSheetProps) {
  const reduce = Boolean(useReducedMotion());
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  const [index, setIndex] = useState(controlled ?? defaultDetent);
  const indexRef = useRef(index);
  const y = useMotionValue(10_000); // offset from the top of the fully-open sheet
  const drag = useRef<{ startY: number; startOffset: number; samples: { y: number; t: number }[]; moved: boolean; inScroll: boolean } | null>(null);

  const maxH = height * detents[detents.length - 1];
  const offsetFor = useCallback((i: number) => maxH - height * detents[i], [maxH, height, detents]);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setHeight(el.clientHeight));
    ro.observe(el);
    setHeight(el.clientHeight);
    return () => ro.disconnect();
  }, []);

  const settle = useCallback(
    (i: number, velocity = 0) => {
      indexRef.current = i;
      setIndex(i);
      onDetentChange?.(i);
      void animate(y, offsetFor(i), reduce ? { duration: 0 } : { ...SPRING, velocity });
    },
    [offsetFor, onDetentChange, reduce, y]
  );

  // First layout: place without animating.
  useLayoutEffect(() => {
    if (height) y.jump(offsetFor(indexRef.current));
  }, [height, offsetFor, y]);

  useEffect(() => {
    if (controlled === undefined || controlled === indexRef.current || !height) return;
    settle(controlled);
  }, [controlled, height, settle]);

  // Progress from the middle detent to the top one drives the backdrop.
  const midOffset = detents.length > 2 ? offsetFor(detents.length - 2) : offsetFor(0);
  const progress = useTransform(y, [midOffset, 0], [0, 1], { clamp: true });
  const behindScale = useTransform(progress, [0, 1], [1, 0.93]);
  const behindRadius = useTransform(progress, [0, 1], [0, 22]);
  const behindY = useTransform(progress, [0, 1], [0, 10]);
  const dim = useTransform(progress, [0, 1], [0, 0.5]);
  const sheetRadius = useTransform(progress, [0, 0.9, 1], [22, 22, 26]);

  const atTop = index === detents.length - 1;

  const suppressClick = useRef(false);
  const handlers = useRef<{ move: (e: PointerEvent) => void; up: () => void }>({ move: () => {}, up: () => {} });

  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dy = e.clientY - d.startY;
    if (!d.moved) {
      if (Math.abs(dy) < 4) return;
      if (d.inScroll && atTop && dy < 0) {
        endDrag(); // dragging up at full height = scroll the content instead
        return;
      }
      d.moved = true;
    }
    let next = d.startOffset + dy;
    const lowest = offsetFor(0);
    if (next < 0) next = -rubber(-next, height);
    if (next > lowest) next = lowest + rubber(next - lowest, height);
    y.set(next);
    const now = performance.now();
    d.samples.push({ y: e.clientY, t: now });
    while (d.samples.length > 2 && now - d.samples[0].t > 100) d.samples.shift();
  };

  const onPointerUp = () => {
    const d = drag.current;
    endDrag();
    if (!d || !d.moved) return;
    suppressClick.current = true;
    window.setTimeout(() => (suppressClick.current = false), 0);
    const smp = d.samples;
    if (performance.now() - smp[smp.length - 1].t > 80) smp.splice(0, smp.length - 1); // held still: no throw
    const dt = Math.max(1, smp[smp.length - 1].t - smp[0].t);
    const v = ((smp[smp.length - 1].y - smp[0].y) / dt) * 1000; // px/s, down is positive
    // Project where the flick would come to rest, then pick the nearest detent.
    const projected = y.get() + v * 0.18;
    let best = 0;
    detents.forEach((_, i) => {
      if (Math.abs(offsetFor(i) - projected) < Math.abs(offsetFor(best) - projected)) best = i;
    });
    settle(best, v);
  };

  handlers.current = { move: onPointerMove, up: onPointerUp };

  // Window listeners keep the drag alive when a fast flick leaves the sheet.
  const winMove = useRef((e: PointerEvent) => handlers.current.move(e));
  const winUp = useRef(() => handlers.current.up());
  const endDrag = () => {
    drag.current = null;
    window.removeEventListener("pointermove", winMove.current);
    window.removeEventListener("pointerup", winUp.current);
    window.removeEventListener("pointercancel", winUp.current);
  };
  useEffect(() => endDrag, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const inScroll = Boolean(scrollRef.current?.contains(e.target as Node));
    // At full height with the list scrolled, the content owns the gesture.
    if (inScroll && atTop && (scrollRef.current?.scrollTop ?? 0) > 0) return;
    if ((e.target as HTMLElement).closest("input, textarea, select, [data-no-drag]")) return;
    y.stop();
    suppressClick.current = false;
    drag.current = { startY: e.clientY, startOffset: y.get(), samples: [{ y: e.clientY, t: performance.now() }], moved: false, inScroll };
    window.addEventListener("pointermove", winMove.current);
    window.addEventListener("pointerup", winUp.current);
    window.addEventListener("pointercancel", winUp.current);
  };

  const onHandleKey = (e: React.KeyboardEvent) => {
    const i = indexRef.current;
    if (e.key === "ArrowUp") {
      e.preventDefault();
      settle(Math.min(detents.length - 1, i + 1));
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      settle(Math.max(0, i - 1));
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      settle(i === detents.length - 1 ? 0 : i + 1);
    }
  };

  return (
    <div ref={rootRef} className={cn("relative isolate overflow-hidden bg-black", className)}>
      {/* Behind */}
      <motion.div
        className="absolute inset-0 origin-top overflow-hidden"
        style={{ scale: behindScale, borderRadius: behindRadius, y: behindY }}
      >
        {behind}
        <motion.div className="pointer-events-none absolute inset-0 bg-black" style={{ opacity: dim }} />
      </motion.div>

      {/* Sheet */}
      {height > 0 && (
        <motion.section
          aria-label={label}
          className="absolute inset-x-0 z-10 touch-none bg-white/95 shadow-[0_-1px_0_rgba(0,0,0,0.04),0_-12px_40px_-8px_rgba(0,0,0,0.25)] backdrop-blur-2xl backdrop-saturate-150 dark:bg-zinc-900/[0.97] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_-16px_50px_-10px_rgba(0,0,0,0.8)]"
          style={{ height: maxH + height, y, borderTopLeftRadius: sheetRadius, borderTopRightRadius: sheetRadius, top: height - maxH }}
          onPointerDown={onPointerDown}
          onClickCapture={(e) => {
            if (suppressClick.current) {
              // A drag that ended over a button shouldn't also press it.
              suppressClick.current = false;
              e.preventDefault();
              e.stopPropagation();
            }
          }}
        >
          <div className="flex flex-col" style={{ height: maxH }}>
          <button
            type="button"
            aria-label={`Resize ${label.toLowerCase()}`}
            aria-description="Use the up and down arrow keys to resize"
            onKeyDown={onHandleKey}
            onClick={(e) => {
              if (e.detail === 0) return; // keyboard handled above
              settle(indexRef.current === detents.length - 1 ? 0 : indexRef.current + 1);
            }}
            className="group mx-auto flex h-6 w-16 shrink-0 cursor-grab items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-zinc-400 active:cursor-grabbing"
          >
            <span className="h-[5px] w-9 rounded-full bg-zinc-300 transition-colors group-hover:bg-zinc-400 dark:bg-zinc-600 dark:group-hover:bg-zinc-500" />
          </button>
          {header && <div className="shrink-0 px-4 pb-2">{header}</div>}
          <div
            ref={scrollRef}
            className={cn(
              "min-h-0 flex-1 overscroll-contain px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
              atTop ? "overflow-y-auto touch-pan-y" : "overflow-hidden"
            )}
          >
            {children}
          </div>
          </div>
        </motion.section>
      )}
    </div>
  );
}
