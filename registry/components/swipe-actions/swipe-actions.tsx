"use client";

import React, { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";

export interface SwipeAction {
  /** Unique id, passed back to onAction */
  id: string;
  /** Visible + accessible label */
  label: string;
  /** Icon element */
  icon: ReactNode;
  /** Background colour of the action (any CSS colour) */
  color: string;
}

export interface SwipeRowProps {
  /** Row content */
  children: ReactNode;
  /** Revealed by swiping right. The first one fires on a full swipe. */
  leading?: SwipeAction[];
  /** Revealed by swiping left. The first one fires on a full swipe. */
  trailing?: SwipeAction[];
  /** Called when an action fires. Return "keep" to snap the row back instead of flying it out. */
  onAction?: (id: string, side: "leading" | "trailing") => void | "keep";
  /** Width of each revealed action in px */
  actionWidth?: number;
  /** Fraction of the row width past which a full swipe commits */
  commitAt?: number;
  /** Peek the actions once when the row first scrolls into view, to teach the gesture */
  hint?: boolean;
  /** Additional classes for the sliding surface */
  className?: string;
}

const OPEN_EVENT = "swipe-row:open";
const SPRING = { type: "spring", stiffness: 520, damping: 42, mass: 0.9 } as const;

function rubber(over: number, dim: number) {
  return (1 - 1 / ((over * 0.55) / dim + 1)) * dim;
}

function ActionTray({
  actions,
  side,
  width,
  committing,
  actionWidth,
  onPress,
}: {
  actions: SwipeAction[];
  side: "leading" | "trailing";
  width: MotionValue<number>;
  committing: boolean;
  actionWidth: number;
  onPress: (a: SwipeAction) => void;
}) {
  const n = actions.length;
  // Labels fade and grow in as their slot opens, instead of sliding in already formed.
  const reveal = useTransform(width, [actionWidth * 0.25, actionWidth * n * 0.85], [0, 1], { clamp: true });
  const contentScale = useTransform(reveal, [0, 1], [0.6, 1]);
  // Outermost action sits against the screen edge.
  const ordered = side === "trailing" ? [...actions].reverse() : actions;
  return (
    <motion.div
      className={cn("absolute inset-y-0 flex overflow-hidden", side === "leading" ? "left-0" : "right-0 flex-row")}
      style={{ width }}
    >
      {ordered.map((a) => {
        const primary = a.id === actions[0].id;
        const share = committing ? (primary ? 100 : 0) : 100 / n;
        return (
          <motion.button
            key={a.id}
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => onPress(a)}
            animate={{ width: `${share}%` }}
            transition={{ type: "spring", stiffness: 600, damping: 40 }}
            className={cn(
              "relative flex h-full shrink-0 cursor-pointer items-center overflow-hidden text-white",
              side === "trailing" ? "justify-start pl-5" : "justify-end pr-5"
            )}
            style={{ background: a.color }}
          >
            <motion.span className="flex" style={{ opacity: reveal, scale: contentScale }}>
              <motion.span
                className="flex flex-col items-center gap-1"
                animate={{ scale: committing && primary ? 1.12 : 1 }}
                transition={{ type: "spring", stiffness: 700, damping: 18 }}
              >
                <span className="grid h-5 w-5 place-items-center">{a.icon}</span>
                <span className="whitespace-nowrap text-[10.5px] font-semibold tracking-[-0.01em]">{a.label}</span>
              </motion.span>
            </motion.span>
          </motion.button>
        );
      })}
    </motion.div>
  );
}

