"use client";

import React, {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { cn } from "@/lib/utils";

export interface MagneticDockItem {
  /** Unique item identifier */
  id: string;
  /** Accessible label and floating tooltip title */
  label: string;
  /** Icon element rendered inside the dock tile */
  icon: ReactNode;
  /** Optional notification count or dot badge */
  badge?: number | boolean;
  /** Optional click callback */
  onClick?: () => void;
}

export interface MagneticDockProps {
  /** Dock items to render */
  items: MagneticDockItem[];
  /** Controlled active item id */
  activeId?: string;
  /** Default active item id when uncontrolled */
  defaultActiveId?: string;
  /** Called when an item is selected */
  onSelect?: (id: string) => void;
  /** Resting icon button size in pixels */
  baseSize?: number;
  /** Peak magnified size in pixels when directly hovered */
  magnification?: number;
  /** Proximity radius in pixels affecting neighboring icons */
  distance?: number;
  /** Enable subtle synthesized Web Audio hover/select ticks */
  sound?: boolean;
  /** Accessible label for the navigation dock */
  ariaLabel?: string;
  /** Additional CSS classes on the outer dock container */
  className?: string;
}

function playMicroTick(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  freq: number,
  gainPeak = 0.14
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
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.022);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  } catch {
    // AudioContext unavailable
  }
}

interface DockButtonProps {
  item: MagneticDockItem;
  index: number;
  isActive: boolean;
  mouseX: MotionValue<number>;
  baseSize: number;
  magnification: number;
  distance: number;
  reduce: boolean;
  dotLayoutId: string;
  onActivate: () => void;
  onHoverTick: () => void;
  onKeyNav: (e: KeyboardEvent<HTMLButtonElement>, index: number) => void;
  registerRef: (el: HTMLButtonElement | null) => void;
}

function DockButton({
  item,
  index,
  isActive,
  mouseX,
  baseSize,
  magnification,
  distance,
  reduce,
  dotLayoutId,
  onActivate,
  onHoverTick,
  onKeyNav,
  registerRef,
}: DockButtonProps) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [hovered, setHovered] = useState(false);

  const deltaX = useTransform(mouseX, (val) => {
    const bounds = ref.current?.getBoundingClientRect();
    if (!bounds || !Number.isFinite(val)) return Infinity;
    return val - (bounds.left + bounds.width / 2);
  });

  // Smooth Gaussian proximity curve
  const targetSize = useTransform(deltaX, (d) => {
    if (reduce || !Number.isFinite(d) || Math.abs(d) > distance) return baseSize;
    const ratio = d / distance;
    const gaussian = Math.exp(-3.2 * ratio * ratio);
    return baseSize + (magnification - baseSize) * gaussian;
  });

  const targetLift = useTransform(targetSize, [baseSize, magnification], [0, -8]);

  const size = useSpring(targetSize, {
    stiffness: 380,
    damping: 26,
    mass: 0.35,
  });

  const y = useSpring(targetLift, {
    stiffness: 380,
    damping: 26,
    mass: 0.35,
  });

  const iconScale = useTransform(
    size,
    [baseSize, magnification],
    [1, 1 + ((magnification - baseSize) / baseSize) * 0.48]
  );

  return (
    <div className="relative flex flex-col items-center">
      <AnimatePresence>
        {hovered && (
          <motion.span
            role="tooltip"
            initial={reduce ? { opacity: 1 } : { opacity: 0, y: 4, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 2, scale: 0.96 }}
            transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute -top-10 z-20 whitespace-nowrap rounded-lg border border-zinc-200/80 bg-zinc-950 px-2.5 py-1 text-[11.5px] font-medium text-white shadow-sm dark:border-zinc-700/80 dark:bg-white dark:text-zinc-950"
          >
            {item.label}
          </motion.span>
        )}
      </AnimatePresence>

      <motion.button
        ref={(el) => {
          ref.current = el;
          registerRef(el);
        }}
        type="button"
        aria-label={item.label}
        aria-current={isActive ? "page" : undefined}
        style={{ width: size, height: size, y: reduce ? 0 : y }}
        whileTap={reduce ? undefined : { scale: 0.9 }}
        onPointerEnter={() => {
          setHovered(true);
          onHoverTick();
        }}
        onPointerLeave={() => setHovered(false)}
        onFocus={() => setHovered(true)}
        onBlur={() => setHovered(false)}
        onClick={onActivate}
        onKeyDown={(e) => onKeyNav(e, index)}
        className={cn(
          "relative flex cursor-pointer items-center justify-center rounded-2xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-white/40",
          isActive
            ? "border-zinc-900/15 bg-zinc-950 text-white shadow-[0_6px_16px_rgba(0,0,0,0.18)] dark:border-white/25 dark:bg-white dark:text-zinc-950"
            : "border-zinc-200/90 bg-white text-zinc-700 shadow-[0_2px_6px_rgba(0,0,0,0.05)] hover:text-zinc-950 dark:border-white/10 dark:bg-zinc-800/90 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
        )}
      >
        <motion.span
          style={{ scale: reduce ? 1 : iconScale }}
          className="flex items-center justify-center"
        >
          {item.icon}
        </motion.span>

        {item.badge !== undefined && item.badge !== false && item.badge !== 0 && (
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute -right-1 -top-1 flex items-center justify-center rounded-full bg-rose-500 text-[10px] font-semibold tabular-nums text-white ring-2 ring-zinc-100 dark:ring-zinc-950",
              typeof item.badge === "number" ? "h-4 min-w-4 px-1" : "h-2.5 w-2.5"
            )}
          >
            {typeof item.badge === "number"
              ? item.badge > 99
                ? "99+"
                : item.badge
              : null}
          </span>
        )}
      </motion.button>

      {/* Active indicator dot */}
      <div className="mt-1.5 flex h-1.5 items-center justify-center">
        {isActive && (
          <motion.span
            layoutId={dotLayoutId}
            transition={{
              type: "spring",
              stiffness: reduce ? 900 : 480,
              damping: reduce ? 60 : 32,
            }}
            className="h-1 w-1 rounded-full bg-zinc-900 dark:bg-white"
          />
        )}
      </div>
    </div>
  );
}

