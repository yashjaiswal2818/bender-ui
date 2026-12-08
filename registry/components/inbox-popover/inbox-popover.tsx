"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Bell, Check, CheckCheck, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface InboxMessage {
  /** Unique notification identifier */
  id: string;
  /** Sender initials or short badge */
  actor: string;
  /** Notification title */
  title: string;
  /** Short timestamp (e.g. "2m ago") */
  time: string;
  /** Whether the message is unread */
  unread?: boolean;
}

export interface InboxPopoverProps {
  /** Initial notification items */
  defaultItems: InboxMessage[];
  /** Start with the popover open */
  defaultOpen?: boolean;
  /** Called when an item is marked read */
  onRead?: (id: string) => void;
  /** Called when an item is archived/removed */
  onArchive?: (id: string) => void;
  /** Enable synthesized Web Audio click ticks */
  sound?: boolean;
  /** Additional CSS classes */
  className?: string;
}

function playInboxTick(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  freq = 500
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
    osc.frequency.exponentialRampToValueAtTime(freq * 0.76, now + 0.024);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  } catch {
    // AudioContext unavailable
  }
}

export function InboxPopover({
  defaultItems,
  defaultOpen = false,
  onRead,
  onArchive,
  sound = true,
  className,
}: InboxPopoverProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const audioRef = useRef<AudioContext | null>(null);

  const [open, setOpen] = useState(defaultOpen);
  const [tab, setTab] = useState<"all" | "unread">("all");
  const [items, setItems] = useState<InboxMessage[]>(defaultItems);

  const unreadCount = useMemo(
    () => items.filter((it) => it.unread).length,
    [items]
  );

  const visible = useMemo(
    () => (tab === "unread" ? items.filter((it) => it.unread) : items),
    [items, tab]
  );

  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const markRead = (id: string) => {
    setItems((prev) =>
      prev.map((it) => (it.id === id ? { ...it, unread: false } : it))
    );
    onRead?.(id);
    if (sound) playInboxTick(audioRef, 560);
  };

  const markAllRead = () => {
    setItems((prev) => prev.map((it) => ({ ...it, unread: false })));
    if (sound) playInboxTick(audioRef, 680);
  };

  const archive = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
    onArchive?.(id);
    if (sound) playInboxTick(audioRef, 360);
  };

  return (
    <div
      ref={rootRef}
      className={cn(
        "relative inline-flex w-full max-w-[380px] flex-col items-end",
        className
      )}
    >
      {/* Bell trigger */}
      <button
        type="button"
        aria-expanded={open}
        aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
        onClick={() => {
          setOpen((v) => !v);
          if (sound) playInboxTick(audioRef, open ? 380 : 520);
        }}
        className="relative grid h-10 w-10 cursor-pointer place-items-center rounded-xl border border-zinc-200/90 bg-white text-zinc-700 shadow-xs transition-colors hover:text-zinc-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-white/12 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:text-white"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[10px] font-semibold tabular-nums text-white ring-2 ring-white dark:ring-zinc-950">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Popover panel */}
      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Notifications inbox"
            initial={
              reduce
                ? { opacity: 0 }
                : { opacity: 0, y: -6, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              reduce
                ? { opacity: 0 }
                : { opacity: 0, y: -4, scale: 0.98 }
            }
            transition={{ type: "spring", stiffness: 460, damping: 32 }}
            style={{ transformOrigin: "top right" }}
            className="absolute top-full right-0 z-30 mt-2.5 w-full overflow-hidden rounded-2xl border border-zinc-200/90 bg-white text-zinc-900 shadow-[0_18px_46px_rgba(0,0,0,0.14)] dark:border-white/12 dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_22px_54px_rgba(0,0,0,0.6)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-zinc-200/80 px-3.5 py-2.5 dark:border-white/10">
              <div className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 p-0.5 dark:bg-zinc-800/80">
                {(["all", "unread"] as const).map((t) => {
                  const active = tab === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTab(t)}
                      className={cn(
                        "relative cursor-pointer rounded-md px-2.5 py-1 text-[11.5px] font-medium capitalize transition-colors",
                        active
                          ? "text-zinc-950 dark:text-white"
                          : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                      )}
                    >
                      {active && (
                        <motion.span
                          layoutId={`${uid}-inbox-tab`}
                          transition={{
                            type: "spring",
                            stiffness: 480,
                            damping: 34,
                          }}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-md bg-white shadow-2xs dark:bg-zinc-700"
                        />
                      )}
                      <span className="relative z-10">
                        {t}
                        {t === "unread" && unreadCount > 0
                          ? ` (${unreadCount})`
                          : ""}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={unreadCount === 0}
                onClick={markAllRead}
                className="inline-flex cursor-pointer items-center gap-1 text-[11.5px] font-medium text-zinc-500 transition-colors hover:text-zinc-950 disabled:cursor-not-allowed disabled:opacity-40 dark:text-zinc-400 dark:hover:text-white"
              >
                <CheckCheck className="h-3.5 w-3.5" />
                Mark all read
              </button>
            </div>

            {/* Notification rows */}
            <div className="max-h-[252px] divide-y divide-zinc-200/70 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden dark:divide-white/8">
              <AnimatePresence initial={false}>
                {visible.length === 0 ? (
                  <div className="flex flex-col items-center justify-center gap-1.5 py-9 text-center">
                    <Check className="h-4 w-4 text-emerald-500" />
                    <span className="text-[13px] font-medium text-zinc-700 dark:text-zinc-300">
                      All caught up
                    </span>
                  </div>
                ) : (
                  visible.map((item) => (
                    <motion.div
                      key={item.id}
                      layout
                      initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
                      transition={{ duration: 0.16 }}
                      className="group flex items-center justify-between gap-3 px-3.5 py-3 transition-colors hover:bg-zinc-50 dark:hover:bg-white/[0.03]"
                    >
                      <button
                        type="button"
                        onClick={() => markRead(item.id)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left focus-visible:outline-none"
                      >
                        <span className="relative grid h-8 w-8 shrink-0 place-items-center rounded-full border border-zinc-200 bg-zinc-100 font-mono text-[11px] font-semibold text-zinc-700 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-200">
                          {item.actor}
                          {item.unread && (
                            <span className="absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-sky-500 ring-2 ring-white dark:ring-zinc-900" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div
                            className={cn(
                              "truncate text-[13px]",
                              item.unread
                                ? "font-medium text-zinc-950 dark:text-white"
                                : "text-zinc-500 dark:text-zinc-400"
                            )}
                          >
                            {item.title}
                          </div>
                          <div className="text-[11px] text-zinc-400 dark:text-zinc-500">
                            {item.time}
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        aria-label={`Archive ${item.title}`}
                        onClick={() => archive(item.id)}
                        className="grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-md text-zinc-400 opacity-0 transition-opacity hover:bg-zinc-200/70 hover:text-zinc-800 focus-visible:opacity-100 group-hover:opacity-100 dark:hover:bg-white/10 dark:hover:text-zinc-200"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
