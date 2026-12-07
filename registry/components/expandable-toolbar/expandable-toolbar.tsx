"use client";

import React, {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ExpandableToolbarItem {
  /** Unique tool identifier */
  id: string;
  /** Accessible name and tooltip label */
  label: string;
  /** Icon rendered inside the toolbar button */
  icon: ReactNode;
  /** Expandable panel content shown above the bar when this tool is active */
  panel?: ReactNode | ((helpers: { close: () => void; announce: (msg: string) => void }) => ReactNode);
  /** Immediate click handler for one-shot action buttons without a panel */
  onAction?: (helpers: { announce: (msg: string) => void }) => void;
}

export interface ExpandableToolbarProps {
  /** Tools rendered along the bar */
  items: ExpandableToolbarItem[];
  /** Controlled active panel id */
  activeId?: string | null;
  /** Initial open panel id when uncontrolled */
  defaultActiveId?: string | null;
  /** Called when the active panel changes */
  onActiveChange?: (id: string | null) => void;
  /** Accessible label for the toolbar */
  ariaLabel?: string;
  /** Enable synthesized Web Audio tactile clicks */
  sound?: boolean;
  /** Additional CSS classes */
  className?: string;
}

function playToolbarClick(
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
    osc.frequency.exponentialRampToValueAtTime(freq * 0.74, now + 0.025);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.032);
  } catch {
    // AudioContext unavailable
  }
}

export function ExpandableToolbar({
  items,
  activeId: controlledActive,
  defaultActiveId = null,
  onActiveChange,
  ariaLabel = "Workspace controls",
  sound = true,
  className,
}: ExpandableToolbarProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const audioRef = useRef<AudioContext | null>(null);

  const [internalActive, setInternalActive] = useState<string | null>(
    defaultActiveId
  );
  const [focusIdx, setFocusIdx] = useState(0);
  const [statusMsg, setStatusMsg] = useState("");

  const activeId =
    controlledActive !== undefined ? controlledActive : internalActive;

  const setActive = (next: string | null) => {
    setInternalActive(next);
    onActiveChange?.(next);
  };

  useEffect(() => {
    if (!activeId) return;
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setInternalActive(null);
        onActiveChange?.(null);
        btnRefs.current[focusIdx]?.focus();
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setInternalActive(null);
        onActiveChange?.(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [activeId, focusIdx, onActiveChange]);

  const activeItem = items.find((it) => it.id === activeId && it.panel);

  const handleToolbarKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!items.length) return;
    let next = -1;
    if (e.key === "ArrowRight") next = (focusIdx + 1) % items.length;
    else if (e.key === "ArrowLeft")
      next = (focusIdx - 1 + items.length) % items.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = items.length - 1;

    if (next !== -1) {
      e.preventDefault();
      setFocusIdx(next);
      btnRefs.current[next]?.focus();
    }
  };

  const announce = (msg: string) => setStatusMsg(msg);
  const close = () => {
    setActive(null);
    if (sound) playToolbarClick(audioRef, 380);
  };

  return (
    <div
      ref={rootRef}
      className={cn("inline-flex flex-col items-center", className)}
    >
      <motion.div
        layout
        transition={
          reduce
            ? { duration: 0.1 }
            : { type: "spring", stiffness: 430, damping: 33, mass: 0.8 }
        }
        className="overflow-hidden rounded-[22px] border border-zinc-200/90 bg-white text-zinc-900 shadow-[0_14px_38px_rgba(0,0,0,0.12)] dark:border-white/12 dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_18px_46px_rgba(0,0,0,0.55)]"
      >
        <AnimatePresence initial={false} mode="wait">
          {activeItem && (
            <motion.div
              key={activeItem.id}
              id={`${uid}-panel-${activeItem.id}`}
              role="region"
              aria-label={activeItem.label}
              initial={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
              animate={reduce ? { opacity: 1 } : { opacity: 1, height: "auto" }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={
                reduce
                  ? { duration: 0.1 }
                  : {
                      height: { type: "spring", stiffness: 420, damping: 34 },
                      opacity: { duration: 0.16 },
                    }
              }
              className="w-full min-w-[300px] overflow-hidden border-b border-zinc-200/80 dark:border-white/10 sm:min-w-[360px]"
            >
              <div className="flex items-center justify-between px-3.5 pt-3 pb-2">
                <span className="text-[12px] font-semibold tracking-[-0.01em] text-zinc-500 dark:text-zinc-400">
                  {activeItem.label}
                </span>
                <button
                  type="button"
                  aria-label={`Close ${activeItem.label}`}
                  onClick={close}
                  className="grid h-6 w-6 cursor-pointer place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-zinc-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="px-3.5 pb-3.5">
                {typeof activeItem.panel === "function"
                  ? activeItem.panel({ close, announce })
                  : activeItem.panel}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Persistent bottom control strip */}
        <div
          role="toolbar"
          aria-label={ariaLabel}
          onKeyDown={handleToolbarKey}
          className="flex items-center justify-center gap-1 p-1.5"
        >
          {items.map((item, idx) => {
            const hasPanel = Boolean(item.panel);
            const isOpen = hasPanel && activeId === item.id;

            return (
              <button
                key={item.id}
                ref={(el) => {
                  btnRefs.current[idx] = el;
                }}
                type="button"
                tabIndex={idx === focusIdx ? 0 : -1}
                aria-label={item.label}
                title={item.label}
                aria-expanded={hasPanel ? isOpen : undefined}
                aria-controls={hasPanel ? `${uid}-panel-${item.id}` : undefined}
                onFocus={() => setFocusIdx(idx)}
                onClick={() => {
                  if (hasPanel) {
                    const next = isOpen ? null : item.id;
                    setActive(next);
                    if (sound) playToolbarClick(audioRef, next ? 560 : 400);
                  } else {
                    if (sound) playToolbarClick(audioRef, 620);
                    item.onAction?.({ announce });
                  }
                }}
                className={cn(
                  "relative inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center gap-1.5 rounded-2xl px-3 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-white/45",
                  isOpen
                    ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950 dark:text-zinc-300 dark:hover:bg-white/[0.07] dark:hover:text-white"
                )}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            );
          })}
        </div>
      </motion.div>

      <p role="status" className="sr-only">
        {statusMsg}
      </p>
    </div>
  );
}
