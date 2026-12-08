"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  Bell,
  CornerDownLeft,
  FileText,
  Hash,
  Search,
  Settings2,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface DynamicToolbarResult {
  id: string;
  label: string;
  /** Secondary text shown on the right */
  hint?: string;
  icon?: LucideIcon;
}

export interface DynamicToolbarProps {
  /** Input placeholder when expanded */
  placeholder?: string;
  /** Called whenever search query changes */
  onSearchChange?: (query: string) => void;
  /** Items to filter while typing. Pass an empty array to hide the results list. */
  results?: DynamicToolbarResult[];
  /** Called when a result is chosen (click or Enter) */
  onSelect?: (result: DynamicToolbarResult) => void;
  /** Additional CSS classes */
  className?: string;
}

const DEFAULT_RESULTS: DynamicToolbarResult[] = [
  { id: "q4", label: "Q4 planning notes", hint: "Doc", icon: FileText },
  { id: "launch", label: "Launch checklist", hint: "Doc", icon: FileText },
  { id: "design", label: "#design-crit", hint: "Channel", icon: Hash },
  { id: "prefs", label: "Workspace preferences", hint: "⌘ ,", icon: Settings2 },
];

const iconBtn =
  "grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-[12px] text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-zinc-400";

export function DynamicToolbar({
  placeholder = "Search notes, files, commands…",
  onSearchChange,
  results = DEFAULT_RESULTS,
  onSelect,
  className,
}: DynamicToolbarProps) {
  const reduce = Boolean(useReducedMotion());
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchBtnRef = useRef<HTMLButtonElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? results.filter((r) => r.label.toLowerCase().includes(q)) : results;
  }, [query, results]);

  const close = (refocus = true) => {
    setIsOpen(false);
    if (refocus) requestAnimationFrame(() => searchBtnRef.current?.focus());
  };

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [isOpen]);

  const handleChange = (val: string) => {
    setQuery(val);
    setActive(0);
    onSearchChange?.(val);
  };

  const choose = (r: DynamicToolbarResult) => {
    onSelect?.(r);
    handleChange("");
    close();
  };

  const onInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && filtered[active]) {
      e.preventDefault();
      choose(filtered[active]);
    }
  };

  const swap = {
    initial: { opacity: 0, scale: 0.9, filter: "blur(4px)" },
    animate: { opacity: 1, scale: 1, filter: "blur(0px)" },
    exit: { opacity: 0, scale: 0.9, filter: "blur(4px)", transition: { duration: 0.1 } },
  };

  return (
    <MotionConfig
      transition={reduce ? { duration: 0 } : { type: "spring", bounce: 0.18, visualDuration: 0.38 }}
    >
      <div ref={containerRef} className={cn("relative inline-block", className)}>
        <motion.div
          layout
          initial={false}
          style={{ borderRadius: 20, width: isOpen ? 360 : "auto" }}
          className="overflow-hidden border border-white/[0.08] bg-zinc-950/95 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_1px_2px_rgba(0,0,0,0.5),0_20px_50px_-12px_rgba(0,0,0,0.7)] backdrop-blur-xl"
        >
          <motion.div layout="position" className="p-1.5">
            <AnimatePresence mode="popLayout" initial={false}>
              {!isOpen ? (
                <motion.div key="bar" {...swap} className="flex items-center gap-0.5">
                  <button type="button" aria-label="Profile" className={iconBtn}>
                    <User className="h-4 w-4" />
                  </button>
                  <button type="button" aria-label="Notifications" className={cn(iconBtn, "relative")}>
                    <Bell className="h-4 w-4" />
                    <span className="absolute top-2 right-2.5 h-1.5 w-1.5 rounded-full bg-orange-400 shadow-[0_0_0_2px_#09090b]" />
                  </button>
                  <span className="mx-1 h-4 w-px bg-white/10" />
                  <motion.button
                    ref={searchBtnRef}
                    type="button"
                    aria-label="Open search"
                    aria-expanded={false}
                    onClick={() => setIsOpen(true)}
                    whileTap={reduce ? undefined : { scale: 0.94 }}
                    className={cn(iconBtn, "bg-white/[0.07] text-zinc-100 hover:bg-white/[0.12]")}
                  >
                    <Search className="h-4 w-4" />
                  </motion.button>
                </motion.div>
              ) : (
                <motion.div key="search" {...swap} className="flex items-center gap-1">
                  <button type="button" aria-label="Back" onClick={() => close()} className={iconBtn}>
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div className="relative flex min-w-0 flex-1 items-center">
                    <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-zinc-500" />
                    <input
                      autoFocus
                      type="text"
                      role="combobox"
                      aria-expanded={filtered.length > 0}
                      aria-controls="dynamic-toolbar-results"
                      aria-activedescendant={filtered[active] ? `dt-${filtered[active].id}` : undefined}
                      value={query}
                      onChange={(e) => handleChange(e.target.value)}
                      onKeyDown={onInputKey}
                      placeholder={placeholder}
                      className="h-9 w-full rounded-[12px] bg-white/[0.05] pr-8 pl-8 text-[13px] text-zinc-100 ring-1 ring-inset ring-white/[0.06] placeholder:text-zinc-500 focus:bg-white/[0.07] focus:ring-white/[0.14] focus:outline-none"
                    />
                    <AnimatePresence>
                      {query && (
                        <motion.button
                          type="button"
                          aria-label="Clear query"
                          onClick={() => handleChange("")}
                          initial={{ opacity: 0, scale: 0.6 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.6 }}
                          className="absolute right-2 grid h-5 w-5 cursor-pointer place-items-center rounded-md bg-white/[0.08] text-zinc-400 hover:text-zinc-100"
                        >
                          <X className="h-3 w-3" />
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>

          <AnimatePresence initial={false}>
            {isOpen && results.length > 0 && (
              <motion.ul
                key="results"
                id="dynamic-toolbar-results"
                role="listbox"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0, transition: { duration: 0.15 } }}
                className="overflow-hidden border-t border-white/[0.06] px-1.5"
              >
                <li className="px-2.5 pb-1 pt-2.5 font-mono text-[9.5px] uppercase tracking-[0.18em] text-zinc-600">
                  {query ? `${filtered.length} match${filtered.length === 1 ? "" : "es"}` : "Recent"}
                </li>
                <AnimatePresence mode="popLayout" initial={false}>
                  {filtered.map((r, i) => {
                    const Icon = r.icon ?? FileText;
                    const isActive = i === active;
                    return (
                      <motion.li
                        key={r.id}
                        id={`dt-${r.id}`}
                        role="option"
                        aria-selected={isActive}
                        layout
                        initial={{ opacity: 0, y: 6, filter: "blur(3px)" }}
                        animate={{ opacity: 1, y: 0, filter: "blur(0px)", transition: { delay: reduce ? 0 : 0.04 + i * 0.035 } }}
                        exit={{ opacity: 0, transition: { duration: 0.1 } }}
                        onMouseEnter={() => setActive(i)}
                        onClick={() => choose(r)}
                        className="relative flex cursor-pointer items-center gap-2.5 rounded-[11px] px-2.5 py-2 text-[13px]"
                      >
                        {isActive && (
                          <motion.span
                            layoutId="dynamic-toolbar-active"
                            className="absolute inset-0 rounded-[11px] bg-white/[0.06] ring-1 ring-inset ring-white/[0.06]"
                          />
                        )}
                        <Icon className={cn("relative h-3.5 w-3.5", isActive ? "text-zinc-200" : "text-zinc-500")} />
                        <span className={cn("relative flex-1 truncate", isActive ? "text-zinc-50" : "text-zinc-300")}>
                          {r.label}
                        </span>
                        {isActive ? (
                          <CornerDownLeft className="relative h-3.5 w-3.5 text-zinc-500" />
                        ) : (
                          r.hint && <span className="relative font-mono text-[10.5px] text-zinc-600">{r.hint}</span>
                        )}
                      </motion.li>
                    );
                  })}
                </AnimatePresence>
                {filtered.length === 0 && (
                  <li className="px-2.5 pb-3 pt-1 text-[12.5px] text-zinc-500">
                    Nothing matches “{query}”
                  </li>
                )}
                <li aria-hidden="true" className="h-1.5" />
              </motion.ul>
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </MotionConfig>
  );
}
