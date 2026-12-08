"use client";

import React, {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface RadialMenuItem {
  /** Unique action identifier */
  id: string;
  /** Visible action label shown in the center hub on hover */
  label: string;
  /** Icon rendered inside the radial node */
  icon: ReactNode;
  /** Callback fired when this action is selected */
  onSelect?: () => void;
}

export interface RadialMenuProps {
  /** Radial action nodes (recommended 4–8 items) */
  items: RadialMenuItem[];
  /** Orbit radius in pixels from center trigger to node centers */
  radius?: number;
  /** Start expanded on mount */
  defaultOpen?: boolean;
  /** Called whenever any radial action is selected */
  onSelect?: (item: RadialMenuItem) => void;
  /** Enable synthesized Web Audio sweep & click ticks */
  sound?: boolean;
  /** Accessible label for the center trigger button */
  triggerLabel?: string;
  /** Additional CSS classes */
  className?: string;
}

function playRadialTick(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  freq = 480,
  gainPeak = 0.13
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
    osc.frequency.exponentialRampToValueAtTime(freq * 0.75, now + 0.025);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.025);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.032);
  } catch {
    // AudioContext unavailable
  }
}

export function RadialMenu({
  items,
  radius = 88,
  defaultOpen = false,
  onSelect,
  sound = true,
  triggerLabel = "Toggle quick actions",
  className,
}: RadialMenuProps) {
  const reduce = Boolean(useReducedMotion());
  const rootRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const audioRef = useRef<AudioContext | null>(null);

  const [open, setOpen] = useState(defaultOpen);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
        setHoveredIdx(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    setHoveredIdx(null);
    if (sound) playRadialTick(audioRef, next ? 560 : 380, 0.14);
  };

  const handleNodeKey = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      const next = (idx + 1) % items.length;
      setHoveredIdx(next);
      nodeRefs.current[next]?.focus();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = (idx - 1 + items.length) % items.length;
      setHoveredIdx(next);
      nodeRefs.current[next]?.focus();
    }
  };

  const activeItem = hoveredIdx !== null ? items[hoveredIdx] : null;
  const stageSize = radius * 2 + 72;

  return (
    <div
      ref={rootRef}
      style={{ width: stageSize, height: stageSize }}
      className={cn(
        "relative inline-flex select-none items-center justify-center",
        className
      )}
    >
      {/* Subtle orbital guide ring when open */}
      <motion.div
        aria-hidden="true"
        animate={{
          opacity: open ? 1 : 0,
          scale: open ? 1 : 0.65,
        }}
        transition={
          reduce
            ? { duration: 0.1 }
            : { type: "spring", stiffness: 360, damping: 28 }
        }
        style={{ width: radius * 2, height: radius * 2 }}
        className="pointer-events-none absolute rounded-full border border-dashed border-zinc-300/80 dark:border-white/12"
      />

      {/* Radial action nodes */}
      <AnimatePresence>
        {open &&
          items.map((item, idx) => {
            const angle = (idx / items.length) * Math.PI * 2 - Math.PI / 2;
            const x = Math.round(Math.cos(angle) * radius);
            const y = Math.round(Math.sin(angle) * radius);
            const isHovered = hoveredIdx === idx;

            return (
              <motion.button
                key={item.id}
                ref={(el) => {
                  nodeRefs.current[idx] = el;
                }}
                type="button"
                role="menuitem"
                aria-label={item.label}
                title={item.label}
                initial={
                  reduce
                    ? { opacity: 0, x, y }
                    : { opacity: 0, x: 0, y: 0, scale: 0.4 }
                }
                animate={{
                  opacity: 1,
                  x,
                  y,
                  scale: !reduce && isHovered ? 1.14 : 1,
                }}
                exit={
                  reduce
                    ? { opacity: 0 }
                    : { opacity: 0, x: 0, y: 0, scale: 0.4 }
                }
                transition={
                  reduce
                    ? { duration: 0.1 }
                    : {
                        type: "spring",
                        stiffness: 420,
                        damping: 26,
                        delay: idx * 0.025,
                      }
                }
                onPointerEnter={() => {
                  setHoveredIdx(idx);
                  if (sound) playRadialTick(audioRef, 440 + idx * 36, 0.1);
                }}
                onPointerLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                onKeyDown={(e) => handleNodeKey(e, idx)}
                onClick={() => {
                  if (sound) playRadialTick(audioRef, 700, 0.16);
                  item.onSelect?.();
                  onSelect?.(item);
                }}
                className={cn(
                  "absolute z-10 grid h-11 w-11 cursor-pointer place-items-center rounded-full border shadow-[0_6px_18px_rgba(0,0,0,0.12)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400",
                  isHovered
                    ? "border-zinc-950 bg-zinc-950 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                    : "border-zinc-200/90 bg-white text-zinc-700 dark:border-white/14 dark:bg-zinc-900 dark:text-zinc-200"
                )}
              >
                {item.icon}
              </motion.button>
            );
          })}
      </AnimatePresence>

      {/* Center hub trigger */}
      <motion.button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={triggerLabel}
        onClick={toggle}
        whileTap={reduce ? undefined : { scale: 0.93 }}
        className="relative z-20 grid h-13 w-13 cursor-pointer place-items-center rounded-full border border-zinc-200/90 bg-zinc-950 text-white shadow-[0_10px_28px_rgba(0,0,0,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-white/20 dark:bg-white dark:text-zinc-950"
      >
        <motion.span
          animate={{ rotate: open ? 45 : 0 }}
          transition={
            reduce
              ? { duration: 0.08 }
              : { type: "spring", stiffness: 460, damping: 28 }
          }
        >
          <Plus className="h-5 w-5" />
        </motion.span>
      </motion.button>

      {/* Floating readout pill below the ring */}
      <AnimatePresence mode="wait">
        {open && activeItem && (
          <motion.span
            key={activeItem.id}
            initial={reduce ? { opacity: 1 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 2 }}
            transition={{ duration: 0.12 }}
            className="pointer-events-none absolute -bottom-2 rounded-full border border-zinc-200/90 bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-zinc-900 shadow-sm dark:border-white/12 dark:bg-zinc-900 dark:text-zinc-100"
          >
            {activeItem.label}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}
