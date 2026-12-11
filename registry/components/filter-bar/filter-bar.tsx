"use client";

import React, { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronLeft, ListFilter, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type FilterOption = {
  value: string;
  label: string;
  /** Icon or swatch shown before the label. */
  icon?: ReactNode;
};

export type FilterField = {
  key: string;
  label: string;
  icon?: ReactNode;
  /** "option" picks from a list; "text" matches typed text. */
  type: "option" | "text";
  options?: FilterOption[];
};

export type Filter = {
  id: string;
  field: string;
  /** "is" / "is not" for option fields, "contains" / "does not contain" for text fields. */
  operator: "is" | "is not" | "contains" | "does not contain";
  values: string[];
};

export interface FilterBarProps {
  fields: FilterField[];
  /** Active filters (controlled). */
  value?: Filter[];
  /** Initial filters (uncontrolled). */
  defaultValue?: Filter[];
  onChange?: (filters: Filter[]) => void;
  /** Content at the right end of the bar, e.g. a result count or view switch. */
  trailing?: ReactNode;
  /** Accent colour for focus rings and selected checkboxes. */
  accent?: string;
  className?: string;
}

let seq = 0;
const newId = () => `f${Date.now().toString(36)}${(seq++).toString(36)}`;

function useOutside(ref: React.RefObject<HTMLElement | null>, open: boolean, close: () => void) {
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) close();
    };
    window.addEventListener("pointerdown", onDown);
    return () => window.removeEventListener("pointerdown", onDown);
  }, [open, close, ref]);
}

const panel =
  "absolute left-0 top-[calc(100%+6px)] z-40 w-[248px] origin-top-left overflow-hidden rounded-xl bg-white shadow-[0_0_0_1px_rgba(28,25,23,0.08),0_16px_40px_-14px_rgba(28,25,23,0.3)] dark:bg-stone-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.09),0_16px_40px_-14px_rgba(0,0,0,0.8)]";

function Popover({ children, onKeyDown, end }: { children: ReactNode; onKeyDown?: React.KeyboardEventHandler; end?: boolean }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.97, transition: { duration: 0.12 } }}
      transition={{ type: "spring", bounce: 0.12, visualDuration: 0.2 }}
      className={cn(panel, end && "left-auto right-0 origin-top-right")}
      onKeyDown={onKeyDown}
    >
      {children}
    </motion.div>
  );
}

