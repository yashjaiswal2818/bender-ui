"use client";

import React, { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FeatureTab {
  /** Unique id */
  id: string;
  /** Tab title */
  title: string;
  /** One or two lines shown under the active title */
  description?: ReactNode;
  /** Small icon before the title */
  icon?: ReactNode;
  /** What the panel shows: a screenshot, a mock UI, a video */
  content: ReactNode;
}

export interface FeatureTabsProps {
  /** The features to cycle through */
  tabs: FeatureTab[];
  /** Milliseconds each tab stays before advancing */
  interval?: number;
  /** Advance on its own. Pauses on hover, on focus and while off screen. */
  autoPlay?: boolean;
  /** Initially active tab id */
  defaultTab?: string;
  /** Called when the active tab changes */
  onTabChange?: (id: string) => void;
  /** Accessible name for the tab list */
  label?: string;
  /** Additional classes for the root */
  className?: string;
  /** Additional classes for the panel frame */
  panelClassName?: string;
}

export function FeatureTabs({
  tabs,
  interval = 6000,
  autoPlay = true,
  defaultTab,
  onTabChange,
  label = "Features",
  className,
  panelClassName,
}: FeatureTabsProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(() => Math.max(0, tabs.findIndex((t) => t.id === defaultTab)));
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [stopped, setStopped] = useState(!autoPlay);
  const progress = useMotionValue(0);
  const progressPct = useTransform(progress, (p) => `${p * 100}%`);

  const paused = stopped || hovered || focused || !visible;

  // Reduced motion: start paused. The Play button still lets people opt in.
  useEffect(() => {
    if (reduce) setStopped(true);
  }, [reduce]);

  const select = useCallback(
    (i: number) => {
      const next = (i + tabs.length) % tabs.length;
      progress.set(0);
      setActive(next);
      onTabChange?.(tabs[next].id);
    },
    [tabs, onTabChange, progress]
  );

  // Only run the clock while the section is on screen and the page is visible.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    let inView = true;
    const sync = () => setVisible(inView && document.visibilityState === "visible");
    const io = new IntersectionObserver(([e]) => {
      inView = e.isIntersecting;
      sync();
    }, { threshold: 0.35 });
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  // The progress bar is the clock: when it fills, the next tab opens. Pausing freezes it in place.
  useEffect(() => {
    if (paused || tabs.length < 2) return;
    const remaining = 1 - progress.get();
    const ctrl = animate(progress, 1, {
      duration: (remaining * interval) / 1000,
      ease: "linear",
      onComplete: () => select(active + 1),
    });
    return () => ctrl.stop();
  }, [paused, active, interval, progress, select, tabs.length]);

  const onKeyDown = (e: React.KeyboardEvent, i: number) => {
    const keys: Record<string, number> = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 };
    if (!(e.key in keys)) return;
    e.preventDefault();
    const next = (keys[e.key] + tabs.length) % tabs.length;
    select(next);
    rootRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };

  const tab = tabs[active];

  return (
    <div
      ref={rootRef}
      className={cn("grid gap-6 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:items-center md:gap-10", className)}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false);
      }}
    >
      <div>
        <div role="tablist" aria-label={label} aria-orientation="vertical" className="flex flex-col gap-1">
          {tabs.map((t, i) => {
            const on = i === active;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                id={`${uid}-tab-${t.id}`}
                aria-selected={on}
                aria-controls={`${uid}-panel`}
                tabIndex={on ? 0 : -1}
                onClick={() => i !== active && select(i)}
                onKeyDown={(e) => onKeyDown(e, i)}
                className={cn(
                  "group relative cursor-pointer overflow-hidden rounded-2xl py-4 pl-6 pr-5 text-left outline-none transition-colors duration-300",
                  "focus-visible:ring-2 focus-visible:ring-zinc-400 dark:focus-visible:ring-zinc-500",
                  on ? "bg-zinc-100 dark:bg-white/[0.045]" : "hover:bg-zinc-50 dark:hover:bg-white/[0.02]"
                )}
              >
                {/* Track + fill along the left edge */}
                <span className="absolute bottom-4 left-2.5 top-4 w-[2px] overflow-hidden rounded-full bg-zinc-200 dark:bg-white/[0.07]">
                  {on && (
                    <motion.span
                      className="absolute inset-x-0 top-0 rounded-full bg-zinc-900 dark:bg-zinc-100"
                      style={{ height: progressPct }}
                    />
                  )}
                </span>
                <span
                  className={cn(
                    "flex items-center gap-2.5 text-[15px] font-semibold tracking-[-0.015em] transition-colors duration-300",
                    on ? "text-zinc-950 dark:text-zinc-50" : "text-zinc-500 group-hover:text-zinc-700 dark:text-zinc-500 dark:group-hover:text-zinc-300"
                  )}
                >
                  {t.icon && <span className="grid h-4 w-4 shrink-0 place-items-center [&>svg]:h-4 [&>svg]:w-4">{t.icon}</span>}
                  {t.title}
                </span>
                <AnimatePresence initial={false}>
                  {on && t.description && (
                    <motion.span
                      key="desc"
                      className="block overflow-hidden"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={reduce ? { duration: 0 } : { type: "spring", bounce: 0, visualDuration: 0.4 }}
                    >
                      <span className={cn("block pt-1.5 text-[13.5px] leading-relaxed text-zinc-600 dark:text-zinc-400", t.icon && "pl-[26px]")}>
                        {t.description}
                      </span>
                    </motion.span>
                  )}
                </AnimatePresence>
              </button>
            );
          })}
        </div>
        {autoPlay && tabs.length > 1 && (
          <button
            type="button"
            onClick={() => setStopped((s) => !s)}
            aria-label={stopped ? "Resume auto-advance" : "Pause auto-advance"}
            className="ml-6 mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-1 text-[11.5px] font-medium text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-800 focus-visible:outline-2 focus-visible:outline-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-200"
          >
            {stopped ? <Play className="h-3 w-3 fill-current" /> : <Pause className="h-3 w-3 fill-current" />}
            {stopped ? "Play" : "Pause"}
          </button>
        )}
      </div>

      <div
        id={`${uid}-panel`}
        role="tabpanel"
        aria-labelledby={`${uid}-tab-${tab.id}`}
        className={cn(
          "relative aspect-[4/3] overflow-hidden rounded-[22px] bg-zinc-100 ring-1 ring-black/5 dark:bg-zinc-900 dark:ring-white/[0.07]",
          panelClassName
        )}
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.div
            key={tab.id}
            className="absolute inset-0"
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.04, filter: "blur(10px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98, filter: "blur(6px)", transition: { duration: 0.25 } }}
            transition={{ type: "spring", bounce: 0, visualDuration: 0.55 }}
          >
            {tab.content}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
