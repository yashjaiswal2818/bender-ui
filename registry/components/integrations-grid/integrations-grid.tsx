"use client";

import React, { useId, useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { Check, Loader2, Plus, Search } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Integration {
  /** Unique id */
  id: string;
  /** App name */
  name: string;
  /** Category used by the filter chips */
  category: string;
  /** One line about what it does */
  description: string;
  /** App mark */
  icon: ReactNode;
  /** Tile colour behind the icon, any CSS colour */
  color?: string;
  /** Starts connected */
  connected?: boolean;
  /** Small tag, e.g. "Popular" or "Beta" */
  tag?: string;
}

export interface IntegrationsGridProps {
  /** Apps to list */
  items: Integration[];
  /** Called when an app is connected or disconnected; return a promise to show progress */
  onToggle?: (id: string, connected: boolean) => void | Promise<void>;
  /** Accent colour, any CSS colour */
  accent?: string;
  /** Additional classes */
  className?: string;
}

export function IntegrationsGrid({ items, onToggle, accent = "#7c5a2e", className }: IntegrationsGridProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [connected, setConnected] = useState<Set<string>>(() => new Set(items.filter((i) => i.connected).map((i) => i.id)));
  const [busy, setBusy] = useState<string | null>(null);

  const categories = useMemo(() => ["All", ...Array.from(new Set(items.map((i) => i.category))), "Connected"], [items]);
  const shown = items.filter(
    (i) =>
      (cat === "All" || (cat === "Connected" ? connected.has(i.id) : i.category === cat)) &&
      (i.name + i.description + i.category).toLowerCase().includes(q.trim().toLowerCase())
  );

  const toggle = async (i: Integration) => {
    const next = !connected.has(i.id);
    setBusy(i.id);
    try {
      await onToggle?.(i.id, next);
      setConnected((s) => {
        const n = new Set(s);
        if (next) n.add(i.id);
        else n.delete(i.id);
        return n;
      });
    } finally {
      setBusy(null);
    }
  };

  const spring = reduce ? { duration: 0 } : { type: "spring" as const, bounce: 0.15, visualDuration: 0.4 };

  return (
    <div className={cn("w-full", className)} style={{ ["--accent" as string]: accent }}>
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex h-10 min-w-[220px] flex-1 items-center gap-2 rounded-xl bg-white px-3 text-stone-400 shadow-[0_0_0_1px_rgba(28,25,23,0.1),0_1px_2px_rgba(28,25,23,0.04)] transition-shadow focus-within:shadow-[0_0_0_1px_var(--accent),0_0_0_4px_color-mix(in_oklab,var(--accent)_15%,transparent)] sm:max-w-[280px] dark:bg-stone-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)]">
          <Search className="h-4 w-4" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search integrations" aria-label="Search integrations" className="min-w-0 flex-1 bg-transparent text-[13.5px] text-stone-900 outline-none placeholder:text-stone-400 dark:text-stone-100" />
        </label>
        <div role="tablist" aria-label="Category" className="flex flex-wrap gap-1">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={cat === c}
              onClick={() => setCat(c)}
              className={cn("relative h-8 cursor-pointer rounded-full px-3 text-[12.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent)]", cat === c ? "text-white dark:text-stone-900" : "text-stone-600 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100")}
            >
              {cat === c && <motion.span layoutId={`${uid}-cat`} className="absolute inset-0 rounded-full bg-stone-900 dark:bg-stone-100" transition={{ type: "spring", bounce: 0.15, visualDuration: 0.3 }} />}
              <span className="relative">
                {c}
                {c === "Connected" && <span className="ml-1 tabular-nums opacity-60">{connected.size}</span>}
              </span>
            </button>
          ))}
        </div>
      </div>

      <LayoutGroup>
        <motion.ul layout={!reduce} className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {shown.map((i) => {
              const on = connected.has(i.id);
              return (
                <motion.li
                  key={i.id}
                  layout={!reduce}
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
                  transition={spring}
                  className="group relative flex flex-col rounded-2xl bg-white p-4 shadow-[0_0_0_1px_rgba(28,25,23,0.07),0_1px_2px_rgba(28,25,23,0.04)] transition-shadow hover:shadow-[0_0_0_1px_rgba(28,25,23,0.1),0_12px_30px_-14px_rgba(28,25,23,0.3)] dark:bg-stone-950 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.07)] dark:hover:shadow-[0_0_0_1px_rgba(255,255,255,0.12)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25),0_2px_6px_-2px_rgba(28,25,23,0.3)] transition-transform duration-300 group-hover:-rotate-3 group-hover:scale-105 [&_svg]:h-5 [&_svg]:w-5"
                      style={{ background: i.color ?? "#57534e" }}
                    >
                      {i.icon}
                    </span>
                    {i.tag && <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10.5px] font-semibold text-stone-600 dark:bg-white/[0.06] dark:text-stone-400">{i.tag}</span>}
                  </div>
                  <p className="mt-3 text-[14px] font-semibold tracking-[-0.01em] text-stone-900 dark:text-stone-100">{i.name}</p>
                  <p className="mt-1 flex-1 text-[12.5px] leading-relaxed text-stone-500">{i.description}</p>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-[11.5px] text-stone-400">{i.category}</span>
                    <motion.button
                      type="button"
                      layout={!reduce}
                      onClick={() => toggle(i)}
                      disabled={busy === i.id}
                      aria-pressed={on}
                      aria-label={`${on ? "Disconnect" : "Connect"} ${i.name}`}
                      transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }}
                      style={{ borderRadius: 999 }}
                      className={cn(
                        "inline-flex h-8 cursor-pointer items-center gap-1.5 px-3 text-[12px] font-semibold transition-colors disabled:cursor-progress",
                        on
                          ? "bg-[color-mix(in_oklab,var(--accent)_12%,transparent)] text-[var(--accent)] hover:bg-[color-mix(in_oklab,var(--accent)_18%,transparent)]"
                          : "bg-stone-900 text-white hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white"
                      )}
                    >
                      <AnimatePresence mode="popLayout" initial={false}>
                        <motion.span key={busy === i.id ? "busy" : String(on)} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="flex items-center gap-1.5">
                          {busy === i.id ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : on ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />}
                          {busy === i.id ? (on ? "Removing" : "Connecting") : on ? "Connected" : "Connect"}
                        </motion.span>
                      </AnimatePresence>
                    </motion.button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </motion.ul>
      </LayoutGroup>
      {shown.length === 0 && (
        <p className="py-14 text-center text-[13.5px] text-stone-500">
          No integrations match “{q}”. <button type="button" onClick={() => { setQ(""); setCat("All"); }} className="cursor-pointer font-medium text-stone-900 underline underline-offset-2 dark:text-stone-100">Clear filters</button>
        </p>
      )}
    </div>
  );
}
