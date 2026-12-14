"use client";

import React, { useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface SplitPaneItem {
  /** Unique name for the pane. It labels the pane's resize handle for screen readers */
  id: string;
  /** What the pane shows */
  content: React.ReactNode;
  /** Opening size as a percent of the whole. Panes without one share what is left */
  defaultSize?: number;
  /** Smallest size in percent while dragging */
  minSize?: number;
  /** Largest size in percent */
  maxSize?: number;
  /** Let the pane be tucked away by dragging it past its minimum, or with Enter or a double click on its handle */
  collapsible?: boolean;
}

export interface SplitPaneProps {
  /** Two or more panes, with a handle between each pair */
  panes: SplitPaneItem[];
  /** `"horizontal"` puts panes side by side, `"vertical"` stacks them */
  direction?: "horizontal" | "vertical";
  /** Pull the handle to 25, 33, 50, 67 and 75 percent when it gets close, and show guides while dragging */
  snap?: boolean;
  /** Called with every pane's size in percent while the handles move */
  onResize?: (sizes: number[]) => void;
  /** Classes for the container. Give it a height, because panes fill it */
  className?: string;
}

const SNAPS = [25, 100 / 3, 50, 200 / 3, 75];
const SNAP_RANGE = 1.4;
const MIN_DEFAULT = 8;

function startSizes(panes: SplitPaneItem[]) {
  const fixed = panes.reduce((a, p) => a + (p.defaultSize ?? 0), 0);
  const open = panes.filter((p) => p.defaultSize === undefined).length;
  const raw = panes.map((p) => p.defaultSize ?? (open ? Math.max(0, 100 - fixed) / open : 100 / panes.length));
  const sum = raw.reduce((a, b) => a + b, 0) || 1;
  return raw.map((s) => (s / sum) * 100);
}

export function SplitPane({ panes, direction = "horizontal", snap = true, onResize, className }: SplitPaneProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId().replace(/:/g, "");
  const box = useRef<HTMLDivElement>(null);
  const horizontal = direction === "horizontal";
  const [sizes, setSizes] = useState(() => startSizes(panes));
  const [drag, setDrag] = useState<{ i: number; snapped: number | null } | null>(null);
  const [focused, setFocused] = useState<number | null>(null);
  const grab = useRef<{ at: number; extent: number; base: number[] } | null>(null);
  const remembered = useRef<Record<number, number>>({});

  const range = (i: number, base: number[]) => {
    const t = base[i] + base[i + 1];
    const a = panes[i];
    const b = panes[i + 1];
    return [Math.max(a.minSize ?? MIN_DEFAULT, t - (b.maxSize ?? 100)), Math.min(a.maxSize ?? 100, t - (b.minSize ?? MIN_DEFAULT))] as const;
  };

  /** Move the handle between pane i and i+1 so pane i would be `want` percent, within the limits. */
  const place = (i: number, want: number, base: number[], collapse: boolean) => {
    const t = base[i] + base[i + 1];
    const [lo, hi] = range(i, base);
    const before = base.slice(0, i).reduce((x, y) => x + y, 0);
    let a = Math.min(hi, Math.max(lo, want));
    let snapped: number | null = null;
    if (collapse && panes[i].collapsible && want < lo * 0.55) a = 0;
    else if (collapse && panes[i + 1].collapsible && t - want < (panes[i + 1].minSize ?? MIN_DEFAULT) * 0.55) a = t;
    else if (snap && collapse) {
      const hit = SNAPS.find((s) => Math.abs(before + a - s) < SNAP_RANGE && s - before >= lo && s - before <= hi);
      if (hit !== undefined) {
        a = hit - before;
        snapped = hit;
      }
    }
    const next = base.slice();
    next[i] = a;
    next[i + 1] = t - a;
    return { next, snapped };
  };

  const commit = (next: number[]) => {
    setSizes(next);
    onResize?.(next);
  };

  const toggle = (i: number) => {
    const t = sizes[i] + sizes[i + 1];
    const side = panes[i].collapsible ? i : panes[i + 1].collapsible ? i + 1 : -1;
    if (side < 0) return;
    const next = sizes.slice();
    if (sizes[side] > 0.5) {
      remembered.current[side] = sizes[side];
      next[side] = 0;
      next[side === i ? i + 1 : i] = t;
    } else {
      // Bring it back to the size it had, kept inside its own limits and its neighbour's.
      const other = side === i ? i + 1 : i;
      const want = remembered.current[side] ?? t / 2;
      const lo = Math.max(panes[side].minSize ?? MIN_DEFAULT, t - (panes[other].maxSize ?? 100));
      const hi = Math.min(panes[side].maxSize ?? 100, t - (panes[other].minSize ?? MIN_DEFAULT));
      const back = Math.min(hi, Math.max(lo, want));
      next[side] = back;
      next[other] = t - back;
    }
    commit(next);
  };

  const spring = drag || reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 380, damping: 38 };

  return (
    <div ref={box} className={cn("relative flex overflow-hidden", horizontal ? "flex-row" : "flex-col", drag && "select-none", className)}>
      {panes.map((p, i) => (
        <React.Fragment key={p.id}>
          <motion.div
            id={`${uid}-${p.id}`}
            initial={false}
            animate={{ flexBasis: `${sizes[i]}%` }}
            transition={spring}
            inert={sizes[i] < 0.5}
            aria-hidden={sizes[i] < 0.5 || undefined}
            className="min-h-0 min-w-0 shrink-0 grow-0 overflow-hidden"
          >
            {p.content}
          </motion.div>

          {i < panes.length - 1 && (
            <div className={cn("relative z-10 shrink-0", horizontal ? "w-0" : "h-0")}>
              <div
                role="separator"
                tabIndex={0}
                aria-orientation={horizontal ? "vertical" : "horizontal"}
                aria-label={`Resize ${p.id}`}
                aria-controls={`${uid}-${p.id}`}
                aria-valuenow={Math.round(sizes[i])}
                aria-valuemin={Math.round(range(i, sizes)[0])}
                aria-valuemax={Math.round(range(i, sizes)[1])}
                onFocus={() => setFocused(i)}
                onBlur={() => setFocused((f) => (f === i ? null : f))}
                onDoubleClick={() => toggle(i)}
                onPointerDown={(e) => {
                  const r = box.current!.getBoundingClientRect();
                  e.currentTarget.setPointerCapture(e.pointerId);
                  grab.current = { at: horizontal ? e.clientX : e.clientY, extent: horizontal ? r.width : r.height, base: sizes };
                  setDrag({ i, snapped: null });
                }}
                onPointerMove={(e) => {
                  const g = grab.current;
                  if (!g || drag?.i !== i) return;
                  const delta = (((horizontal ? e.clientX : e.clientY) - g.at) / g.extent) * 100;
                  const { next, snapped } = place(i, g.base[i] + delta, g.base, true);
                  // a pane dragged shut remembers how big it was, so it can come back to that size
                  [i, i + 1].forEach((k) => {
                    if (next[k] < 0.5 && g.base[k] > 0.5) remembered.current[k] = g.base[k];
                  });
                  commit(next);
                  setDrag({ i, snapped });
                }}
                onPointerUp={() => {
                  grab.current = null;
                  setDrag(null);
                }}
                onPointerCancel={() => {
                  grab.current = null;
                  setDrag(null);
                }}
                onKeyDown={(e) => {
                  const step = e.shiftKey ? 10 : 2;
                  const more = horizontal ? "ArrowRight" : "ArrowDown";
                  const less = horizontal ? "ArrowLeft" : "ArrowUp";
                  if (e.key === more || e.key === less) {
                    e.preventDefault();
                    commit(place(i, sizes[i] + (e.key === more ? step : -step), sizes, false).next);
                  } else if (e.key === "Home" || e.key === "End") {
                    e.preventDefault();
                    const [lo, hi] = range(i, sizes);
                    commit(place(i, e.key === "Home" ? lo : hi, sizes, false).next);
                  } else if (e.key === "Enter") {
                    e.preventDefault();
                    toggle(i);
                  }
                }}
                className={cn("group absolute touch-none outline-none", horizontal ? "-left-2.5 top-0 h-full w-5 cursor-col-resize" : "-top-2.5 left-0 h-5 w-full cursor-row-resize")}
              >
                <span
                  className={cn(
                    "absolute rounded-full transition-[width,height,background-color] duration-150",
                    horizontal ? "left-1/2 top-0 h-full -translate-x-1/2" : "left-0 top-1/2 w-full -translate-y-1/2",
                    drag?.i === i || focused === i
                      ? cn("bg-sky-500", horizontal ? "w-[3px]" : "h-[3px]")
                      : cn("bg-zinc-300 group-hover:bg-sky-500/80 dark:bg-white/[0.1]", horizontal ? "w-px group-hover:w-[3px]" : "h-px group-hover:h-[3px]")
                  )}
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-[3px] rounded-full bg-white px-[3px] py-[5px] opacity-0 shadow-[0_0_0_1px_rgba(0,0,0,0.12),0_4px_10px_-2px_rgba(0,0,0,0.3)] transition-opacity group-hover:opacity-100 dark:bg-zinc-800 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.14)]",
                    (drag?.i === i || focused === i) && "opacity-100",
                    horizontal ? "flex-col" : "flex-row px-[5px] py-[3px]"
                  )}
                >
                  {[0, 1, 2].map((d) => (
                    <span key={d} className="h-[3px] w-[3px] rounded-full bg-zinc-400 dark:bg-zinc-500" />
                  ))}
                </span>

                <AnimatePresence>
                  {drag?.i === i && (
                    <motion.span
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.1 } }}
                      transition={{ duration: reduce ? 0 : 0.14 }}
                      className={cn(
                        "pointer-events-none absolute whitespace-nowrap rounded-full bg-zinc-900 px-2.5 py-1 text-[11.5px] font-semibold tabular-nums text-white shadow-lg dark:bg-white dark:text-zinc-900",
                        horizontal ? "left-1/2 top-4 -translate-x-1/2" : "left-4 top-1/2 -translate-y-1/2"
                      )}
                    >
                      {Math.round(sizes[i])}% · {Math.round(sizes[i + 1])}%
                    </motion.span>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )}
        </React.Fragment>
      ))}

      {snap && (
        <AnimatePresence>
          {drag && (
            <motion.div key="guides" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduce ? 0 : 0.15 }} className="pointer-events-none absolute inset-0 z-[5]" aria-hidden="true">
              {SNAPS.map((s) => (
                <span
                  key={s}
                  className={cn(
                    "absolute transition-colors duration-150",
                    horizontal ? "inset-y-0 border-l border-dashed" : "inset-x-0 border-t border-dashed",
                    drag.snapped !== null && Math.abs(drag.snapped - s) < 0.01 ? "border-sky-500" : "border-zinc-400/35 dark:border-white/15"
                  )}
                  style={horizontal ? { left: `${s}%` } : { top: `${s}%` }}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      )}
    </div>
  );
}
