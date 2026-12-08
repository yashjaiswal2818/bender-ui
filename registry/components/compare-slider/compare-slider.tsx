"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { ChevronsLeftRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CompareSliderProps {
  /** Content revealed on the left side */
  before: ReactNode;
  /** Content revealed on the right side */
  after: ReactNode;
  /** Optional corner label for the left layer */
  beforeLabel?: string;
  /** Optional corner label for the right layer */
  afterLabel?: string;
  /** Initial split percentage (0–100) */
  defaultPosition?: number;
  /** Controlled split percentage (0–100) */
  position?: number;
  /** Called when the split percentage changes */
  onPositionChange?: (pct: number) => void;
  /** Accessible label for the comparison slider */
  ariaLabel?: string;
  /** Enable subtle Web Audio center-detent tick */
  sound?: boolean;
  /** Additional CSS classes on the outer frame */
  className?: string;
}

function playCompareTick(ctxRef: React.MutableRefObject<AudioContext | null>) {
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
    osc.type = "sine";
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.022);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  } catch {
    // AudioContext unavailable
  }
}

export function CompareSlider({
  before,
  after,
  beforeLabel = "Before",
  afterLabel = "After",
  defaultPosition = 50,
  position: controlledPosition,
  onPositionChange,
  ariaLabel = "Compare before and after",
  sound = true,
  className,
}: CompareSliderProps) {
  const reduce = Boolean(useReducedMotion());
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);
  const crossedCenterRef = useRef(false);
  const audioRef = useRef<AudioContext | null>(null);

  const [internalPos, setInternalPos] = useState(
    Math.max(0, Math.min(100, defaultPosition))
  );
  const [dragging, setDragging] = useState(false);

  const pct =
    controlledPosition !== undefined
      ? Math.max(0, Math.min(100, controlledPosition))
      : internalPos;

  const rawPct = useMotionValue(pct);
  const smoothPct = useSpring(rawPct, {
    stiffness: reduce ? 900 : 520,
    damping: reduce ? 60 : 40,
    mass: 0.45,
  });

  useEffect(() => {
    rawPct.set(pct);
  }, [pct, rawPct]);

  const rightClip = useTransform(smoothPct, (p) => Math.max(0, 100 - p));
  const beforeClip = useMotionTemplate`inset(0 ${rightClip}% 0 0)`;
  const dividerLeft = useMotionTemplate`${smoothPct}%`;

  const updatePct = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(100, Math.round(next * 10) / 10));
      setInternalPos(clamped);
      onPositionChange?.(clamped);

      const nearCenter = Math.abs(clamped - 50) <= 1.2;
      if (nearCenter && !crossedCenterRef.current) {
        crossedCenterRef.current = true;
        if (sound) playCompareTick(audioRef);
      } else if (!nearCenter) {
        crossedCenterRef.current = false;
      }
    },
    [onPositionChange, sound]
  );

  const setFromClientX = useCallback(
    (clientX: number) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = ((clientX - rect.left) / rect.width) * 100;
      updatePct(ratio);
    },
    [updatePct]
  );

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;
    setDragging(true);
    setFromClientX(e.clientX);
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    setFromClientX(e.clientX);
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    draggingRef.current = false;
    setDragging(false);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? 10 : 2;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      updatePct(pct - step);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      updatePct(pct + step);
    } else if (e.key === "Home") {
      e.preventDefault();
      updatePct(0);
    } else if (e.key === "End") {
      e.preventDefault();
      updatePct(100);
    }
  };

  return (
    <div
      ref={containerRef}
      role="slider"
      tabIndex={0}
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(pct)}
      aria-valuetext={`${Math.round(pct)}%`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onKeyDown={handleKeyDown}
      className={cn(
        "relative w-full max-w-[540px] touch-none select-none overflow-hidden rounded-2xl border border-zinc-200/90 shadow-[0_14px_38px_rgba(0,0,0,0.14)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-white/12 dark:shadow-[0_18px_46px_rgba(0,0,0,0.5)]",
        dragging ? "cursor-grabbing" : "cursor-ew-resize",
        className
      )}
    >
      {/* Right ("After") base layer */}
      <div className="relative w-full">{after}</div>

      {/* Left ("Before") clipped overlay */}
      <motion.div
        style={{ clipPath: beforeClip }}
        className="pointer-events-none absolute inset-0"
      >
        {before}
      </motion.div>

      {/* Corner badges */}
      {beforeLabel && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 left-3 z-20 rounded-full border border-black/10 bg-white/85 px-2.5 py-0.5 text-[11px] font-medium text-zinc-900 backdrop-blur-sm"
        >
          {beforeLabel}
        </span>
      )}
      {afterLabel && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 right-3 z-20 rounded-full border border-white/15 bg-zinc-950/80 px-2.5 py-0.5 text-[11px] font-medium text-zinc-100 backdrop-blur-sm"
        >
          {afterLabel}
        </span>
      )}

      {/* Divider hairline + tactile handle */}
      <motion.div
        aria-hidden="true"
        style={{ left: dividerLeft }}
        className="pointer-events-none absolute inset-y-0 z-30 -ml-px w-[2px] bg-white/90 shadow-[0_0_12px_rgba(0,0,0,0.45)]"
      >
        <div
          className={cn(
            "absolute top-1/2 left-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-black/10 bg-white text-zinc-900 shadow-[0_4px_16px_rgba(0,0,0,0.3)] transition-transform",
            dragging ? "scale-110" : "scale-100"
          )}
        >
          <ChevronsLeftRight className="h-4 w-4" />
        </div>
      </motion.div>
    </div>
  );
}
