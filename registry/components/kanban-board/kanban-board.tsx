"use client";

import React, { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type KanbanColumn = {
  id: string;
  title: string;
  /** Colour of the dot beside the title. */
  color?: string;
  /** Work-in-progress limit; the count turns amber when it is exceeded. */
  limit?: number;
};

export type KanbanItem = { id: string; column: string };

export interface KanbanBoardProps<T extends KanbanItem> {
  columns: KanbanColumn[];
  /** Cards (controlled). Order within a column is the order in this array. */
  items?: T[];
  /** Initial cards (uncontrolled). */
  defaultItems?: T[];
  onChange?: (items: T[]) => void;
  /** Card body. The board supplies the card surface, focus ring and drag handling. */
  renderCard: (item: T) => ReactNode;
  /** Short name for a card, used in screen reader announcements. Defaults to the id. */
  getLabel?: (item: T) => string;
  /** Content at the bottom of each column, e.g. an "Add card" button. */
  renderColumnFooter?: (column: KanbanColumn) => ReactNode;
  /** Accent colour for the focus ring and the drop slot. */
  accent?: string;
  className?: string;
}

type Drag = {
  id: string;
  w: number;
  h: number;
  ox: number;
  oy: number;
  column: string;
  index: number;
};

const card =
  "relative rounded-xl bg-white p-3 text-left shadow-[0_0_0_1px_rgba(28,25,23,0.07),0_1px_2px_rgba(28,25,23,0.05)] outline-none dark:bg-stone-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]";

function move<T extends KanbanItem>(items: T[], id: string, column: string, index: number) {
  const it = items.find((x) => x.id === id);
  if (!it) return items;
  const rest = items.filter((x) => x.id !== id);
  const inCol = rest.filter((x) => x.column === column);
  const before = inCol[index];
  const moved = { ...it, column };
  if (!before) {
    const lastOfCol = inCol[inCol.length - 1];
    const at = lastOfCol ? rest.indexOf(lastOfCol) + 1 : rest.length;
    return [...rest.slice(0, at), moved, ...rest.slice(at)];
  }
  const at = rest.indexOf(before);
  return [...rest.slice(0, at), moved, ...rest.slice(at)];
}

/**
 * A kanban board. Drag a card by any part of it to another place or column: the other
 * cards slide aside to open a slot, and on release the card settles into it. From the
 * keyboard, focus a card and press Space to pick it up, arrow keys to move it between
 * positions and columns, Space to drop it or Escape to put it back. Moves are announced
 * to screen readers.
 */
export function KanbanBoard<T extends KanbanItem>({
  columns,
  items: itemsProp,
  defaultItems = [],
  onChange,
  renderCard,
  getLabel = (it) => it.id,
  renderColumnFooter,
  accent = "#2f6f4f",
  className,
}: KanbanBoardProps<T>) {
  const reduce = useReducedMotion();
  const [inner, setInner] = useState<T[]>(defaultItems);
  const items = itemsProp ?? inner;
  const [drag, setDrag] = useState<Drag | null>(null);
  const [kbd, setKbd] = useState<{ id: string; column: string; index: number } | null>(null);
  const [announce, setAnnounce] = useState("");
  const board = useRef<HTMLDivElement>(null);
  const colRefs = useRef(new Map<string, HTMLElement>());
  const cardRefs = useRef(new Map<string, HTMLElement>());
  const slotRef = useRef<HTMLDivElement>(null);
  const press = useRef<{ id: string; x: number; y: number; el: HTMLElement; pid: number } | null>(null);
  const dropping = useRef(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rot = useMotionValue(0);
  const lastX = useRef(0);

  const commit = useCallback(
    (next: T[]) => {
      if (itemsProp === undefined) setInner(next);
      onChange?.(next);
    },
    [itemsProp, onChange],
  );

  useEffect(() => {
    if (!kbd) return;
    const el = cardRefs.current.get(kbd.id);
    if (el && document.activeElement !== el) el.focus({ preventScroll: true });
  }, [kbd]);

  const colTitle = (id: string) => columns.find((c) => c.id === id)?.title ?? id;

  const target = (px: number, py: number, id: string) => {
    let column: string | null = null;
    colRefs.current.forEach((el, cid) => {
      const r = el.getBoundingClientRect();
      if (px >= r.left && px <= r.right) column = cid;
    });
    if (!column) return null;
    const ids = items.filter((it) => it.column === column && it.id !== id).map((it) => it.id);
    let index = ids.length;
    for (let i = 0; i < ids.length; i++) {
      const el = cardRefs.current.get(ids[i]);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      if (py < r.top + r.height / 2) {
        index = i;
        break;
      }
    }
    return { column: column as string, index };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLElement>, id: string) => {
    if (e.button !== 0 || kbd || dropping.current) return;
    press.current = { id, x: e.clientX, y: e.clientY, el: e.currentTarget, pid: e.pointerId };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const p = press.current;
    if (!p || dropping.current) return;
    const b = board.current!.getBoundingClientRect();
    if (!drag) {
      if (Math.hypot(e.clientX - p.x, e.clientY - p.y) < 5) return;
      const r = p.el.getBoundingClientRect();
      p.el.setPointerCapture?.(p.pid);
      const it = items.find((i) => i.id === p.id)!;
      const ix = items.filter((i) => i.column === it.column).findIndex((i) => i.id === p.id);
      x.set(r.left - b.left);
      y.set(r.top - b.top);
      lastX.current = e.clientX;
      setDrag({ id: p.id, w: r.width, h: r.height, ox: p.x - r.left, oy: p.y - r.top, column: it.column, index: ix });
      return;
    }
    x.set(e.clientX - b.left - drag.ox);
    y.set(e.clientY - b.top - drag.oy);
    const vx = e.clientX - lastX.current;
    lastX.current = e.clientX;
    if (!reduce) animate(rot, Math.max(-6, Math.min(6, vx * 0.6)), { type: "spring", stiffness: 300, damping: 25 });
    const t = target(e.clientX, e.clientY, drag.id);
    if (t && (t.column !== drag.column || t.index !== drag.index)) setDrag({ ...drag, ...t });
  };

  const endDrag = async () => {
    const p = press.current;
    press.current = null;
    if (!drag || !p) return;
    dropping.current = true;
    const slot = slotRef.current?.getBoundingClientRect();
    const b = board.current!.getBoundingClientRect();
    if (slot) {
      const opts = reduce ? { duration: 0 } : ({ type: "spring", bounce: 0.2, visualDuration: 0.28 } as const);
      await Promise.all([animate(x, slot.left - b.left, opts), animate(y, slot.top - b.top, opts), animate(rot, 0, opts)]);
    }
    const it = items.find((i) => i.id === drag.id)!;
    commit(move(items, drag.id, drag.column, drag.index));
    if (it.column !== drag.column) setAnnounce(`${getLabel(it)} moved to ${colTitle(drag.column)}.`);
    setDrag(null);
    dropping.current = false;
  };

  const onKeyDown = (e: React.KeyboardEvent, item: T) => {
    const colIdx = columns.findIndex((c) => c.id === (kbd?.column ?? item.column));
    if (!kbd) {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        const index = items.filter((i) => i.column === item.column).findIndex((i) => i.id === item.id);
        setKbd({ id: item.id, column: item.column, index });
        setAnnounce(`Picked up ${getLabel(item)}. Use arrow keys to move, Space to drop, Escape to cancel.`);
      }
      return;
    }
    const count = (col: string) => items.filter((i) => i.column === col && i.id !== kbd.id).length;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const index = Math.max(0, Math.min(count(kbd.column), kbd.index + (e.key === "ArrowDown" ? 1 : -1)));
      setKbd({ ...kbd, index });
      setAnnounce(`Position ${index + 1} in ${colTitle(kbd.column)}.`);
    } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const next = columns[colIdx + (e.key === "ArrowRight" ? 1 : -1)];
      if (!next) return;
      const index = Math.min(kbd.index, count(next.id));
      setKbd({ ...kbd, column: next.id, index });
      setAnnounce(`${next.title}, position ${index + 1}.`);
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      commit(move(items, kbd.id, kbd.column, kbd.index));
      setAnnounce(`Dropped ${getLabel(item)} in ${colTitle(kbd.column)}, position ${kbd.index + 1}.`);
      setKbd(null);
      requestAnimationFrame(() => cardRefs.current.get(item.id)?.focus());
    } else if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") e.preventDefault();
      setKbd(null);
      setAnnounce(`Cancelled. ${getLabel(item)} returned.`);
    }
  };

  // The order shown while dragging or carrying from the keyboard.
  const view = drag ? move(items, drag.id, drag.column, drag.index) : kbd ? move(items, kbd.id, kbd.column, kbd.index) : items;
  const dragged = drag ? items.find((i) => i.id === drag.id) : undefined;

  return (
    <div
      ref={board}
      style={{ "--accent": accent } as React.CSSProperties}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      className={cn("relative", drag && "cursor-grabbing select-none", className)}
    >
      <div className="grid auto-cols-[minmax(220px,1fr)] grid-flow-col gap-3 overflow-x-auto">
      {columns.map((col) => {
        const list = view.filter((i) => i.column === col.id);
        const realCount = items.filter((i) => i.column === col.id).length;
        const over = col.limit !== undefined && realCount > col.limit;
        return (
          <section
            key={col.id}
            ref={(el) => {
              if (el) colRefs.current.set(col.id, el);
              else colRefs.current.delete(col.id);
            }}
            aria-label={col.title}
            className={cn(
              "flex min-h-[200px] flex-col rounded-2xl bg-stone-900/[0.035] p-1.5 transition-colors dark:bg-white/[0.03]",
              (drag?.column === col.id || kbd?.column === col.id) && "bg-stone-900/[0.055] dark:bg-white/[0.05]",
            )}
          >
            <header className="flex items-center gap-2 px-2 pb-2 pt-1.5">
              <span className="h-2 w-2 rounded-full" style={{ background: col.color ?? "#a8a29e" }} />
              <h3 className="text-[12.5px] font-semibold text-stone-800 dark:text-stone-200">{col.title}</h3>
              <span className={cn("text-[12px] tabular-nums", over ? "font-medium text-[#b7791f]" : "text-stone-400")}>
                {realCount}
                {col.limit !== undefined && ` / ${col.limit}`}
              </span>
            </header>
            <ul className="flex flex-1 flex-col gap-1.5">
              {list.map((it) => {
                if (drag?.id === it.id)
                  return (
                    <motion.li key={it.id} layout={!reduce} transition={{ type: "spring", bounce: 0, visualDuration: 0.22 }}>
                      <div
                        ref={slotRef}
                        style={{ height: drag.h }}
                        className="rounded-xl border border-dashed border-[color-mix(in_oklab,var(--accent)_45%,transparent)] bg-[color-mix(in_oklab,var(--accent)_6%,transparent)]"
                      />
                    </motion.li>
                  );
                const carried = kbd?.id === it.id;
                return (
                  <motion.li key={it.id} layout={!reduce} transition={{ type: "spring", bounce: 0, visualDuration: 0.22 }}>
                    <div
                      ref={(el) => {
                        if (el) cardRefs.current.set(it.id, el);
                        else cardRefs.current.delete(it.id);
                      }}
                      role="button"
                      tabIndex={0}
                      aria-roledescription="Draggable card"
                      aria-pressed={carried}
                      onPointerDown={(e) => onPointerDown(e, it.id)}
                      onKeyDown={(e) => onKeyDown(e, it)}
                      className={cn(
                        card,
                        "cursor-grab touch-none transition-[box-shadow,transform] duration-150 hover:shadow-[0_0_0_1px_rgba(28,25,23,0.12),0_4px_12px_-6px_rgba(28,25,23,0.2)] focus-visible:shadow-[0_0_0_2px_var(--accent)] dark:hover:shadow-[0_0_0_1px_rgba(255,255,255,0.14)]",
                        carried && "-rotate-1 scale-[1.02] shadow-[0_0_0_2px_var(--accent),0_14px_30px_-12px_rgba(28,25,23,0.35)]",
                      )}
                    >
                      {renderCard(it)}
                    </div>
                  </motion.li>
                );
              })}
            </ul>
            {renderColumnFooter && <div className="pt-1.5">{renderColumnFooter(col)}</div>}
          </section>
        );
      })}

      </div>

      <AnimatePresence>
        {drag && dragged && (
          <motion.div
            key="overlay"
            initial={{ scale: 1 }}
            animate={{ scale: reduce ? 1 : 1.03 }}
            exit={{ opacity: 0, transition: { duration: 0 } }}
            style={{ x, y, rotate: rot, width: drag.w, top: 0, left: 0 }}
            className={cn(card, "pointer-events-none absolute z-30 shadow-[0_0_0_1px_rgba(28,25,23,0.08),0_24px_48px_-16px_rgba(28,25,23,0.4)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.12),0_24px_48px_-16px_rgba(0,0,0,0.8)]")}
          >
            {renderCard(dragged)}
          </motion.div>
        )}
      </AnimatePresence>

      <p aria-live="assertive" className="sr-only">
        {announce}
      </p>
    </div>
  );
}
