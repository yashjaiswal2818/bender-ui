"use client";

import React, {
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { motion, useReducedMotion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";

export type ElasticTabsFeel = "crisp" | "bouncy" | "liquid";
export type ElasticTabsVariant = "pill" | "underline";
export type ElasticTabsSize = "sm" | "md" | "lg";

export interface ElasticTabItem {
  /** Unique tab identifier */
  id: string;
  /** Visible tab label */
  label: string;
  /** Optional leading icon */
  icon?: ReactNode;
  /** Optional count badge shown beside the label */
  badge?: number | string;
  /** Disable this individual tab */
  disabled?: boolean;
}

export interface ElasticTabsProps {
  /** Ordered tab definitions */
  tabs: ElasticTabItem[];
  /** Controlled active tab id */
  value?: string;
  /** Initial active tab id when uncontrolled */
  defaultValue?: string;
  /** Called when the active tab changes */
  onValueChange?: (id: string) => void;
  /** Spring physics personality */
  feel?: ElasticTabsFeel;
  /** Visual indicator style */
  variant?: ElasticTabsVariant;
  /** Size scale */
  size?: ElasticTabsSize;
  /** Enable synthesized Web Audio tactile switch click */
  sound?: boolean;
  /** Accessible label for the tablist */
  ariaLabel?: string;
  /** Additional CSS classes */
  className?: string;
}

const FEEL_SPRINGS: Record<ElasticTabsFeel, Transition> = {
  crisp: { type: "spring", stiffness: 520, damping: 38, mass: 0.7 },
  bouncy: { type: "spring", stiffness: 420, damping: 22, mass: 0.85 },
  liquid: { type: "spring", stiffness: 260, damping: 24, mass: 1.05 },
};

const SIZE_CLASSES: Record<ElasticTabsSize, string> = {
  sm: "h-8 px-3 text-[12.5px] gap-1.5",
  md: "h-9 px-3.5 text-[13.5px] gap-2",
  lg: "h-11 px-4 text-[14.5px] gap-2",
};

function playSwitchClick(ctxRef: React.MutableRefObject<AudioContext | null>) {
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
    osc.frequency.setValueAtTime(540, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.025);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.038);
  } catch {
    // AudioContext unavailable
  }
}

export function ElasticTabs({
  tabs,
  value: controlledValue,
  defaultValue,
  onValueChange,
  feel = "bouncy",
  variant = "pill",
  size = "md",
  sound = true,
  ariaLabel = "Sections",
  className,
}: ElasticTabsProps) {
  const reduce = useReducedMotion();
  const baseId = useId();
  const audioRef = useRef<AudioContext | null>(null);
  const buttonRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [internalValue, setInternalValue] = useState(
    defaultValue ?? tabs.find((t) => !t.disabled)?.id ?? tabs[0]?.id ?? ""
  );
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const activeId = controlledValue ?? internalValue;
  const transition: Transition = reduce
    ? { duration: 0.08 }
    : FEEL_SPRINGS[feel];

  const selectTab = (id: string) => {
    if (id === activeId) return;
    setInternalValue(id);
    onValueChange?.(id);
    if (sound) playSwitchClick(audioRef);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const enabledIndices = tabs
      .map((t, i) => (t.disabled ? -1 : i))
      .filter((i) => i !== -1);
    if (!enabledIndices.length) return;

    const currentPos = enabledIndices.indexOf(index);
    let targetIndex = -1;

    if (e.key === "ArrowRight") {
      targetIndex = enabledIndices[(currentPos + 1) % enabledIndices.length];
    } else if (e.key === "ArrowLeft") {
      targetIndex =
        enabledIndices[
          (currentPos - 1 + enabledIndices.length) % enabledIndices.length
        ];
    } else if (e.key === "Home") {
      targetIndex = enabledIndices[0];
    } else if (e.key === "End") {
      targetIndex = enabledIndices[enabledIndices.length - 1];
    }

    if (targetIndex !== -1) {
      e.preventDefault();
      const targetTab = tabs[targetIndex];
      selectTab(targetTab.id);
      buttonRefs.current[targetIndex]?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      onPointerLeave={() => setHoveredId(null)}
      className={cn(
        "relative inline-flex max-w-full items-center",
        variant === "pill" &&
          "rounded-2xl border border-zinc-200/90 bg-zinc-100 p-1 shadow-[inset_0_1px_2px_rgba(0,0,0,0.04)] dark:border-white/12 dark:bg-zinc-900",
        variant === "underline" &&
          "gap-1 border-b border-zinc-200 dark:border-zinc-800",
        className
      )}
    >
      {tabs.map((tab, index) => {
        const isActive = tab.id === activeId;
        const isHovered = hoveredId === tab.id;

        return (
          <button
            key={tab.id}
            ref={(el) => {
              buttonRefs.current[index] = el;
            }}
            type="button"
            role="tab"
            id={`${baseId}-tab-${tab.id}`}
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            disabled={tab.disabled}
            onPointerEnter={() => !tab.disabled && setHoveredId(tab.id)}
            onClick={() => !tab.disabled && selectTab(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={cn(
              "relative z-10 inline-flex cursor-pointer select-none items-center justify-center whitespace-nowrap font-medium tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/40 dark:focus-visible:ring-white/40",
              variant === "pill" ? "rounded-xl" : "rounded-lg",
              SIZE_CLASSES[size],
              isActive
                ? "text-zinc-950 dark:text-white"
                : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200",
              tab.disabled && "pointer-events-none opacity-40"
            )}
          >
            {/* Ghost hover pill */}
            {isHovered && !isActive && (
              <motion.span
                layoutId={`${baseId}-hover`}
                transition={{
                  type: "spring",
                  stiffness: reduce ? 900 : 500,
                  damping: reduce ? 60 : 38,
                }}
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-0 -z-10",
                  variant === "pill"
                    ? "rounded-xl bg-zinc-200/60 dark:bg-zinc-800/70"
                    : "mb-1 rounded-lg bg-zinc-100 dark:bg-zinc-800/60"
                )}
              />
            )}

            {/* Elastic active indicator */}
            {isActive && (
              <motion.span
                layoutId={`${baseId}-active`}
                transition={transition}
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute -z-10",
                  variant === "pill"
                    ? "inset-0 rounded-xl bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08),0_1px_1px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.04] dark:bg-zinc-800 dark:ring-white/10"
                    : "inset-x-1 -bottom-[1px] h-[2px] rounded-full bg-zinc-950 dark:bg-white"
                )}
              />
            )}

            {tab.icon && <span className="shrink-0">{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={cn(
                  "inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums transition-colors",
                  isActive
                    ? "bg-zinc-900/10 text-zinc-900 dark:bg-white/15 dark:text-white"
                    : "bg-zinc-200/80 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                )}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
