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
  /** Card content rendered above the foil layer. Children lift toward the viewer on tilt. */
  children: ReactNode;
  /** Maximum 3D tilt angle in degrees */
  maxTilt?: number;
  /** Foil intensity (0–1) */
  foilOpacity?: number;
  /** How far (px) the content floats above the card surface */
  depth?: number;
  /** Play a slow idle sheen sweep while the card is at rest */
  idleSheen?: boolean;
  /** Additional CSS classes on the card shell */
  className?: string;
}

// Fine diagonal guilloché-like pattern the foil is masked through.
const FOIL_MASK =
  "repeating-linear-gradient(115deg, #000 0px, #000 1px, rgba(0,0,0,0.35) 2px, rgba(0,0,0,0.35) 4px)";

const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)' opacity='0.5'/></svg>\")";

export function HoloCard({
  children,
  maxTilt = 12,
  foilOpacity = 0.32,
  depth = 28,
  idleSheen = true,
  className,
}: HoloCardProps) {
  const reduce = Boolean(useReducedMotion());
  const cardRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);

  const springCfg = { stiffness: 180, damping: 20, mass: 0.7 };
  const smoothX = useSpring(px, springCfg);
  const smoothY = useSpring(py, springCfg);
  const lift = useSpring(0, { stiffness: 260, damping: 24 });

  const rotateY = useTransform(smoothX, [0, 1], [-maxTilt, maxTilt]);
  const rotateX = useTransform(smoothY, [0, 1], [maxTilt, -maxTilt]);
  const contentZ = useTransform(lift, [0, 1], [0, depth]);
  const scale = useTransform(lift, [0, 1], [1, 1.025]);

  const gx = useTransform(smoothX, [0, 1], [0, 100]);
  const gy = useTransform(smoothY, [0, 1], [0, 100]);
  const foilShift = useTransform(smoothX, [0, 1], [0, 100]);
  const foilShiftY = useTransform(smoothY, [0, 1], [0, 100]);
  const shadowX = useTransform(smoothX, [0, 1], [18, -18]);
  const shadowY = useTransform(smoothY, [0, 1], [10, 38]);

  const glare = useMotionTemplate`radial-gradient(farthest-corner circle at ${gx}% ${gy}%, rgba(255,255,255,0.34) 0%, rgba(255,255,255,0.08) 28%, transparent 60%)`;
  const foil = useMotionTemplate`linear-gradient(120deg, #5eead4 0%, #a5b4fc 18%, #f0abfc 34%, #fde68a 50%, #67e8f9 66%, #c4b5fd 82%, #5eead4 100%) ${foilShift}% ${foilShiftY}% / 300% 300%`;
  const edge = useMotionTemplate`radial-gradient(180px circle at ${gx}% ${gy}%, rgba(255,255,255,0.55), transparent 70%)`;
  const dropShadow = useMotionTemplate`${shadowX}px ${shadowY}px 60px -18px rgba(0,0,0,0.75), 0 2px 4px rgba(0,0,0,0.4)`;

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduce || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    px.set(Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)));
    py.set(Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)));
  };

  const handleEnter = () => {
    setHovered(true);
    if (!reduce) lift.set(1);
  };

  const handleLeave = () => {
    setHovered(false);
    px.set(0.5);
    py.set(0.5);
    lift.set(0);
  };

  return (
    <div style={{ perspective: 1000 }} className="inline-flex">
      <motion.div
        ref={cardRef}
        onPointerEnter={handleEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handleLeave}
        style={{
          rotateX: reduce ? 0 : rotateX,
          rotateY: reduce ? 0 : rotateY,
          scale: reduce ? 1 : scale,
          boxShadow: reduce ? undefined : dropShadow,
          transformStyle: "preserve-3d",
        }}
        className={cn(
          "relative w-[340px] rounded-[22px] bg-zinc-950 text-white will-change-transform",
          className
        )}
      >
        {/* Surface: deep gradient + grain, clipped to the card */}
        <div aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-[22px]">
          <div className="absolute inset-0 bg-[radial-gradient(120%_80%_at_0%_0%,#27272a_0%,#0b0b0d_55%,#050506_100%)]" />
          <div
            className="absolute inset-0 opacity-[0.18] mix-blend-overlay"
            style={{ backgroundImage: GRAIN }}
          />

          {/* Iridescent foil, masked through a fine engraved pattern */}
          {!reduce && (
            <motion.div
              className="absolute inset-0 mix-blend-color-dodge transition-opacity duration-500"
              style={{
                background: foil,
                opacity: hovered ? foilOpacity : 0.12,
                WebkitMaskImage: FOIL_MASK,
                maskImage: FOIL_MASK,
              }}
            />
          )}

          {/* Idle sheen sweep */}
          {idleSheen && !reduce && (
            <motion.div
              className="absolute inset-y-0 -left-1/2 w-1/2 bg-[linear-gradient(100deg,transparent,rgba(255,255,255,0.09),transparent)]"
              animate={{ x: hovered ? "0%" : ["0%", "400%"] }}
              transition={
                hovered
                  ? { duration: 0.3 }
                  : { duration: 2.4, ease: [0.45, 0, 0.2, 1], repeat: Infinity, repeatDelay: 3.2 }
              }
              style={{ opacity: hovered ? 0 : 1 }}
            />
          )}

          {/* Specular glare */}
          {!reduce && (
            <motion.div
              className="absolute inset-0 mix-blend-soft-light transition-opacity duration-300"
              style={{ background: glare, opacity: hovered ? 1 : 0 }}
            />
          )}
        </div>

        {/* Edge light: a hairline rim that brightens nearest the pointer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[22px] ring-1 ring-inset ring-white/[0.09]"
        />
        {!reduce && (
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-[22px] p-px transition-opacity duration-300"
            style={{
              background: edge,
              opacity: hovered ? 1 : 0,
              WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)",
              WebkitMaskComposite: "xor",
              maskComposite: "exclude",
            }}
          />
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
        />

        {/* Content floats above the surface */}
        <motion.div
          className="relative z-10"
          style={{ z: reduce ? 0 : contentZ, transformStyle: "preserve-3d" }}
        >
          {children}
        </motion.div>
      </motion.div>
    </div>
  );
}