export function SwipeRow({
  children,
  leading = [],
  trailing = [],
  onAction,
  actionWidth = 76,
  commitAt = 0.55,
  hint = false,
  className,
}: SwipeRowProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const [committing, setCommitting] = useState<"leading" | "trailing" | null>(null);
  const [open, setOpen] = useState<"leading" | "trailing" | null>(null);
  const drag = useRef<{ x0: number; y0: number; start: number; axis: "x" | "y" | null; samples: { x: number; t: number }[] } | null>(null);
  const suppressClick = useRef(false);

  const leadW = leading.length * actionWidth;
  const trailW = trailing.length * actionWidth;
  const leadWidth = useTransform(x, (v) => Math.max(0, v));
  const trailWidth = useTransform(x, (v) => Math.max(0, -v));

  const rowWidth = () => rootRef.current?.offsetWidth ?? 360;

  const snapTo = (target: number, velocity = 0) =>
    animate(x, target, reduce ? { duration: 0 } : { ...SPRING, velocity });

  const close = () => {
    setOpen(null);
    setCommitting(null);
    void snapTo(0);
  };

  // One-time peek so people discover the gesture.
  useEffect(() => {
    if (!hint || reduce || !rootRef.current) return;
    const side = trailing.length ? -1 : leading.length ? 1 : 0;
    if (!side) return;
    let cancelled = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        window.setTimeout(async () => {
          if (cancelled || drag.current || x.get() !== 0) return;
          await animate(x, side * actionWidth * 0.9, { type: "spring", stiffness: 300, damping: 26 });
          await new Promise((r) => window.setTimeout(r, 380));
          if (!cancelled && !drag.current) void animate(x, 0, { type: "spring", stiffness: 360, damping: 22 });
        }, 650);
      },
      { threshold: 0.9 }
    );
    io.observe(rootRef.current);
    return () => {
      cancelled = true;
      io.disconnect();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Only one row open at a time.
  useEffect(() => {
    const onOther = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== uid && x.get() !== 0) close();
    };
    window.addEventListener(OPEN_EVENT, onOther);
    return () => window.removeEventListener(OPEN_EVENT, onOther);
  });

  // Tap outside an open row closes it.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  });

  const fire = async (action: SwipeAction, side: "leading" | "trailing") => {
    setCommitting(side);
    const off = (side === "leading" ? 1 : -1) * (rowWidth() + 40);
    await animate(x, off, reduce ? { duration: 0 } : { type: "spring", stiffness: 380, damping: 40 });
    const res = onAction?.(action.id, side);
    if (res === "keep") close();
  };

  const handlers = useRef({ move: (_e: PointerEvent) => {}, up: () => {} });
  handlers.current.move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x0;
    const dy = e.clientY - d.y0;
    if (!d.axis) {
      if (Math.hypot(dx, dy) < 6) return;
      d.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
      if (d.axis === "y") return endDrag();
      window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: uid }));
    }
    let next = d.start + dx;
    const w = rowWidth();
    if (next > 0 && !leading.length) next = rubber(next, 60);
    if (next < 0 && !trailing.length) next = -rubber(-next, 60);
    if (next > w) next = w + rubber(next - w, w);
    if (next < -w) next = -w - rubber(-w - next, w);
    x.set(next);
    const c = next > w * commitAt && leading.length ? "leading" : next < -w * commitAt && trailing.length ? "trailing" : null;
    setCommitting((prev) => (prev === c ? prev : c));
    const now = performance.now();
    d.samples.push({ x: e.clientX, t: now });
    while (d.samples.length > 2 && now - d.samples[0].t > 100) d.samples.shift();
  };
  handlers.current.up = () => {
    const d = drag.current;
    endDrag();
    if (!d || d.axis !== "x") return;
    suppressClick.current = true;
    window.setTimeout(() => (suppressClick.current = false), 0);
    const s = d.samples;
    if (performance.now() - s[s.length - 1].t > 80) s.splice(0, s.length - 1);
    const v = s.length > 1 ? ((s[s.length - 1].x - s[0].x) / Math.max(1, s[s.length - 1].t - s[0].t)) * 1000 : 0;
    const cur = x.get();

    if (committing) {
      void fire(committing === "leading" ? leading[0] : trailing[0], committing);
      return;
    }
    // Opening favours direction of travel; a fast flick toward closed always closes.
    if (cur > 0 && leading.length && (cur > leadW / 2 || v > 400) && v > -400) {
      setOpen("leading");
      void snapTo(leadW, v);
    } else if (cur < 0 && trailing.length && (cur < -trailW / 2 || v < -400) && v < 400) {
      setOpen("trailing");
      void snapTo(-trailW, v);
    } else {
      setOpen(null);
      void snapTo(0, v);
    }
  };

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
    x.stop();
    drag.current = { x0: e.clientX, y0: e.clientY, start: x.get(), axis: null, samples: [{ x: e.clientX, t: performance.now() }] };
    window.addEventListener("pointermove", winMove.current);
    window.addEventListener("pointerup", winUp.current);
    window.addEventListener("pointercancel", winUp.current);
  };

  const openSide = (side: "leading" | "trailing") => {
    window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: uid }));
    setOpen(side);
    void snapTo(side === "leading" ? leadW : -trailW);
  };

  return (
    <div
      ref={rootRef}
      className="relative overflow-hidden"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          close();
        }
      }}
    >
      {leading.length > 0 && (
        <ActionTray actions={leading} side="leading" width={leadWidth} committing={committing === "leading"} actionWidth={actionWidth} onPress={(a) => void fire(a, "leading")} />
      )}
      {trailing.length > 0 && (
        <ActionTray actions={trailing} side="trailing" width={trailWidth} committing={committing === "trailing"} actionWidth={actionWidth} onPress={(a) => void fire(a, "trailing")} />
      )}

      <motion.div
        style={{ x }}
        onPointerDown={onPointerDown}
        onClickCapture={(e) => {
          if (suppressClick.current) {
            // The click that ends a swipe shouldn't also press the row.
            e.preventDefault();
            e.stopPropagation();
            suppressClick.current = false;
          } else if (open) {
            // A tap on an open row just closes it.
            e.preventDefault();
            e.stopPropagation();
            close();
          }
        }}
        className={cn("relative touch-pan-y select-none", className)}
      >
        {children}
      </motion.div>

      {/* Keyboard and screen-reader access to the same actions */}
      <div className="sr-only focus-within:not-sr-only focus-within:absolute focus-within:inset-y-0 focus-within:right-2 focus-within:z-10 focus-within:flex focus-within:items-center focus-within:gap-1">
        {[...leading.map((a) => ({ a, side: "leading" as const })), ...trailing.map((a) => ({ a, side: "trailing" as const }))].map(({ a, side }) => (
          <button
            key={`${side}-${a.id}`}
            type="button"
            onFocus={() => openSide(side)}
            onClick={() => void fire(a, side)}
            className="rounded-md bg-zinc-900 px-2 py-1 text-[11px] font-medium text-white focus-visible:outline-2 focus-visible:outline-white"
          >
            {a.label}
          </button>
        ))}
      </div>
    </div>
  );
}
