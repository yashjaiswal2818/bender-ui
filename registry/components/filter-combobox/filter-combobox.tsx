"use client";

import React, {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ComboboxOption {
  /** Unique option identifier */
  id: string;
  /** Visible option label */
  label: string;
  /** Optional subtle right-hand metadata */
  meta?: string;
}

export interface FilterComboboxProps {
  /** Searchable options list */
  options: ComboboxOption[];
  /** Controlled selected option ids */
  value?: string[];
  /** Initial selected option ids when uncontrolled */
  defaultValue?: string[];
  /** Called whenever selected ids change */
  onValueChange?: (ids: string[]) => void;
  /** Input placeholder text */
  placeholder?: string;
  /** Start with the dropdown open */
  defaultOpen?: boolean;
  /** Accessible label for the combobox */
  ariaLabel?: string;
  /** Additional CSS classes */
  className?: string;
}

export function FilterCombobox({
  options,
  value: controlledValue,
  defaultValue = [],
  onValueChange,
  placeholder = "Filter by status or tag…",
  defaultOpen = false,
  ariaLabel = "Filter options",
  className,
}: FilterComboboxProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [internalValue, setInternalValue] = useState<string[]>(defaultValue);
  const [open, setOpen] = useState(defaultOpen);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const selected = controlledValue ?? internalValue;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.meta ?? "").toLowerCase().includes(q)
    );
  }, [options, query]);

  const safeActive = filtered.length
    ? Math.min(activeIndex, filtered.length - 1)
    : -1;

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open]);

  const toggleOption = (id: string) => {
    const exists = selected.includes(id);
    const next = exists
      ? selected.filter((item) => item !== id)
      : [...selected, id];
    setInternalValue(next);
    onValueChange?.(next);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) setOpen(true);
      else if (filtered.length)
        setActiveIndex((safeActive + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (filtered.length)
        setActiveIndex((safeActive - 1 + filtered.length) % filtered.length);
    } else if (e.key === "Enter" && open && safeActive >= 0) {
      e.preventDefault();
      toggleOption(filtered[safeActive].id);
    } else if (e.key === "Escape") {
      setOpen(false);
    } else if (e.key === "Backspace" && !query && selected.length > 0) {
      toggleOption(selected[selected.length - 1]);
    }
  };

  const selectedObjects = selected
    .map((id) => options.find((o) => o.id === id))
    .filter((o): o is ComboboxOption => Boolean(o));

  return (
    <div ref={rootRef} className={cn("relative w-full max-w-[380px]", className)}>
      {/* Combobox input bar — locked single-line height so chips never shift layout */}
      <div
        onClick={() => {
          setOpen(true);
          inputRef.current?.focus();
        }}
        className="flex h-[44px] w-full cursor-text items-center gap-1.5 rounded-xl border border-zinc-200/90 bg-white px-2.5 text-zinc-900 shadow-2xs transition-colors focus-within:border-zinc-400 dark:border-white/12 dark:bg-zinc-900 dark:text-zinc-100 dark:focus-within:border-white/30"
      >
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <AnimatePresence initial={false}>
            {selectedObjects.map((item) => (
              <motion.span
                key={item.id}
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                className="inline-flex h-6.5 shrink-0 items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-100 px-2 text-[12px] font-medium whitespace-nowrap text-zinc-800 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200"
              >
                <span>{item.label}</span>
                <button
                  type="button"
                  aria-label={`Remove ${item.label}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleOption(item.id);
                  }}
                  className="cursor-pointer rounded text-zinc-400 transition-colors hover:text-zinc-900 dark:hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </motion.span>
            ))}
          </AnimatePresence>

          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={`${uid}-listbox`}
            aria-label={ariaLabel}
            value={query}
            onFocus={() => setOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
              if (!open) setOpen(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={selectedObjects.length === 0 ? placeholder : "Add…"}
            className="min-w-[68px] flex-1 bg-transparent py-1 text-[13px] text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500"
          />
        </div>

        <div className="flex shrink-0 items-center gap-1 pl-1">
          {selected.length > 0 && (
            <button
              type="button"
              aria-label="Clear selection"
              onClick={(e) => {
                e.stopPropagation();
                setInternalValue([]);
                onValueChange?.([]);
              }}
              className="grid h-6 w-6 cursor-pointer place-items-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-white/10 dark:hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "h-4 w-4 text-zinc-400 transition-transform duration-200",
              open && "rotate-180"
            )}
          />
        </div>
      </div>

      {/* Dropdown panel — positioned out-of-flow so toggling never shifts surrounding UI */}
      <AnimatePresence>
        {open && (
          <motion.div
            id={`${uid}-listbox`}
            role="listbox"
            aria-multiselectable="true"
            initial={
              reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }
            }
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute top-full right-0 left-0 z-30 mt-2 overflow-hidden rounded-xl border border-zinc-200/90 bg-white p-1.5 shadow-[0_14px_36px_rgba(0,0,0,0.12)] dark:border-white/12 dark:bg-zinc-900 dark:shadow-[0_18px_46px_rgba(0,0,0,0.55)]"
          >
            {filtered.length === 0 ? (
              <div className="px-3 py-5 text-center text-[12.5px] text-zinc-400">
                No matching options
              </div>
            ) : (
              filtered.map((opt, idx) => {
                const isSelected = selected.includes(opt.id);
                const isActive = idx === safeActive;

                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onPointerEnter={() => setActiveIndex(idx)}
                    onClick={() => toggleOption(opt.id)}
                    className={cn(
                      "relative flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors",
                      isSelected
                        ? "font-medium text-zinc-950 dark:text-white"
                        : "text-zinc-600 dark:text-zinc-300"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={`${uid}-combo-hover`}
                        transition={
                          reduce
                            ? { duration: 0.06 }
                            : { type: "spring", stiffness: 520, damping: 38 }
                        }
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-lg bg-zinc-100 dark:bg-white/[0.07]"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-2">
                      <span
                        className={cn(
                          "grid h-4 w-4 place-items-center rounded border transition-colors",
                          isSelected
                            ? "border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                            : "border-zinc-300 dark:border-zinc-600"
                        )}
                      >
                        {isSelected && <Check className="h-3 w-3 stroke-[2.5]" />}
                      </span>
                      <span>{opt.label}</span>
                    </span>
                    {opt.meta && (
                      <span className="relative z-10 font-mono text-[11px] tabular-nums text-zinc-400">
                        {opt.meta}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
