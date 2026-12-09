"use client";

import React, { useRef, useState, type ReactNode } from "react";
import {
  motion,
  Reorder,
  useAnimationControls,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TiltReorderProps<T> {
  /** Items in their current order */
  items: T[];
  /** Called with the new order while dragging or moving with the keyboard */
  onReorder: (items: T[]) => void;
  /** Stable key for an item */
  getKey: (item: T) => string;
  /** Short name used in screen-reader announcements */
  getLabel?: (item: T) => string;
  /** Card content */
  renderItem: (item: T, state: { dragging: boolean; grabbed: boolean }) => ReactNode;
  /** Maximum tilt in degrees while dragging */
  maxTilt?: number;
  /** Classes for each card surface. The lifted card gets `data-dragging`, so `data-[dragging]:bg-…` restyles it. */
  cardClassName?: string;
  /** Additional classes for the list */
  className?: string;
}

function TiltCard<T>({
  item,
  id,
  label,
  index,
  count,
  grabbed,
  onGrab,
  onMove,
  onDrop,
  onCancel,
  maxTilt,
  cardClassName,
  children,
}: {
  item: T;
  id: string;
  label: string;
  index: number;
  count: number;
  grabbed: boolean;
  onGrab: () => void;
  onMove: (dir: -1 | 1) => void;
  onDrop: () => void;
  onCancel: () => void;
  maxTilt: number;
  cardClassName?: string;
  children: (dragging: boolean) => ReactNode;
}) {
  const reduce = Boolean(useReducedMotion());
  const [dragging, setDragging] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const vx = useVelocity(x);
  const vy = useVelocity(y);
  // Tilt follows sideways speed (and a little vertical), like a card held by its top edge.
  const tiltTarget = useTransform(() => {
    const t = vx.get() / 45 + vy.get() / 700;
    return Math.max(-maxTilt, Math.min(maxTilt, t));
  });
  const rotate = useSpring(tiltTarget, { stiffness: 420, damping: 24, mass: 0.5 });
  const body = useAnimationControls();

  return (
    <Reorder.Item
      value={item}
      id={id}
      data-key={id}
      style={{ x, y, position: "relative", zIndex: dragging || grabbed ? 20 : 1 }}
      drag
      dragSnapToOrigin
      dragElastic={0.12}
      dragTransition={{ bounceStiffness: 500, bounceDamping: 32 }}
      onDragStart={() => {
        setDragging(true);
        if (!reduce) void body.start({ scale: 1.035, transition: { type: "spring", stiffness: 500, damping: 30 } });
      }}
      onDragEnd={() => {
        setDragging(false);
        if (!reduce) void body.start({ scale: [1.035, 0.975, 1], transition: { duration: 0.42, times: [0, 0.35, 1], ease: "easeOut" } });
      }}
      transition={{ type: "spring", stiffness: 520, damping: 40 }}
      className="list-none touch-none"
    >
      <motion.div
        animate={body}
        data-dragging={dragging || grabbed ? "" : undefined}
        style={{ rotate: reduce ? 0 : rotate, transformOrigin: "50% 20%" }}
        className={cn(
          "group/card relative cursor-grab overflow-hidden rounded-[14px] bg-white transition-[box-shadow,background-color] duration-300 active:cursor-grabbing dark:bg-zinc-900",
          dragging || grabbed
            ? "shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_24px_50px_-12px_rgba(0,0,0,0.35)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12),inset_0_1px_0_rgba(255,255,255,0.08),0_24px_50px_-12px_rgba(0,0,0,0.9),0_8px_16px_-6px_rgba(0,0,0,0.6)]"
            : "shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.06)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.06),inset_0_1px_0_rgba(255,255,255,0.03),0_1px_2px_rgba(0,0,0,0.5)]",
          cardClassName
        )}
      >
        <div className="flex items-stretch">
          <button
            type="button"
            aria-label={`Reorder ${label}`}
            aria-pressed={grabbed}
            aria-describedby="tilt-reorder-help"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              if (e.detail === 0) return; // keyboard path handles Space/Enter
              (grabbed ? onDrop : onGrab)();
            }}
            onKeyDown={(e) => {
              if (e.key === " " || e.key === "Enter") {
                e.preventDefault();
                (grabbed ? onDrop : onGrab)();
              } else if (grabbed && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
                e.preventDefault();
                onMove(e.key === "ArrowUp" ? -1 : 1);
              } else if (grabbed && (e.key === "Escape" || e.key === "Tab")) {
                if (e.key === "Escape") e.preventDefault();
                onCancel();
              }
            }}
            className={cn(
              "grid w-7 shrink-0 cursor-grab place-items-center rounded-l-[14px] text-zinc-400 opacity-60 transition-[color,opacity] group-hover/card:opacity-100 hover:text-zinc-700 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sky-400 dark:text-zinc-600 dark:hover:text-zinc-300",
              (grabbed || dragging) && "text-sky-500 opacity-100 dark:text-sky-300"
            )}
          >
            <GripVertical className="h-3.5 w-3.5" />
            <span className="sr-only">
              , position {index + 1} of {count}
            </span>
          </button>
          <div className="min-w-0 flex-1">{children(dragging)}</div>
        </div>
      </motion.div>
    </Reorder.Item>
  );
}