/** Searchable list used for both the field picker and the value picker. */
function PickList({
  items,
  selected,
  multi,
  onPick,
  onBack,
  placeholder,
  title,
}: {
  items: { value: string; label: string; icon?: ReactNode }[];
  selected?: string[];
  multi?: boolean;
  onPick: (value: string) => void;
  onBack?: () => void;
  placeholder: string;
  title?: string;
}) {
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const uid = useId();
  const shown = useMemo(() => items.filter((i) => i.label.toLowerCase().includes(q.trim().toLowerCase())), [items, q]);

  useEffect(() => {
    input.current?.focus();
  }, []);
  useEffect(() => setActive(0), [q]);

  return (
    <div>
      <div className="flex items-center gap-1.5 border-b border-stone-900/[0.06] px-2.5 dark:border-white/[0.07]">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to fields"
            className="grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-md text-stone-400 transition-colors hover:bg-stone-900/[0.05] hover:text-stone-800 dark:hover:bg-white/[0.07] dark:hover:text-stone-100"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
        ) : (
          <Search className="h-3.5 w-3.5 shrink-0 text-stone-400" />
        )}
        <input
          ref={input}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
          role="combobox"
          aria-expanded
          aria-controls={`${uid}-l`}
          aria-activedescendant={shown[active] ? `${uid}-${active}` : undefined}
          aria-label={title ?? placeholder}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, shown.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === "Enter" && shown[active]) {
              e.preventDefault();
              onPick(shown[active].value);
            } else if (e.key === "Backspace" && !q && onBack) {
              e.preventDefault();
              onBack();
            }
          }}
          className="h-9 w-full bg-transparent text-[13px] text-stone-900 outline-none placeholder:text-stone-400 dark:text-stone-100"
        />
      </div>
      <ul id={`${uid}-l`} role="listbox" aria-multiselectable={multi || undefined} className="max-h-[232px] overflow-y-auto p-1">
        {shown.length === 0 && <li className="px-2.5 py-2 text-[12.5px] text-stone-400">No matches</li>}
        {shown.map((it, i) => {
          const on = selected?.includes(it.value);
          return (
            <li
              key={it.value}
              id={`${uid}-${i}`}
              role="option"
              aria-selected={!!on}
              onPointerEnter={() => setActive(i)}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => onPick(it.value)}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[13px] text-stone-700 dark:text-stone-300",
                i === active && "bg-stone-900/[0.045] text-stone-900 dark:bg-white/[0.07] dark:text-stone-50",
              )}
            >
              {multi && (
                <span
                  className={cn(
                    "grid h-3.5 w-3.5 shrink-0 place-items-center rounded-[4px] transition-colors",
                    on ? "bg-[var(--accent)] text-white" : "ring-1 ring-inset ring-stone-300 dark:ring-stone-600",
                  )}
                >
                  {on && <Check className="h-2.5 w-2.5" strokeWidth={3.2} />}
                </span>
              )}
              {it.icon && <span className="grid h-4 w-4 shrink-0 place-items-center text-stone-400 [&_svg]:h-3.5 [&_svg]:w-3.5">{it.icon}</span>}
              <span className="truncate">{it.label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Chip({
  filter,
  field,
  onChange,
  onRemove,
  autoOpen,
}: {
  filter: Filter;
  field: FilterField;
  onChange: (f: Filter) => void;
  onRemove: () => void;
  autoOpen: boolean;
}) {
  const [open, setOpen] = useState(autoOpen);
  const wrap = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLInputElement>(null);
  const reduce = useReducedMotion();
  useOutside(wrap, open, () => setOpen(false));

  useEffect(() => {
    if (autoOpen && field.type === "text") textRef.current?.focus();
  }, [autoOpen, field.type]);

  const ops = field.type === "text" ? (["contains", "does not contain"] as const) : (["is", "is not"] as const);
  const opLabel =
    field.type === "option" && filter.values.length > 1
      ? filter.operator === "is"
        ? "is any of"
        : "is none of"
      : filter.operator;

  const optMap = new Map((field.options ?? []).map((o) => [o.value, o]));
  const first = optMap.get(filter.values[0]);
  const labels = filter.values.map((v) => optMap.get(v)?.label ?? v);
  const valueLabel =
    labels.length === 0
      ? "…"
      : labels.length === 2 && labels.join(", ").length <= 24
        ? labels.join(", ")
        : labels.length > 1
          ? `${labels[0]} +${labels.length - 1}`
          : labels[0];

  const seg =
    "flex h-full cursor-pointer items-center gap-1.5 px-2 text-[12.5px] transition-colors hover:bg-stone-900/[0.04] focus-visible:outline-none focus-visible:bg-stone-900/[0.05] dark:hover:bg-white/[0.06] dark:focus-visible:bg-white/[0.07]";

  return (
    <motion.div
      ref={wrap}
      layout={!reduce}
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92, transition: { duration: 0.12 } }}
      transition={{ type: "spring", bounce: 0.15, visualDuration: 0.25 }}
      className="relative"
    >
      <div className="flex h-7 items-stretch divide-x divide-stone-900/[0.07] overflow-hidden rounded-lg bg-white shadow-[0_0_0_1px_rgba(28,25,23,0.1),0_1px_2px_rgba(28,25,23,0.05)] dark:divide-white/[0.08] dark:bg-white/[0.04] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)]">
        <span className="flex items-center gap-1.5 pl-2 pr-2 text-[12.5px] font-medium text-stone-800 dark:text-stone-200">
          {field.icon && <span className="text-stone-400 [&_svg]:h-3.5 [&_svg]:w-3.5">{field.icon}</span>}
          {field.label}
        </span>
        <button
          type="button"
          className={cn(seg, "text-stone-500 dark:text-stone-400")}
          onClick={() => onChange({ ...filter, operator: filter.operator === ops[0] ? ops[1] : ops[0] })}
          title="Switch operator"
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={opLabel}
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
              transition={{ duration: 0.16 }}
              className="whitespace-nowrap"
            >
              {opLabel}
            </motion.span>
          </AnimatePresence>
        </button>
        {field.type === "text" ? (
          <input
            ref={textRef}
            value={filter.values[0] ?? ""}
            onChange={(e) => onChange({ ...filter, values: e.target.value ? [e.target.value] : [] })}
            onKeyDown={(e) => {
              if (e.key === "Escape" || e.key === "Enter") (e.target as HTMLInputElement).blur();
            }}
            placeholder="type…"
            aria-label={`${field.label} ${filter.operator}`}
            size={Math.max(6, (filter.values[0] ?? "").length + 1)}
            className="bg-transparent px-2 text-[12.5px] font-medium text-stone-900 outline-none placeholder:font-normal placeholder:text-stone-400 dark:text-stone-100"
          />
        ) : (
          <button
            type="button"
            className={cn(seg, "font-medium text-stone-900 dark:text-stone-100")}
            aria-haspopup="listbox"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            {first?.icon && <span className="[&_svg]:h-3.5 [&_svg]:w-3.5">{first.icon}</span>}
            <span className="whitespace-nowrap">{valueLabel}</span>
          </button>
        )}
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${field.label} filter`}
          className={cn(seg, "px-1.5 text-stone-400 hover:text-stone-800 dark:hover:text-stone-100")}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <AnimatePresence>
        {open && field.type === "option" && (
          <Popover
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                e.stopPropagation();
                setOpen(false);
              }
            }}
          >
            <PickList
              items={field.options ?? []}
              selected={filter.values}
              multi
              title={field.label}
              placeholder={`Filter ${field.label.toLowerCase()}…`}
              onPick={(v) =>
                onChange({
                  ...filter,
                  values: filter.values.includes(v) ? filter.values.filter((x) => x !== v) : [...filter.values, v],
                })
              }
            />
          </Popover>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/**
 * Linear-style filters for tables and lists. "Filter" opens a searchable list of fields;
 * picking one moves straight to its values, and each filter becomes an editable chip:
 * click the operator to flip it (is / is not, contains / does not contain), click the
 * value to change the selection, or remove it. Everything works from the keyboard.
 * Filters with no values are kept in the bar but should be ignored when filtering.
 */
export function FilterBar({ fields, value, defaultValue = [], onChange, trailing, accent = "#2f5fd0", className }: FilterBarProps) {
  const [inner, setInner] = useState<Filter[]>(defaultValue);
  const filters = value ?? inner;
  const [adding, setAdding] = useState<null | { step: "field" } | { step: "values"; field: string; id: string }>(null);
  const [fresh, setFresh] = useState<string | null>(null);
  const addWrap = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [end, setEnd] = useState(false);
  const fieldMap = useMemo(() => new Map(fields.map((f) => [f.key, f])), [fields]);
  useOutside(addWrap, adding !== null, () => setAdding(null));

  // Open the panel leftward when the Add button sits too close to the bar's right edge.
  useLayoutEffect(() => {
    if (!adding) return;
    // offsetLeft ignores the transform of the button's own slide animation.
    const w = addWrap.current;
    const r = rootRef.current;
    if (w && r) setEnd(w.offsetLeft + 248 > r.clientWidth);
  }, [adding, filters]);

  const commit = (next: Filter[]) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };

  const pickField = (key: string) => {
    const f = fieldMap.get(key)!;
    const id = newId();
    if (f.type === "text") {
      commit([...filters, { id, field: key, operator: "contains", values: [] }]);
      setFresh(id);
      setAdding(null);
    } else {
      setAdding({ step: "values", field: key, id });
    }
  };

  const pickValue = (key: string, id: string, v: string) => {
    const existing = filters.find((x) => x.id === id);
    if (!existing) {
      commit([...filters, { id, field: key, operator: "is", values: [v] }]);
    } else {
      const values = existing.values.includes(v) ? existing.values.filter((x) => x !== v) : [...existing.values, v];
      commit(filters.map((x) => (x.id === id ? { ...x, values } : x)));
    }
  };

  const addingFilter = adding?.step === "values" ? filters.find((x) => x.id === adding.id) : undefined;

  return (
    <div ref={rootRef} style={{ "--accent": accent } as React.CSSProperties} className={cn("relative flex flex-wrap items-center gap-1.5", className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        {filters.map((f) => {
          const field = fieldMap.get(f.field);
          if (!field) return null;
          return (
            <Chip
              key={f.id}
              filter={f}
              field={field}
              autoOpen={fresh === f.id}
              onChange={(nf) => commit(filters.map((x) => (x.id === f.id ? nf : x)))}
              onRemove={() => commit(filters.filter((x) => x.id !== f.id))}
            />
          );
        })}
      </AnimatePresence>

      <motion.div layout="position" ref={addWrap} className="relative">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={adding !== null}
          onClick={() => setAdding((a) => (a ? null : { step: "field" }))}
          className={cn(
            "flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[12.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50",
            filters.length
              ? "text-stone-500 hover:bg-stone-900/[0.05] hover:text-stone-900 dark:text-stone-400 dark:hover:bg-white/[0.07] dark:hover:text-stone-50"
              : "bg-white text-stone-700 shadow-[0_0_0_1px_rgba(28,25,23,0.1),0_1px_2px_rgba(28,25,23,0.05)] hover:text-stone-950 dark:bg-white/[0.04] dark:text-stone-300 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)] dark:hover:text-stone-50",
          )}
        >
          <ListFilter className="h-3.5 w-3.5" />
          {filters.length ? "Add" : "Filter"}
        </button>
        <AnimatePresence>
          {adding && (
            <Popover
              end={end}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.stopPropagation();
                  setAdding(null);
                }
              }}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={adding.step === "field" ? "field" : adding.field}
                  initial={{ opacity: 0, x: adding.step === "field" ? -12 : 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: adding.step === "field" ? -12 : 12 }}
                  transition={{ duration: 0.14 }}
                >
                  {adding.step === "field" ? (
                    <PickList
                      items={fields.map((f) => ({ value: f.key, label: f.label, icon: f.icon }))}
                      placeholder="Filter by…"
                      onPick={pickField}
                    />
                  ) : (
                    <PickList
                      items={fieldMap.get(adding.field)?.options ?? []}
                      selected={addingFilter?.values ?? []}
                      multi
                      title={fieldMap.get(adding.field)?.label}
                      placeholder={`${fieldMap.get(adding.field)?.label}…`}
                      onBack={() => {
                        if (!addingFilter) setAdding({ step: "field" });
                        else setAdding(null);
                      }}
                      onPick={(v) => pickValue(adding.field, adding.id, v)}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            </Popover>
          )}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {filters.length > 0 && (
          <motion.button
            type="button"
            layout="position"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => {
              commit([]);
              setAdding(null);
            }}
            className="h-7 cursor-pointer rounded-lg px-2 text-[12.5px] text-stone-400 transition-colors hover:text-stone-800 dark:hover:text-stone-100"
          >
            Clear
          </motion.button>
        )}
      </AnimatePresence>

      {trailing && <div className="ml-auto">{trailing}</div>}
    </div>
  );
}

/** Applies filters to a list. `get` returns an item's value (or values) for a field key. */
export function applyFilters<T>(items: T[], filters: Filter[], get: (item: T, field: string) => string | string[] | undefined) {
  return items.filter((item) =>
    filters.every((f) => {
      if (!f.values.length) return true;
      const raw = get(item, f.field);
      const vals = (Array.isArray(raw) ? raw : raw == null ? [] : [raw]).map(String);
      if (f.operator === "contains" || f.operator === "does not contain") {
        const hit = vals.some((v) => v.toLowerCase().includes(f.values[0].toLowerCase()));
        return f.operator === "contains" ? hit : !hit;
      }
      const hit = vals.some((v) => f.values.includes(v));
      return f.operator === "is" ? hit : !hit;
    }),
  );
}
