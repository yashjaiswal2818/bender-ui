"use client";

import React, { useEffect, useRef, type ReactNode } from "react";
import { motion, useAnimationFrame, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";

export const MESH_PALETTES = {
  citrus: { base: "#2b0f06", colors: ["#ff6b2c", "#ffc93c", "#ff3d6e", "#2ec4b6"] },
  lagoon: { base: "#03222b", colors: ["#00a6a6", "#f6c90e", "#f4845f", "#0b6e99"] },
  orchard: { base: "#1a2410", colors: ["#7fb03f", "#f2d06b", "#e4572e", "#2f6f4f"] },
  dusk: { base: "#1f0d1a", colors: ["#ff7b54", "#ffd56b", "#c84b7a", "#3d5a80"] },
  glacier: { base: "#0a1a2a", colors: ["#8ecae6", "#219ebc", "#ffb703", "#f1faee"] },
} as const;

export type MeshPalette = keyof typeof MESH_PALETTES;

export interface MeshGradientProps {
  /** Content drawn above the gradient */
  children?: ReactNode;
  /** A built-in palette */
  palette?: MeshPalette;
  /** Your own colours as 6-digit hex (3–5); overrides the palette */
  colors?: string[];
  /** Background colour behind the blobs */
  base?: string;
  /** Speed multiplier for the drift */
  speed?: number;
  /** Blur in px; lower is crisper and more graphic */
  blur?: number;
  /** Blobs lean toward the pointer */
  interactive?: boolean;
  /** Film grain over the colour */
  grain?: boolean;
  /** Additional classes for the container (give it a height) */
  className?: string;
}

// Each blob orbits its own anchor on a slow Lissajous path, so the field never visibly repeats.
const ORBITS = [
  { x: 22, y: 28, ax: 18, ay: 14, fx: 0.11, fy: 0.07, size: 70 },
  { x: 76, y: 24, ax: 14, ay: 18, fx: 0.08, fy: 0.12, size: 62 },
  { x: 68, y: 78, ax: 20, ay: 12, fx: 0.06, fy: 0.09, size: 74 },
  { x: 24, y: 76, ax: 12, ay: 20, fx: 0.1, fy: 0.05, size: 60 },
  { x: 50, y: 50, ax: 22, ay: 16, fx: 0.05, fy: 0.08, size: 52 },
];

function Blob({ color, x, y, size }: { color: string; x: MotionValue<number>; y: MotionValue<number>; size: number }) {
  const left = useSpring(x, { stiffness: 30, damping: 20 });
  const top = useSpring(y, { stiffness: 30, damping: 20 });
  return (
    <motion.div
      className="absolute rounded-full"
      style={{
        width: `${size}%`,
        aspectRatio: "1",
        left: useTransform(left, (n) => `${n}%`),
        top: useTransform(top, (n) => `${n}%`),
        x: "-50%",
        y: "-50%",
        background: `radial-gradient(circle at 50% 50%, ${color} 0%, ${color}cc 35%, transparent 70%)`,
      }}
    />
  );
}

export function MeshGradient({
  children,
  palette = "citrus",
  colors,
  base,
  speed = 1,
  blur = 64,
  interactive = true,
  grain = true,
  className,
}: MeshGradientProps) {
  const reduce = Boolean(useReducedMotion());
  const p = MESH_PALETTES[palette];
  const list = (colors?.length ? colors : p.colors).slice(0, 5);
  const bg = base ?? p.base;
  const rootRef = useRef<HTMLDivElement>(null);
  const visible = useRef(true);
  const pointer = useRef({ x: 50, y: 50, active: false });
  const t = useRef(Math.random() * 100);

  const xs = [useMotionValue(ORBITS[0].x), useMotionValue(ORBITS[1].x), useMotionValue(ORBITS[2].x), useMotionValue(ORBITS[3].x), useMotionValue(ORBITS[4].x)];
  const ys = [useMotionValue(ORBITS[0].y), useMotionValue(ORBITS[1].y), useMotionValue(ORBITS[2].y), useMotionValue(ORBITS[3].y), useMotionValue(ORBITS[4].y)];

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => (visible.current = e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useAnimationFrame((_, delta) => {
    if (reduce || !visible.current) return;
    t.current += (delta / 1000) * speed;
    const pt = pointer.current;
    ORBITS.forEach((o, i) => {
      // Alternate blobs lean toward or away from the pointer, which reads as depth.
      const lean = pt.active ? (i % 2 ? 0.22 : -0.12) : 0;
      xs[i].set(o.x + Math.sin(t.current * o.fx * 6.283 + i) * o.ax + (pt.x - 50) * lean);
      ys[i].set(o.y + Math.cos(t.current * o.fy * 6.283 + i * 1.7) * o.ay + (pt.y - 50) * lean);
    });
  });

  return (
    <div
      ref={rootRef}
      className={cn("relative isolate overflow-hidden", className)}
      style={{ background: bg }}
      onPointerMove={(e) => {
        if (!interactive) return;
        const r = e.currentTarget.getBoundingClientRect();
        pointer.current = { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100, active: true };
      }}
      onPointerLeave={() => (pointer.current.active = false)}
    >
      <div aria-hidden="true" className="absolute inset-[-10%] -z-10" style={{ filter: `blur(${blur}px) saturate(1.15)` }}>
        {list.map((c, i) => (
          <Blob key={i} color={c} x={xs[i]} y={ys[i]} size={ORBITS[i].size} />
        ))}
      </div>
      {grain && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 opacity-[0.22] mix-blend-overlay"
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
          }}
        />
      )}
      {children}
    </div>
  );
}
