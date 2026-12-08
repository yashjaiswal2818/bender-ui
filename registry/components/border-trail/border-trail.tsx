"use client";

import React from "react";
import { motion, useReducedMotion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";

export interface BorderTrailProps {
  /** Additional classes for the travelling highlight beam */
  className?: string;
  /** Length of the travelling beam in pixels */
  size?: number;
  /** Beam colour (any CSS colour). Drives the head, tail and glow. */
  color?: string;
  /** Run a second beam half a lap behind the first */
  dual?: boolean;
  /** Soft outer glow around the beam head */
  glow?: boolean;
  /** Custom motion transition */
  transition?: Transition;
  /** Called when a cycle completes */
  onAnimationComplete?: () => void;
  /** Inline styles for the travelling beam */
  style?: React.CSSProperties;
}

function Beam({
  size,
  color,
  className,
  style,
  transition,
  delayFraction,
  onAnimationComplete,
}: {
  size: number;
  color: string;
  className?: string;
  style?: React.CSSProperties;
  transition: Transition;
  delayFraction: number;
  onAnimationComplete?: () => void;
}) {
  const duration = typeof transition.duration === "number" ? transition.duration : 5;
  return (
    <motion.div
      className={cn("absolute aspect-square", className)}
      style={{
        width: size,
        offsetPath: `rect(0 auto auto 0 round ${size}px)`,
        background: `radial-gradient(closest-side at 85% 50%, #fff 0%, ${color} 18%, transparent 60%), linear-gradient(to left, ${color} 0%, color-mix(in oklab, ${color} 40%, transparent) 40%, transparent 100%)`,
        ...style,
      }}
      animate={{ offsetDistance: ["0%", "100%"] }}
      transition={{ ...transition, delay: -duration * delayFraction }}
      onAnimationComplete={onAnimationComplete}
    />
  );
}

export function BorderTrail({
  className,
  size = 80,
  color = "#e4e4e7",
  dual = false,
  glow = true,
  transition,
  onAnimationComplete,
  style,
}: BorderTrailProps) {
  const reduce = Boolean(useReducedMotion());

  const t: Transition = transition ?? { repeat: Infinity, duration: 5, ease: "linear" };

  if (reduce) return null;

  const beams = dual ? [0, 0.5] : [0];
  const mask =
    "[mask-clip:padding-box,border-box] [mask-composite:intersect] [mask-image:linear-gradient(transparent,transparent),linear-gradient(#000,#000)]";

  return (
    <>
      {/* Crisp beam clipped to the border ring */}
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-0 rounded-[inherit] border border-transparent",
          mask
        )}
      >
        {beams.map((f) => (
          <Beam
            key={f}
            size={size}
            color={color}
            className={className}
            style={style}
            transition={t}
            delayFraction={f}
            onAnimationComplete={f === 0 ? onAnimationComplete : undefined}
          />
        ))}
      </div>

      {/* Blurred bloom riding the same path, bleeding just outside the edge */}
      {glow && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-px rounded-[inherit] border-[3px] border-transparent opacity-70 blur-[6px] [mask-clip:padding-box,border-box] [mask-composite:intersect] [mask-image:linear-gradient(transparent,transparent),linear-gradient(#000,#000)]"
        >
          {beams.map((f) => (
            <Beam
              key={f}
              size={size * 0.7}
              color={color}
              transition={t}
              delayFraction={f}
            />
          ))}
        </div>
      )}
    </>
  );
}
