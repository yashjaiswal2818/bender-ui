"use client";

import React, {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CornerDownLeft, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CommandItem {
  /** Unique command identifier */
  id: string;
  /** Visible action label */
  label: string;
  /** Group heading this item belongs to */
  group?: string;
  /** Optional leading icon */
  icon?: ReactNode;
  /** Optional keyboard shortcut keys shown on the right */
  shortcut?: string[];
  /** Extra search terms matched during filtering */
  keywords?: string[];
  /** Callback fired when the command is executed */
  onSelect?: () => void;
}

export interface CommandPaletteProps {
  /** List of searchable commands */
  items: CommandItem[];
  /** Controlled open state (used in modal mode) */
  open?: boolean;
  /** Called when open state changes */
  onOpenChange?: (open: boolean) => void;
  /** Render as a floating modal overlay or inline surface */
  mode?: "modal" | "inline";
  /** Search input placeholder */
  placeholder?: string;
  /** Empty-state message when no command matches */
  emptyLabel?: string;
  /** Bind global Cmd+K / Ctrl+K shortcut in modal mode */
  enableShortcut?: boolean;
  /** Enable synthesized Web Audio navigation ticks */
  sound?: boolean;
  /** Called whenever any command is chosen */
  onCommand?: (item: CommandItem) => void;
  /** Additional CSS classes on the palette panel */
  className?: string;
}

function playClick(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  freq: number,
  gainPeak = 0.12
) {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") void ctx.resume();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.026);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.032);
  } catch {
    // AudioContext unavailable
  }
}