export function MagneticDock({
  items,
  activeId: controlledActiveId,
  defaultActiveId,
  onSelect,
  baseSize = 44,
  magnification = 66,
  distance = 135,
  sound = true,
  ariaLabel = "Application dock",
  className,
}: MagneticDockProps) {
  const reduce = Boolean(useReducedMotion());
  const dotLayoutId = useId();
  const audioRef = useRef<AudioContext | null>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const mouseX = useMotionValue(Infinity);

  const [internalActive, setInternalActive] = useState(
    defaultActiveId ?? items[0]?.id ?? ""
  );
  const activeId = controlledActiveId ?? internalActive;

  const handleSelect = (item: MagneticDockItem) => {
    setInternalActive(item.id);
    onSelect?.(item.id);
    item.onClick?.();
    if (sound) playMicroTick(audioRef, 640, 0.18);
  };

  const handleKeyNav = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = -1;
    if (e.key === "ArrowRight") nextIndex = (index + 1) % items.length;
    else if (e.key === "ArrowLeft")
      nextIndex = (index - 1 + items.length) % items.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = items.length - 1;

    if (nextIndex !== -1) {
      e.preventDefault();
      buttonRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <nav
      aria-label={ariaLabel}
      style={{ height: baseSize + 28 }}
      onPointerMove={(e) => {
        if (e.pointerType === "mouse") mouseX.set(e.clientX);
      }}
      onPointerLeave={() => mouseX.set(Infinity)}
      className={cn(
        "inline-flex items-end gap-2 rounded-[22px] border border-zinc-200/90 bg-zinc-100/90 px-3 pb-2 pt-3 shadow-[0_10px_30px_rgba(0,0,0,0.08)] backdrop-blur-md dark:border-white/12 dark:bg-zinc-900/95 dark:shadow-[0_12px_32px_rgba(0,0,0,0.45)]",
        className
      )}
    >
      {items.map((item, index) => (
        <DockButton
          key={item.id}
          item={item}
          index={index}
          isActive={activeId === item.id}
          mouseX={mouseX}
          baseSize={baseSize}
          magnification={magnification}
          distance={distance}
          reduce={reduce}
          dotLayoutId={dotLayoutId}
          onActivate={() => handleSelect(item)}
          onHoverTick={() => {
            if (sound) playMicroTick(audioRef, 420 + index * 24, 0.11);
          }}
          onKeyNav={handleKeyNav}
          registerRef={(el) => {
            buttonRefs.current[index] = el;
          }}
        />
      ))}
    </nav>
  );
}
