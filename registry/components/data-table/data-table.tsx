"use client";

import React, { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUp, Check, ChevronLeft, ChevronRight, Minus, MoreHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DataTableColumn<T> {
  /** Unique key */
  key: string;
  /** Header text */
  header: string;
  /** Cell content */
  cell: (row: T) => ReactNode;
  /** Value to sort by; leave out to make the column unsortable */
  sortValue?: (row: T) => string | number;
  /** Text alignment */
  align?: "left" | "right";
  /** CSS width, e.g. "28%" or "120px" */
  width?: string;
}

export interface DataTableAction {
  /** Unique id passed back to the handler */
  id: string;
  /** Label */
  label: string;
  /** Icon element */
  icon?: ReactNode;
  /** Destructive actions are shown in red */
  danger?: boolean;
}

export interface DataTableProps<T> {
  /** Rows to show (already filtered) */
  rows: T[];
  /** Columns */
  columns: DataTableColumn<T>[];
  /** Stable id for a row */
  getRowId: (row: T) => string;
  /** Show checkboxes and the bulk-action bar */
  selectable?: boolean;
  /** Actions in the bar that appears when rows are selected */
  bulkActions?: DataTableAction[];
  /** Called with a bulk action and the selected ids */
  onBulkAction?: (actionId: string, ids: string[]) => void;
  /** Actions in each row's menu */
  rowActions?: DataTableAction[];
  /** Called with a row action and its row */
  onRowAction?: (actionId: string, row: T) => void;
  /** Rows per page */
  pageSize?: number;
  /** Accent for selection and focus, any CSS colour */
  accent?: string;
  /** Shown when there are no rows */
  empty?: ReactNode;
  /** Accessible table caption */
  caption?: string;
  /** Additional classes */
  className?: string;
}

type Sort = { key: string; dir: "asc" | "desc" } | null;

function Checkbox({ state, onChange, label }: { state: boolean | "mixed"; onChange: () => void; label: string }) {
  const on = state !== false;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={state}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className={cn(
        "grid h-[17px] w-[17px] cursor-pointer place-items-center rounded-[5px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
        on ? "bg-[var(--accent)] text-white" : "bg-white ring-1 ring-inset ring-stone-300 hover:ring-stone-400 dark:bg-transparent dark:ring-stone-600 dark:hover:ring-stone-500"
      )}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {on && (
          <motion.span key={String(state)} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ type: "spring", bounce: 0.4, visualDuration: 0.25 }}>
            {state === "mixed" ? <Minus className="h-3 w-3" strokeWidth={3.5} /> : <Check className="h-3 w-3" strokeWidth={3.5} />}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

function RowMenu<T>({ row, actions, onAction }: { row: T; actions: DataTableAction[]; onAction?: (id: string, row: T) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", down);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("keydown", key);
    };
  }, [open]);
  return (
    <div ref={ref} className="relative inline-flex">
      <button
        type="button"
        aria-label="Row actions"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={cn(
          "grid h-7 w-7 cursor-pointer place-items-center rounded-md text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 focus-visible:outline-2 focus-visible:outline-[var(--accent)] dark:hover:bg-white/[0.06] dark:hover:text-stone-200",
          open && "bg-stone-100 text-stone-700 dark:bg-white/[0.06] dark:text-stone-200"
        )}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.1 } }}
            transition={{ type: "spring", bounce: 0.2, visualDuration: 0.25 }}
            className="absolute right-0 top-8 z-30 w-44 origin-top-right rounded-xl bg-white p-1 shadow-[0_0_0_1px_rgba(28,25,23,0.08),0_12px_32px_-8px_rgba(28,25,23,0.25)] dark:bg-stone-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_16px_40px_-10px_rgba(0,0,0,0.8)]"
          >
            {actions.map((a) => (
              <button
                key={a.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onAction?.(a.id, row);
                }}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors [&_svg]:h-3.5 [&_svg]:w-3.5",
                  a.danger ? "text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10" : "text-stone-700 hover:bg-stone-100 dark:text-stone-200 dark:hover:bg-white/[0.06]"
                )}
              >
                {a.icon}
                {a.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function DataTable<T>({
  rows,
  columns,
  getRowId,
  selectable = true,
  bulkActions = [],
  onBulkAction,
  rowActions = [],
  onRowAction,
  pageSize = 8,
  accent = "#0f766e",
  empty = "Nothing here yet.",
  caption,
  className,
}: DataTableProps<T>) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const [sort, setSort] = useState<Sort>(null);
  const [page, setPage] = useState(0);
  const [dir, setDir] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const sorted = useMemo(() => {
    if (!sort) return rows;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.sortValue) return rows;
    const f = col.sortValue;
    return [...rows].sort((a, b) => {
      const x = f(a), y = f(b);
      const r = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
      return sort.dir === "asc" ? r : -r;
    });
  }, [rows, columns, sort]);

  const pages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, pages - 1);
  const view = sorted.slice(safePage * pageSize, safePage * pageSize + pageSize);

  // Drop selections that no longer exist (after a filter or delete).
  useEffect(() => {
    setSelected((s) => {
      const ids = new Set(rows.map(getRowId));
      const next = new Set([...s].filter((id) => ids.has(id)));
      return next.size === s.size ? s : next;
    });
  }, [rows, getRowId]);
  useEffect(() => {
    setPage(0);
  }, [rows.length]);

  const pageIds = view.map(getRowId);
  const pageSel = pageIds.filter((id) => selected.has(id)).length;
  const headState: boolean | "mixed" = pageSel === 0 ? false : pageSel === pageIds.length ? true : "mixed";

  const toggleSort = (key: string) =>
    setSort((s) => (!s || s.key !== key ? { key, dir: "asc" } : s.dir === "asc" ? { key, dir: "desc" } : null));
  const go = (p: number) => {
    setDir(p > safePage ? 1 : -1);
    setPage(p);
  };

  const colCount = columns.length + (selectable ? 1 : 0) + (rowActions.length ? 1 : 0);

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-2xl bg-white shadow-[0_0_0_1px_rgba(28,25,23,0.08),0_1px_2px_rgba(28,25,23,0.04),0_12px_40px_-16px_rgba(28,25,23,0.18)] dark:bg-stone-950 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_20px_60px_-20px_rgba(0,0,0,0.8)]",
        className
      )}
      style={{ ["--accent" as string]: accent }}
    >
      <div className="overflow-x-auto">
        <table className="w-full border-separate border-spacing-0 text-[13px]">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {selectable && (
                <th className="w-11 border-b border-stone-200/80 bg-stone-50/80 py-2.5 pl-4 pr-1 text-left dark:border-white/[0.06] dark:bg-white/[0.02]">
                  <Checkbox
                    state={headState}
                    label="Select all rows on this page"
                    onChange={() =>
                      setSelected((s) => {
                        const next = new Set(s);
                        if (headState === true) pageIds.forEach((id) => next.delete(id));
                        else pageIds.forEach((id) => next.add(id));
                        return next;
                      })
                    }
                  />
                </th>
              )}
              {columns.map((c) => {
                const active = sort?.key === c.key;
                return (
                  <th
                    key={c.key}
                    scope="col"
                    style={{ width: c.width }}
                    aria-sort={active ? (sort!.dir === "asc" ? "ascending" : "descending") : undefined}
                    className={cn(
                      "border-b border-stone-200/80 bg-stone-50/80 px-3 py-2.5 text-[11.5px] font-medium uppercase tracking-[0.04em] text-stone-500 dark:border-white/[0.06] dark:bg-white/[0.02] dark:text-stone-400",
                      c.align === "right" ? "text-right" : "text-left"
                    )}
                  >
                    {c.sortValue ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(c.key)}
                        className={cn(
                          "group inline-flex cursor-pointer items-center gap-1 rounded uppercase tracking-[0.04em] transition-colors hover:text-stone-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] dark:hover:text-stone-100",
                          c.align === "right" && "flex-row-reverse",
                          active && "text-stone-900 dark:text-stone-100"
                        )}
                      >
                        {c.header}
                        <motion.span
                          animate={{ rotate: active && sort!.dir === "desc" ? 180 : 0, opacity: active ? 1 : 0 }}
                          transition={{ type: "spring", bounce: 0.3, visualDuration: 0.3 }}
                          className="group-hover:!opacity-60"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </motion.span>
                      </button>
                    ) : (
                      c.header
                    )}
                  </th>
                );
              })}
              {rowActions.length > 0 && <th className="w-12 border-b border-stone-200/80 bg-stone-50/80 dark:border-white/[0.06] dark:bg-white/[0.02]"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.tbody
              key={`${safePage}-${sort?.key}-${sort?.dir}`}
              custom={dir}
              initial={reduce ? false : "enter"}
              animate="center"
              exit={reduce ? undefined : "exit"}
              variants={{
                enter: (d: number) => ({ opacity: 0, x: d * 14 }),
                center: { opacity: 1, x: 0 },
                exit: (d: number) => ({ opacity: 0, x: d * -14, transition: { duration: 0.12 } }),
              }}
              transition={{ type: "spring", bounce: 0, visualDuration: 0.3 }}
            >
              {view.length === 0 && (
                <tr>
                  <td colSpan={colCount} className="px-4 py-14 text-center text-[13px] text-stone-500">
                    {empty}
                  </td>
                </tr>
              )}
              {view.map((row) => {
                const id = getRowId(row);
                const isSel = selected.has(id);
                return (
                  <tr
                    key={id}
                    aria-selected={selectable ? isSel : undefined}
                    className={cn(
                      "group transition-colors",
                      isSel ? "bg-[color-mix(in_oklab,var(--accent)_7%,transparent)]" : "hover:bg-stone-50 dark:hover:bg-white/[0.02]"
                    )}
                  >
                    {selectable && (
                      <td className="relative border-b border-stone-100 py-3 pl-4 pr-1 dark:border-white/[0.04]">
                        {isSel && <motion.span className="absolute inset-y-0 left-0 w-[2px] bg-[var(--accent)]" initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} />}
                        <Checkbox
                          state={isSel}
                          label="Select row"
                          onChange={() =>
                            setSelected((s) => {
                              const next = new Set(s);
                              if (next.has(id)) next.delete(id);
                              else next.add(id);
                              return next;
                            })
                          }
                        />
                      </td>
                    )}
                    {columns.map((c) => (
                      <td
                        key={c.key}
                        className={cn(
                          "border-b border-stone-100 px-3 py-3 text-stone-700 dark:border-white/[0.04] dark:text-stone-300",
                          c.align === "right" && "text-right tabular-nums"
                        )}
                      >
                        {c.cell(row)}
                      </td>
                    ))}
                    {rowActions.length > 0 && (
                      <td className="border-b border-stone-100 pr-3 text-right dark:border-white/[0.04]">
                        <RowMenu row={row} actions={rowActions} onAction={onRowAction} />
                      </td>
                    )}
                  </tr>
                );
              })}
            </motion.tbody>
          </AnimatePresence>
        </table>
      </div>

      <div className="flex items-center justify-between gap-3 px-4 py-3 text-[12.5px] text-stone-500">
        <span className="tabular-nums">
          {sorted.length === 0 ? "0 results" : `${safePage * pageSize + 1}–${Math.min(sorted.length, safePage * pageSize + pageSize)} of ${sorted.length}`}
        </span>
        <nav aria-label="Pagination" className="flex items-center gap-1">
          <button type="button" aria-label="Previous page" disabled={safePage === 0} onClick={() => go(safePage - 1)} className="grid h-7 w-7 cursor-pointer place-items-center rounded-md transition-colors hover:bg-stone-100 hover:text-stone-900 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent dark:hover:bg-white/[0.06] dark:hover:text-stone-100">
            <ChevronLeft className="h-4 w-4" />
          </button>
          {Array.from({ length: pages }).map((_, p) => (
            <button
              key={p}
              type="button"
              aria-label={`Page ${p + 1}`}
              aria-current={p === safePage ? "page" : undefined}
              onClick={() => go(p)}
              className={cn("relative h-7 min-w-7 cursor-pointer rounded-md px-1.5 tabular-nums transition-colors", p === safePage ? "text-stone-900 dark:text-stone-50" : "hover:text-stone-900 dark:hover:text-stone-100")}
            >
              {p === safePage && <motion.span layoutId={`${uid}-page`} className="absolute inset-0 rounded-md bg-stone-100 ring-1 ring-stone-200 dark:bg-white/[0.06] dark:ring-white/10" transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }} />}
              <span className="relative">{p + 1}</span>
            </button>
          ))}
          <button type="button" aria-label="Next page" disabled={safePage >= pages - 1} onClick={() => go(safePage + 1)} className="grid h-7 w-7 cursor-pointer place-items-center rounded-md transition-colors hover:bg-stone-100 hover:text-stone-900 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent dark:hover:bg-white/[0.06] dark:hover:text-stone-100">
            <ChevronRight className="h-4 w-4" />
          </button>
        </nav>
      </div>

      {/* Bulk bar */}
      <AnimatePresence>
        {selectable && selected.size > 0 && (
          <motion.div
            initial={{ y: 24, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 16, opacity: 0, scale: 0.97, transition: { duration: 0.15 } }}
            transition={{ type: "spring", bounce: 0.25, visualDuration: 0.4 }}
            role="toolbar"
            aria-label="Bulk actions"
            className="absolute inset-x-0 bottom-3 z-20 mx-auto flex w-fit items-center gap-1 rounded-full bg-stone-900 py-1.5 pl-4 pr-1.5 text-[12.5px] text-stone-100 shadow-[0_16px_40px_-12px_rgba(28,25,23,0.6)] dark:bg-stone-100 dark:text-stone-900"
          >
            <span className="mr-2 font-medium tabular-nums">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={selected.size} className="inline-block" initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }}>
                  {selected.size}
                </motion.span>
              </AnimatePresence>{" "}
              selected
            </span>
            {bulkActions.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => onBulkAction?.(a.id, [...selected])}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 font-medium transition-colors [&_svg]:h-3.5 [&_svg]:w-3.5",
                  a.danger ? "text-red-300 hover:bg-red-500/15 dark:text-red-700 dark:hover:bg-red-500/10" : "hover:bg-white/10 dark:hover:bg-black/[0.06]"
                )}
              >
                {a.icon}
                {a.label}
              </button>
            ))}
            <button type="button" aria-label="Clear selection" onClick={() => setSelected(new Set())} className="ml-1 grid h-7 w-7 cursor-pointer place-items-center rounded-full text-stone-400 transition-colors hover:bg-white/10 hover:text-white dark:hover:bg-black/[0.06] dark:hover:text-stone-900">
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