export function TiltReorder<T>({
  items,
  onReorder,
  getKey,
  getLabel = getKey,
  renderItem,
  maxTilt = 7,
  cardClassName,
  className,
}: TiltReorderProps<T>) {
  const [grabbedId, setGrabbedId] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");
  const original = useRef<T[] | null>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const refocus = (id: string) =>
    requestAnimationFrame(() =>
      listRef.current?.querySelector<HTMLButtonElement>(`[data-key="${CSS.escape(id)}"] button[aria-describedby]`)?.focus()
    );

  return (
    <>
      <Reorder.Group axis="y" values={items} onReorder={onReorder} ref={listRef} className={cn("flex flex-col gap-2", className)}>
        {items.map((item, i) => {
          const id = getKey(item);
          const label = getLabel(item);
          return (
              <TiltCard
                key={id}
                item={item}
                id={id}
                label={label}
                index={i}
                count={items.length}
                grabbed={grabbedId === id}
                maxTilt={maxTilt}
                cardClassName={cardClassName}
                onGrab={() => {
                  original.current = items;
                  setGrabbedId(id);
                  setAnnounce(`Picked up ${label}. Position ${i + 1} of ${items.length}. Use the arrow keys to move, Space to drop, Escape to cancel.`);
                }}
                onMove={(dir) => {
                  const to = i + dir;
                  if (to < 0 || to >= items.length) return;
                  const next = [...items];
                  next.splice(i, 1);
                  next.splice(to, 0, item);
                  onReorder(next);
                  setAnnounce(`${label}, position ${to + 1} of ${items.length}.`);
                  refocus(id);
                }}
                onDrop={() => {
                  setGrabbedId(null);
                  original.current = null;
                  setAnnounce(`Dropped ${label} at position ${i + 1} of ${items.length}.`);
                }}
                onCancel={() => {
                  if (original.current) onReorder(original.current);
                  original.current = null;
                  setGrabbedId(null);
                  setAnnounce(`Reorder cancelled. ${label} returned to its place.`);
                  refocus(id);
                }}
              >
                {(dragging) => renderItem(item, { dragging, grabbed: grabbedId === id })}
              </TiltCard>
          );
        })}
      </Reorder.Group>
      <p id="tilt-reorder-help" className="sr-only">
        Press Space to pick up. Use the arrow keys to move. Press Space again to drop, or Escape to cancel.
      </p>
      <p aria-live="assertive" className="sr-only">
        {announce}
      </p>
    </>
  );
}
