"use client";

import React, { useRef, type PointerEvent, type ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { cn } from "@/lib/utils";

export interface MagneticButtonProps {
  /** Button label or content */
  children: ReactNode;
  /** Magnetic pull strength (0.1–0.6) */
  strength?: number;
  /** Visual variant */
  variant?: "primary" | "outline";
  /** Click callback */
  onClick?: () => void;
  /** Disable interaction */
  disabled?: boolean;
  /** Enable synthesized Web Audio tactile click */
  sound?: boolean;
  /** Additional CSS classes */
  className?: string;
}

function playMagClick(ctxRef: React.MutableRefObject<AudioContext | null>) {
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
    osc.frequency.setValueAtTime(560, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.028);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  } catch {
    // AudioContext unavailable
  }
}

export function MagneticButton({
  children,
  strength = 0.34,
  variant = "primary",
  onClick,
  disabled = false,
  sound = true,
  className,
}: MagneticButtonProps) {
  const reduce = Boolean(useReducedMotion());
  const btnRef = useRef<HTMLButtonElement>(null);
  const audioRef = useRef<AudioContext | null>(null);

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);

  const springCfg = { stiffness: 280, damping: 20, mass: 0.45 };
  const outerX = useSpring(rawX, springCfg);
  const outerY = useSpring(rawY, springCfg);

  // Inner content pulls slightly further for dual-depth parallax
  const innerX = useTransform(outerX, (v) => v * 0.42);
  const innerY = useTransform(outerY, (v) => v * 0.42);

  const handleMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (reduce || disabled || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    rawX.set(dx * strength);
    rawY.set(dy * strength);
  };

  const handleLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  return (
    <motion.button
      ref={btnRef}
      type="button"
      disabled={disabled}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onClick={() => {
        if (disabled) return;
        if (sound) playMagClick(audioRef);
        onClick?.();
      }}
      style={{
        x: reduce ? 0 : outerX,
        y: reduce ? 0 : outerY,
      }}
      whileTap={reduce ? undefined : { scale: 0.96 }}
      className={cn(
        "group relative inline-flex h-12 cursor-pointer select-none items-center justify-center rounded-full border px-6 text-[14px] font-medium tracking-[-0.01em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 disabled:pointer-events-none disabled:opacity-45",
        variant === "primary"
          ? "border-zinc-900 bg-zinc-950 text-white shadow-[0_10px_28px_rgba(0,0,0,0.22)] hover:bg-zinc-800 dark:border-white/25 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-100"
          : "border-zinc-300 bg-white text-zinc-900 hover:border-zinc-400 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-white/30",
        className
      )}
    >
      <motion.span
        style={{
          x: reduce ? 0 : innerX,
          y: reduce ? 0 : innerY,
        }}
        className="inline-flex items-center gap-2"
      >
        {children}
      </motion.span>
    </motion.button>
  );
}
