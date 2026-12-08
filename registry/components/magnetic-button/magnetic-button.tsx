"use client";

import React, { useRef, useState, type PointerEvent, type ReactNode } from "react";
import {
  motion,
  useMotionTemplate,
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
  /** Animated light sweep around the rim */
  shimmer?: boolean;
  /** Additional CSS classes */
  className?: string;
}

function playMagClick(ctxRef: React.MutableRefObject<AudioContext | null>) {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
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
  shimmer,
  className,
}: MagneticButtonProps) {
  const reduce = Boolean(useReducedMotion());
  const btnRef = useRef<HTMLButtonElement>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const [hovered, setHovered] = useState(false);
  const showShimmer = (shimmer ?? variant === "primary") && !reduce;

  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const glowX = useMotionValue(50);
  const glowY = useMotionValue(50);

  const springCfg = { stiffness: 220, damping: 15, mass: 0.5 };
  const outerX = useSpring(rawX, springCfg);
  const outerY = useSpring(rawY, springCfg);

  // Label travels further than the shell: dual-depth parallax.
  const innerX = useTransform(outerX, (v) => v * 0.5);
  const innerY = useTransform(outerY, (v) => v * 0.5);

  const smoothGX = useSpring(glowX, { stiffness: 300, damping: 30 });
  const smoothGY = useSpring(glowY, { stiffness: 300, damping: 30 });
  const glow = useMotionTemplate`radial-gradient(90px circle at ${smoothGX}% ${smoothGY}%, var(--mb-glow), transparent 70%)`;

  const handleMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (reduce || disabled || !btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    rawX.set(dx * strength);
    rawY.set(dy * strength);
    glowX.set(((e.clientX - rect.left) / rect.width) * 100);
    glowY.set(((e.clientY - rect.top) / rect.height) * 100);
  };

  const handleLeave = () => {
    setHovered(false);
    rawX.set(0);
    rawY.set(0);
  };

  const primary = variant === "primary";

  return (
    <motion.button
      ref={btnRef}
      type="button"
      disabled={disabled}
      onPointerEnter={() => setHovered(true)}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onClick={() => {
        if (disabled) return;
        if (sound) playMagClick(audioRef);
        onClick?.();
      }}
      style={
        {
          x: reduce ? 0 : outerX,
          y: reduce ? 0 : outerY,
          "--mb-glow": primary ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.10)",
        } as React.CSSProperties & Record<string, unknown>
      }
      whileHover={reduce ? undefined : { scale: 1.03 }}
      whileTap={reduce ? undefined : { scale: 0.95 }}
      transition={{ type: "spring", bounce: 0.35, visualDuration: 0.3 }}
      className={cn(
        "group relative inline-flex h-12 cursor-pointer select-none items-center justify-center overflow-hidden rounded-full px-6 text-[14px] font-semibold tracking-[-0.01em] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950 disabled:pointer-events-none disabled:opacity-45",
        primary
          ? "bg-zinc-950 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),inset_0_-1px_0_rgba(0,0,0,0.4),0_0_0_1px_rgba(0,0,0,0.9),0_12px_30px_-8px_rgba(0,0,0,0.5)] dark:bg-[linear-gradient(180deg,#3f3f46,#18181b)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_0_0_1px_rgba(255,255,255,0.08),0_14px_34px_-10px_rgba(0,0,0,0.9)]"
          : "border border-zinc-300 bg-white text-zinc-900 dark:border-white/[0.1] dark:bg-white/[0.03] dark:text-zinc-200 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] dark:hover:text-white",
        className
      )}
    >
      {/* Pointer-follow inner glow */}
      {!reduce && (
        <motion.span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300"
          style={{ background: glow, opacity: hovered ? 1 : 0 }}
        />
      )}

      {/* Rotating rim shimmer */}
      {showShimmer && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] p-px"
          style={{
            WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            WebkitMaskComposite: "xor",
            mask: "linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0)",
          }}
        >
          <motion.span
            className="absolute left-1/2 top-1/2 aspect-square w-[200%] -translate-x-1/2 -translate-y-1/2 bg-[conic-gradient(from_0deg,transparent_0deg,rgba(255,255,255,0.75)_40deg,transparent_90deg,transparent_360deg)]"
            animate={{ rotate: 360 }}
            transition={{ duration: 3.2, ease: "linear", repeat: Infinity }}
          />
        </span>
      )}

      <motion.span
        style={{ x: reduce ? 0 : innerX, y: reduce ? 0 : innerY }}
        className="relative inline-flex items-center gap-2"
      >
        {children}
      </motion.span>
    </motion.button>
  );
}