export function CommandPalette({
  items,
  open: controlledOpen,
  onOpenChange,
  mode = "modal",
  placeholder = "Search commands…",
  emptyLabel = "No matching commands.",
  enableShortcut = true,
  sound = true,
  onCommand,
  className,
}: CommandPaletteProps) {
  const reduce = useReducedMotion();
  const baseId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<AudioContext | null>(null);

  const [internalOpen, setInternalOpen] = useState(mode === "inline");
  const isOpen = mode === "inline" ? true : (controlledOpen ?? internalOpen);

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const setOpen = useCallback(
    (next: boolean) => {
      setInternalOpen(next);
      onOpenChange?.(next);
      if (!next) {
        setQuery("");
        setActiveIndex(0);
      }
    },
    [onOpenChange]
  );

  // Global Cmd+K / Ctrl+K toggle in modal mode
  useEffect(() => {
    if (mode !== "modal" || !enableShortcut) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!isOpen);
      } else if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enableShortcut, isOpen, mode, setOpen]);

  useEffect(() => {
    if (mode === "modal" && isOpen) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 20);
      return () => window.clearTimeout(id);
    }
  }, [isOpen, mode]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const haystack = [
        item.label,
        item.group ?? "",
        ...(item.keywords ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [items, query]);

  const grouped = useMemo(() => {
    const groups: { name: string; entries: { item: CommandItem; flatIndex: number }[] }[] = [];
    let flatIndex = 0;
    for (const item of filtered) {
      const name = item.group ?? "Actions";
      let bucket = groups.find((g) => g.name === name);
      if (!bucket) {
        bucket = { name, entries: [] };
        groups.push(bucket);
      }
      bucket.entries.push({ item, flatIndex: flatIndex++ });
    }
    return groups;
  }, [filtered]);

  const safeActive = filtered.length
    ? Math.min(activeIndex, filtered.length - 1)
    : -1;

  const execute = useCallback(
    (item: CommandItem) => {
      if (sound) playClick(audioRef, 680, 0.16);
      item.onSelect?.();
      onCommand?.(item);
      if (mode === "modal") setOpen(false);
    },
    [mode, onCommand, setOpen, sound]
  );

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!filtered.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = (safeActive + 1) % filtered.length;
      setActiveIndex(next);
      if (sound) playClick(audioRef, 440, 0.09);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const next = (safeActive - 1 + filtered.length) % filtered.length;
      setActiveIndex(next);
      if (sound) playClick(audioRef, 400, 0.09);
    } else if (e.key === "Enter" && safeActive >= 0) {
      e.preventDefault();
      execute(filtered[safeActive]);
    } else if (e.key === "Escape" && mode === "modal") {
      e.preventDefault();
      setOpen(false);
    }
  };

  const panel = (
    <div
      role="dialog"
      aria-label="Command palette"
      className={cn(
        "w-full max-w-[430px] overflow-hidden rounded-2xl border border-zinc-200/90 bg-white text-zinc-900 shadow-[0_20px_50px_rgba(0,0,0,0.14)] ring-1 ring-inset ring-white/[0.05] dark:border-white/12 dark:bg-zinc-900/95 dark:text-zinc-100 dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)]",
        className
      )}
    >
      {/* Search bar */}
      <div className="flex items-center gap-2.5 border-b border-zinc-200/80 px-3.5 py-2.5 dark:border-white/10">
        <Search className="h-4 w-4 shrink-0 text-zinc-400" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
          aria-controls={`${baseId}-listbox`}
          aria-activedescendant={
            safeActive >= 0 ? `${baseId}-opt-${filtered[safeActive].id}` : undefined
          }
          className="w-full bg-transparent text-[14px] text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-500"
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              setQuery("");
              setActiveIndex(0);
              inputRef.current?.focus();
            }}
            className="rounded-md p-1 text-zinc-400 transition-colors hover:text-zinc-700 dark:hover:text-zinc-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : mode === "modal" ? (
          <kbd className="rounded-md border border-zinc-200 bg-zinc-100 px-1.5 py-0.5 font-mono text-[10.5px] text-zinc-500 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-400">
            ESC
          </kbd>
        ) : null}
      </div>

      {/* Results list */}
      <div
        id={`${baseId}-listbox`}
        role="listbox"
        className="max-h-[260px] overflow-y-auto p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {grouped.length === 0 ? (
          <div className="px-3 py-8 text-center text-[13px] text-zinc-500 dark:text-zinc-400">
            {emptyLabel}
          </div>
        ) : (
          grouped.map((group) => (
            <div key={group.name} className="mb-1 last:mb-0">
              <div className="px-2.5 pb-1 pt-2 text-[11px] font-medium uppercase tracking-[0.04em] text-zinc-400 dark:text-zinc-500">
                {group.name}
              </div>
              {group.entries.map(({ item, flatIndex }) => {
                const isActive = flatIndex === safeActive;
                return (
                  <button
                    key={item.id}
                    id={`${baseId}-opt-${item.id}`}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    onPointerEnter={() => setActiveIndex(flatIndex)}
                    onClick={() => execute(item)}
                    className={cn(
                      "relative flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition-colors",
                      isActive
                        ? "text-zinc-950 dark:text-white"
                        : "text-zinc-600 dark:text-zinc-300"
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId={`${baseId}-active-row`}
                        transition={
                          reduce
                            ? { duration: 0.06 }
                            : { type: "spring", stiffness: 520, damping: 38 }
                        }
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 -z-0 rounded-lg bg-zinc-100 dark:bg-white/[0.08]"
                      />
                    )}
                    <span className="relative z-10 flex min-w-0 items-center gap-2.5">
                      {item.icon && (
                        <span className="shrink-0 text-zinc-400 dark:text-zinc-400">
                          {item.icon}
                        </span>
                      )}
                      <span className="truncate font-medium">{item.label}</span>
                    </span>
                    {item.shortcut && item.shortcut.length > 0 && (
                      <span className="relative z-10 flex shrink-0 items-center gap-1">
                        {item.shortcut.map((k) => (
                          <kbd
                            key={k}
                            className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-zinc-200 bg-white px-1 font-mono text-[10.5px] text-zinc-500 dark:border-white/10 dark:bg-zinc-800/90 dark:text-zinc-400"
                          >
                            {k}
                          </kbd>
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))
        )}
      </div>

      {/* Subtle footer hint */}
      <div className="flex items-center justify-between border-t border-zinc-200/80 px-3.5 py-2 text-[11.5px] text-zinc-400 dark:border-white/10 dark:text-zinc-500">
        <span>Use ↑↓ to navigate</span>
        <span className="inline-flex items-center gap-1">
          <CornerDownLeft className="h-3 w-3" />
          Select
        </span>
      </div>
    </div>
  );

  if (mode === "inline") return panel;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-[14vh] backdrop-blur-[2px]"
        >
          <motion.div
            initial={reduce ? { opacity: 1 } : { opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: -6 }}
            transition={{ type: "spring", stiffness: 460, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[480px]"
          >
            {panel}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
