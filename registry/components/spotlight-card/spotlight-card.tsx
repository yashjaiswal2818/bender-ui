"use client";

import React, { useRef, useState, type PointerEvent, type ReactNode } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
} from "motion/react";
import { cn } from "@/lib/utils";

export interface SpotlightCardProps {
  /** Card content */
  children: ReactNode;
  /** Radial spotlight radius in pixels */
  radius?: number;
  /** Spotlight tint color in CSS rgb/rgba/oklch format */
  spotlightColor?: string;
  /** Border spotlight color in CSS rgb/rgba/oklch format */
  borderColor?: string;
  /** Additional CSS classes on the outer card */
  className?: string;
}

export function SpotlightCard({
  children,
  radius = 280,
  spotlightColor = "rgba(255, 255, 255, 0.085)",
  borderColor = "rgba(255, 255, 255, 0.28)",
  className,
}: SpotlightCardProps) {
  const reduce = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);

  const mouseX = useMotionValue(-radius);
  const mouseY = useMotionValue(-radius);

  const surfaceGlow = useMotionTemplate`radial-gradient(${radius}px circle at ${mouseX}px ${mouseY}px, ${spotlightColor}, transparent 75%)`;
  const borderGlow = useMotionTemplate`radial-gradient(${Math.round(radius * 0.85)}px circle at ${mouseX}px ${mouseY}px, ${borderColor}, transparent 70%)`;

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    mouseX.set(e.clientX - rect.left);
    mouseY.set(e.clientY - rect.top);
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={() => setActive(true)}
      onPointerLeave={() => setActive(false)}
      className={cn(
        "group relative overflow-hidden rounded-2xl border border-zinc-200/90 bg-white p-5 transition-colors dark:border-white/10 dark:bg-zinc-900",
        className
      )}
    >
      {/* Illuminated 1px border ring */}
      {!reduce && (
        <motion.div
          aria-hidden="true"
          style={{
            background: borderGlow,
            WebkitMask:
              "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
            WebkitMaskComposite: "xor",
            maskComposite: "exclude",
          }}
          className={cn(
            "pointer-events-none absolute -inset-px rounded-2xl p-px transition-opacity duration-300",
            active ? "opacity-100" : "opacity-0"
          )}
        />
      )}

      {/* Inner surface radial sheen */}
      {!reduce && (
        <motion.div
          aria-hidden="true"
          style={{ background: surfaceGlow }}
          className={cn(
            "pointer-events-none absolute inset-0 transition-opacity duration-300",
            active ? "opacity-100" : "opacity-0"
          )}
        />
      )}

      <div className="relative z-10">{children}</div>
    </div>
  );
}
