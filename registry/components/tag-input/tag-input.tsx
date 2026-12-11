"use client";

import React, { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "motion/react";
import { AlertCircle, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type TagSuggestion = { value: string; label?: string; detail?: string; icon?: ReactNode };

export interface TagInputProps {
  /** Tags (controlled). */
  value?: string[];
  /** Initial tags (uncontrolled). */
  defaultValue?: string[];
  onChange?: (tags: string[]) => void;
  /** Suggestions shown while typing. Picking one adds its value. */
  suggestions?: TagSuggestion[];
  /** Return an error message to mark a tag invalid; it is still added, in red, so it can be fixed. */
  validate?: (tag: string) => string | null;
  /** Keys that turn typed text into a tag. Default Enter, comma and Tab (Tab only when there is text). */
  separators?: string[];
  /** Maximum number of tags. */
  max?: number;
  placeholder?: string;
  /** Normalise text before it becomes a tag, e.g. lower-case emails. */
  normalize?: (raw: string) => string;
  /** Accent colour for focus and the selected tag. */
  accent?: string;
  className?: string;
}

function Chip({
  tag,
  error,
  selected,
  pulse,
  onRemove,
  onSelect,
}: {
  tag: string;
  error: string | null;
  selected: boolean;
  pulse: number;
  onRemove: () => void;
  onSelect: () => void;
}) {
  const reduce = useReducedMotion();
  const controls = useAnimationControls();
  // A small shake when someone tries to add this tag again.
  useEffect(() => {
    if (pulse > 0 && !reduce) controls.start({ x: [0, -5, 5, -3, 3, 0], transition: { duration: 0.36 } });
  }, [pulse, reduce, controls]);
  return (
    <motion.li
      layout={!reduce}
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.8, transition: { duration: 0.12 } }}
      transition={{ type: "spring", bounce: 0.25, visualDuration: 0.25 }}
    >
      <motion.span
        animate={controls}
        title={error ?? undefined}
        onPointerDown={(e) => {
          e.preventDefault();
          onSelect();
        }}
        className={cn(
          "flex h-7 max-w-[240px] cursor-default items-center gap-1 rounded-lg pl-2 pr-1 text-[13px] transition-[background-color,box-shadow,color]",
          error
            ? "bg-[#b4412c]/10 text-[#b4412c] dark:bg-red-400/10 dark:text-red-300"
            : "bg-stone-900/[0.06] text-stone-800 dark:bg-white/[0.08] dark:text-stone-200",
          selected && "shadow-[0_0_0_2px_var(--accent)]",
        )}
      >
        {error && <AlertCircle className="h-3.5 w-3.5 shrink-0" />}
        <span className="truncate">{tag}</span>
        <button
          type="button"
          tabIndex={-1}
          aria-label={`Remove ${tag}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={onRemove}
          className="grid h-5 w-5 shrink-0 cursor-pointer place-items-center rounded-md opacity-50 transition hover:bg-black/10 hover:opacity-100 dark:hover:bg-white/10"
        >
          <X className="h-3 w-3" />
        </button>
      </motion.span>
    </motion.li>
  );
}

/**
 * A field that turns what you type into tags. Enter, comma or Tab makes a tag; pasting a
 * list ("a@x.com, b@y.com") splits it into many. Backspace in an empty field selects the
 * last tag and a second Backspace removes it; arrow keys walk between tags. Duplicates are
 * refused with a small shake of the existing tag, invalid tags are added in red with the
 * reason on hover, and suggestions filter as you type.
 */
export function TagInput({
  value,
  defaultValue = [],
  onChange,
  suggestions = [],
  validate,
  separators = ["Enter", ",", "Tab"],
  max,
  placeholder = "Add a tag…",
  normalize = (s) => s.trim(),
  accent = "#2f5fd0",
  className,
}: TagInputProps) {
  const reduce = useReducedMotion();
  const [inner, setInner] = useState<string[]>(defaultValue);
  const tags = value ?? inner;
  const [draft, setDraft] = useState("");
  const [selected, setSelected] = useState<number | null>(null);
  const [pulses, setPulses] = useState<Record<string, number>>({});
  const [active, setActive] = useState(0);
  const [focused, setFocused] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const uid = useId();
  const full = max !== undefined && tags.length >= max;

  const commit = (next: string[]) => {
    if (value === undefined) setInner(next);
    onChange?.(next);
  };

  const add = (raws: string[]) => {
    const next = [...tags];
    const bump: Record<string, number> = {};
    for (const raw of raws) {
      const t = normalize(raw);
      if (!t) continue;
      if (next.includes(t)) {
        bump[t] = (pulses[t] ?? 0) + 1;
        continue;
      }
      if (max !== undefined && next.length >= max) break;
      next.push(t);
    }
    if (Object.keys(bump).length) setPulses((p) => ({ ...p, ...bump }));
    if (next.length !== tags.length) commit(next);
  };

  const remove = (i: number) => {
    commit(tags.filter((_, j) => j !== i));
    setSelected(null);
    input.current?.focus();
  };

  const shown = useMemo(() => {
    const q = draft.trim().toLowerCase();
    if (!q) return [];
    return suggestions
      .filter((s) => !tags.includes(s.value) && (s.value.toLowerCase().includes(q) || s.label?.toLowerCase().includes(q)))
      .slice(0, 5);
  }, [draft, suggestions, tags]);
  const open = focused && shown.length > 0;

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (open && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + shown.length) % shown.length);
      return;
    }
    if (open && e.key === "Enter") {
      e.preventDefault();
      add([shown[active].value]);
      setDraft("");
      return;
    }
    if (separators.includes(e.key) && (e.key !== "Tab" || draft.trim())) {
      if (!draft.trim()) {
        if (e.key === "Enter") e.preventDefault();
        return;
      }
      e.preventDefault();
      add([draft]);
      setDraft("");
      setActive(0);
      return;
    }
    if (draft === "" && tags.length) {
      if (e.key === "Backspace" || e.key === "Delete") {
        e.preventDefault();
        if (selected === null) setSelected(tags.length - 1);
        else remove(selected);
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setSelected((s) => (s === null ? tags.length - 1 : Math.max(0, s - 1)));
        return;
      }
      if (e.key === "ArrowRight" && selected !== null) {
        e.preventDefault();
        setSelected((s) => (s! + 1 >= tags.length ? null : s! + 1));
        return;
      }
    }
    if (e.key === "Escape") setSelected(null);
  };

  const errors = tags.map((t) => validate?.(t) ?? null);
  const invalid = errors.filter(Boolean).length;

  return (
    <div style={{ "--accent": accent } as React.CSSProperties} className={cn("relative", className)}>
      <div
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) {
            e.preventDefault();
            input.current?.focus();
            setSelected(null);
          }
        }}
        className={cn(
          "flex min-h-11 cursor-text flex-wrap items-center gap-1.5 rounded-xl bg-white px-2 py-2 ring-1 ring-stone-900/10 transition-shadow dark:bg-stone-900 dark:ring-white/10",
          focused && "ring-2 ring-[color-mix(in_oklab,var(--accent)_60%,transparent)] dark:ring-[color-mix(in_oklab,var(--accent)_60%,transparent)]",
        )}
      >
        <ul className="contents" aria-label="Tags">
          <AnimatePresence initial={false} mode="popLayout">
            {tags.map((t, i) => (
              <Chip
                key={t}
                tag={t}
                error={errors[i]}
                selected={selected === i}
                pulse={pulses[t] ?? 0}
                onRemove={() => remove(i)}
                onSelect={() => {
                  setSelected(i);
                  input.current?.focus();
                }}
              />
            ))}
          </AnimatePresence>
        </ul>
        <motion.input
          layout={!reduce}
          ref={input}
          value={draft}
          disabled={full}
          placeholder={full ? `Up to ${max}` : tags.length ? "" : placeholder}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${uid}-list`}
          aria-activedescendant={open ? `${uid}-${active}` : undefined}
          aria-label={placeholder}
          onChange={(e) => {
            setDraft(e.target.value);
            setSelected(null);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          onPaste={(e) => {
            const raw = e.clipboardData.getData("text");
            if (/[,;\n]/.test(raw)) {
              e.preventDefault();
              add(raw.split(/[,;\n]+/));
            }
          }}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            setSelected(null);
            if (draft.trim()) {
              add([draft]);
              setDraft("");
            }
          }}
          className="h-7 min-w-[120px] flex-1 bg-transparent px-1 text-[13.5px] text-stone-900 outline-none placeholder:text-stone-400 disabled:cursor-not-allowed dark:text-stone-100"
        />
      </div>

      <AnimatePresence>
        {invalid > 0 && (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden pt-1.5 text-[12px] text-[#b4412c] dark:text-red-300"
            role="status"
          >
            {invalid === 1 ? errors.find(Boolean) : `${invalid} entries need fixing. Hover one to see why.`}
          </motion.p>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={`${uid}-list`}
            role="listbox"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.1 } }}
            transition={{ type: "spring", bounce: 0.1, visualDuration: 0.2 }}
            className="absolute inset-x-0 top-[calc(100%+6px)] z-30 rounded-xl bg-white p-1 shadow-[0_0_0_1px_rgba(28,25,23,0.08),0_16px_40px_-14px_rgba(28,25,23,0.3)] dark:bg-stone-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.09),0_16px_40px_-14px_rgba(0,0,0,0.8)]"
          >
            {shown.map((s, i) => (
              <li
                key={s.value}
                id={`${uid}-${i}`}
                role="option"
                aria-selected={i === active}
                onPointerDown={(e) => e.preventDefault()}
                onPointerEnter={() => setActive(i)}
                onClick={() => {
                  add([s.value]);
                  setDraft("");
                }}
                className={cn("flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5", i === active && "bg-stone-900/[0.045] dark:bg-white/[0.07]")}
              >
                {s.icon}
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-medium text-stone-900 dark:text-stone-100">{s.label ?? s.value}</span>
                  {(s.detail || s.label) && <span className="block truncate text-[11.5px] text-stone-500 dark:text-stone-400">{s.detail ?? s.value}</span>}
                </span>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
