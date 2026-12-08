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

export interface HoloCardProps {
  /** Card content rendered above the foil layer */
  children: ReactNode;
  /** Maximum 3D tilt angle in degrees */
  maxTilt?: number;
  /** Foil intensity (0–1) */
  foilOpacity?: number;
  /** Additional CSS classes on the card shell */
  className?: string;
}

export function HoloCard({
  children,
  maxTilt = 14,
  foilOpacity = 0.55,
  className,
}: HoloCardProps) {
  const reduce = Boolean(useReducedMotion());
  const cardRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);

  // Normalized pointer coordinates (0..1)
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);

  const springCfg = { stiffness: 320, damping: 28, mass: 0.6 };
  const smoothX = useSpring(px, springCfg);
  const smoothY = useSpring(py, springCfg);

  const rotateY = useTransform(smoothX, [0, 1], [-maxTilt, maxTilt]);
  const rotateX = useTransform(smoothY, [0, 1], [maxTilt, -maxTilt]);

  const glareX = useTransform(smoothX, [0, 1], [0, 100]);
  const glareY = useTransform(smoothY, [0, 1], [0, 100]);
  const foilAngle = useTransform(smoothX, [0, 1], [105, 165]);

  const specularGlare = useMotionTemplate`radial-gradient(240px circle at ${glareX}% ${glareY}%, rgba(255,255,255,0.28), transparent 68%)`;
  const iridescentFoil = useMotionTemplate`linear-gradient(${foilAngle}deg, rgba(56,189,248,0.34) 0%, rgba(168,85,247,0.34) 32%, rgba(244,114,182,0.34) 62%, rgba(52,211,153,0.34) 100%)`;

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    px.set(x);
    py.set(y);
  };

  const handleLeave = () => {
    setHovered(false);
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <div style={{ perspective: 900 }} className="inline-flex">
      <motion.div
        ref={cardRef}
        onPointerEnter={() => setHovered(true)}
        onPointerMove={handlePointerMove}
        onPointerLeave={handleLeave}
        style={{
          rotateX: reduce ? 0 : rotateX,
          rotateY: reduce ? 0 : rotateY,
          transformStyle: "preserve-3d",
        }}
        className={cn(
          "relative w-[332px] overflow-hidden rounded-[22px] border border-white/15 bg-zinc-950 text-white shadow-[0_24px_60px_rgba(0,0,0,0.55)] will-change-transform",
          className
        )}
      >
        {/* Subtle fine carbon grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.07)_1px,transparent_1px)] [background-size:14px_14px]"
        />

        {/* Iridescent holographic foil sheen */}
        {!reduce && (
          <motion.div
            aria-hidden="true"
            style={{
              background: iridescentFoil,
              opacity: hovered ? foilOpacity : 0.14,
              mixBlendMode: "color-dodge",
            }}
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          />
        )}

        {/* Specular pointer glare */}
        {!reduce && (
          <motion.div
            aria-hidden="true"
            style={{
              background: specularGlare,
              opacity: hovered ? 1 : 0,
            }}
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          />
        )}

        {/* Inner hairline highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[22px] ring-1 ring-inset ring-white/15"
        />

        <div className="relative z-10">{children}</div>
      </motion.div>
    </div>
  );
}
