"use client";

import React, { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export const AMBIENT_PRESETS = {
  paper: { tone: "light", base: "#ece6dc", light: "#fffaf1", shade: "#cbbfae" },
  sage: { tone: "light", base: "#dde1d4", light: "#f7f8f0", shade: "#aab49a" },
  clay: { tone: "light", base: "#e3cdbd", light: "#fff3e8", shade: "#bd9479" },
  harbor: { tone: "dark", base: "#122028", light: "#3d5c68", shade: "#060c10" },
  lamp: { tone: "dark", base: "#191714", light: "#5a4630", shade: "#080706" },
} as const;

export type AmbientPreset = keyof typeof AMBIENT_PRESETS;

export interface AmbientLightProps {
  /** Content drawn in the light. */
  children?: ReactNode;
  /** A built-in lighting preset. */
  preset?: AmbientPreset;
  /** Surface colour; overrides the preset. */
  base?: string;
  /** Colour of the light falling on the surface; overrides the preset. */
  light?: string;
  /** Colour of the shadowed corner and the blind slats; overrides the preset. */
  shade?: string;
  /** Where the light lands, in % of the box. Default { x: 72, y: 18 }. */
  origin?: { x: number; y: number };
  /** Cast soft slatted shadows, as if the light comes through window blinds. Default true. */
  blinds?: boolean;
  /** How slowly the light breathes and the slats drift. 0 holds it still. Default 1. */
  speed?: number;
  /** Fine film grain over the surface. Default true. */
  grain?: boolean;
  /** Additional classes for the container (give it a height). */
  className?: string;
}

const noise = (rgb: string) =>
  `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 ${rgb}  0 0 0 0 ${rgb}  0 0 0 0 ${rgb}  0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;

/**
 * A backdrop lit by one soft light source instead of a field of coloured blobs. Light
 * falls from one corner onto a tonal surface, the far corner sinks into shade, optional
 * blind slats cut across the light, and fine grain makes it read as a photographed
 * surface. The light breathes and the slats drift very slowly; both hold still for
 * reduced motion and while the backdrop is off screen.
 */
export function AmbientLight({
  children,
  preset = "paper",
  base,
  light,
  shade,
  origin = { x: 72, y: 18 },
  blinds = true,
  speed = 1,
  grain = true,
  className,
}: AmbientLightProps) {
  const p = AMBIENT_PRESETS[preset];
  const root = useRef<HTMLDivElement>(null);
  const dark = p.tone === "dark";

  useEffect(() => {
    const el = root.current;
    if (!el || speed <= 0) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let visible = true;
    let raf = 0;
    let t = Math.random() * 40;
    let last = performance.now();
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(el);
    const frame = (now: number) => {
      const dt = Math.min(now - last, 64) / 1000;
      last = now;
      if (visible) {
        t += dt * speed;
        el.style.setProperty("--al-dx", `${(Math.sin(t * 0.21) * 2.4).toFixed(2)}%`);
        el.style.setProperty("--al-dy", `${(Math.cos(t * 0.17) * 1.8).toFixed(2)}%`);
        el.style.setProperty("--al-k", (0.9 + Math.sin(t * 0.33) * 0.1).toFixed(3));
        el.style.setProperty("--al-slat", `${((t * 6) % 200).toFixed(1)}px`);
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [speed]);

  const vars = {
    "--al-base": base ?? p.base,
    "--al-light": light ?? p.light,
    "--al-shade": shade ?? p.shade,
    "--al-x": `${origin.x}%`,
    "--al-y": `${origin.y}%`,
  } as React.CSSProperties;

  return (
    <div ref={root} style={vars} className={cn("relative isolate overflow-hidden bg-[var(--al-base)]", className)}>
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        {/* Shade pooling in the corner opposite the light. */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(120% 110% at calc(100% - var(--al-x)) calc(100% - var(--al-y) + 40%), color-mix(in oklab, var(--al-shade) 70%, transparent), transparent 62%)",
          }}
        />
        {/* The key light, breathing gently. */}
        <div
          className="absolute inset-[-10%]"
          style={{
            opacity: "var(--al-k, 0.95)",
            transform: "translate(var(--al-dx, 0%), var(--al-dy, 0%))",
            background:
              "radial-gradient(55% 60% at var(--al-x) var(--al-y), var(--al-light), color-mix(in oklab, var(--al-light) 45%, transparent) 38%, transparent 72%)",
          }}
        />
        {/* Blind slats cut across the light and fade outside it. */}
        {blinds && (
          <div
            className="absolute inset-[-20%]"
            style={{
              opacity: dark ? 0.6 : 0.55,
              filter: "blur(10px)",
              backgroundImage:
                "repeating-linear-gradient(112deg, transparent 0 44px, color-mix(in oklab, var(--al-shade) 90%, transparent) 44px 70px)",
              backgroundPosition: "var(--al-slat, 0px) 0",
              maskImage: "radial-gradient(55% 62% at calc(var(--al-x) + 4%) calc(var(--al-y) + 18%), #000, transparent 80%)",
              WebkitMaskImage: "radial-gradient(55% 62% at calc(var(--al-x) + 4%) calc(var(--al-y) + 18%), #000, transparent 80%)",
            }}
          />
        )}
        {grain && (
          <div
            className="absolute inset-0"
            style={{ backgroundImage: noise(dark ? "1" : "0"), opacity: dark ? 0.12 : 0.2 }}
          />
        )}
      </div>
      {children}
    </div>
  );
}
