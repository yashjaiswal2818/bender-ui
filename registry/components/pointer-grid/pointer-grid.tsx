"use client";

import React, { useEffect, useRef, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface PointerGridProps {
  /** Content drawn above the grid */
  children?: ReactNode;
  /** Distance between dots in px */
  gap?: number;
  /** Dot diameter in px */
  dotSize?: number;
  /** How far the pointer reaches, in px */
  radius?: number;
  /** How far dots are pushed at the centre, in px */
  strength?: number;
  /** Glow colour near the pointer, as a 6-digit hex. Resting dots use the CSS text colour. */
  accent?: string;
  /** Send a ripple through the grid on click */
  ripple?: boolean;
  /** Fade the grid out toward the edges */
  fade?: boolean;
  /** Additional classes for the container (give it a height) */
  className?: string;
}

function hexToRgb(hex: string) {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function PointerGrid({
  children,
  gap = 22,
  dotSize = 1.8,
  radius = 150,
  strength = 18,
  accent = "#a78bfa",
  ripple = true,
  fade = true,
  className,
}: PointerGridProps) {
  const reduce = Boolean(useReducedMotion());
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const api = useRef<{ wake: () => void; pointer: { x: number; y: number; in: boolean }; ripples: { x: number; y: number; t: number }[] }>({
    wake: () => {},
    pointer: { x: -9999, y: -9999, in: false },
    ripples: [],
  });

  useEffect(() => {
    const wrap = wrapRef.current!;
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    const [ar, ag, ab] = hexToRgb(accent);
    let W = 0, H = 0, dpr = 1, cols = 0, rows = 0, ox = 0, oy = 0;
    let off = new Float32Array(0), vel = new Float32Array(0), heat = new Float32Array(0);
    let raf = 0, running = false, visible = true, last = 0;
    let ink = [161, 161, 170];

    // Resolve the CSS text colour (oklch, hsl, anything) to RGB by painting one pixel.
    const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const readInk = () => {
      if (!probe) return;
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = getComputedStyle(wrap).color;
      probe.fillRect(0, 0, 1, 1);
      const d = probe.getImageData(0, 0, 1, 1).data;
      ink = [d[0], d[1], d[2]];
    };

    const layout = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = wrap.clientWidth;
      H = wrap.clientHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      cols = Math.floor(W / gap) + 1;
      rows = Math.floor(H / gap) + 1;
      ox = (W - (cols - 1) * gap) / 2;
      oy = (H - (rows - 1) * gap) / 2;
      off = new Float32Array(cols * rows * 2);
      vel = new Float32Array(cols * rows * 2);
      heat = new Float32Array(cols * rows);
      readInk();
      draw(true);
    };

    function draw(still = false) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      const s = dotSize;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const bx = ox + c * gap, by = oy + r * gap;
          let a = 1;
          if (fade) {
            const dx = (bx / W) * 2 - 1, dy = (by / H) * 2 - 1;
            a = Math.max(0, 1 - Math.pow(Math.hypot(dx * 0.9, dy), 2.2));
            if (a <= 0.01) continue;
          }
          const h = still ? 0 : heat[i];
          const R = ink[0] + (ar - ink[0]) * h, G = ink[1] + (ag - ink[1]) * h, B = ink[2] + (ab - ink[2]) * h;
          ctx.fillStyle = `rgba(${R | 0},${G | 0},${B | 0},${(0.55 + h * 0.45) * a})`;
          const size = s * (1 + h * 0.9);
          ctx.fillRect(bx + off[i * 2] - size / 2, by + off[i * 2 + 1] - size / 2, size, size);
        }
      }
    }

    function step(now: number) {
      const dt = Math.min(0.033, (now - last) / 1000 || 0.016);
      last = now;
      const p = api.current.pointer;
      const rip = api.current.ripples;
      for (let k = rip.length - 1; k >= 0; k--) if (now - rip[k].t > 1400) rip.splice(k, 1);
      let energy = 0;
      const k = 170, damp = Math.exp(-dt * 14);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const i = r * cols + c;
          const bx = ox + c * gap, by = oy + r * gap;
          let tx = 0, ty = 0, h = 0;
          if (p.in) {
            const dx = bx - p.x, dy = by - p.y;
            const d = Math.hypot(dx, dy);
            if (d < radius && d > 0.01) {
              const f = Math.pow(1 - d / radius, 2);
              tx = (dx / d) * strength * f;
              ty = (dy / d) * strength * f;
              h = f;
            }
          }
          for (const rp of rip) {
            const dx = bx - rp.x, dy = by - rp.y;
            const d = Math.hypot(dx, dy) || 0.01;
            const front = ((now - rp.t) / 1000) * 520;
            const band = 1 - Math.abs(d - front) / 60;
            if (band > 0) {
              const life = 1 - (now - rp.t) / 1400;
              tx += (dx / d) * strength * 0.9 * band * life;
              ty += (dy / d) * strength * 0.9 * band * life;
              h = Math.max(h, band * life);
            }
          }
          const j = i * 2;
          vel[j] = (vel[j] + (tx - off[j]) * k * dt) * damp;
          vel[j + 1] = (vel[j + 1] + (ty - off[j + 1]) * k * dt) * damp;
          off[j] += vel[j] * dt;
          off[j + 1] += vel[j + 1] * dt;
          heat[i] += (h - heat[i]) * Math.min(1, dt * 10);
          energy += Math.abs(vel[j]) + Math.abs(vel[j + 1]) + heat[i];
        }
      }
      draw();
      // Sleep when everything has settled and nothing is driving it.
      if (!p.in && !rip.length && energy < 0.5) {
        running = false;
        return;
      }
      raf = requestAnimationFrame(step);
    }

    const wake = () => {
      if (running || !visible || reduce) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(step);
    };
    api.current.wake = wake;

    layout();
    const ro = new ResizeObserver(layout);
    ro.observe(wrap);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (!visible) {
        cancelAnimationFrame(raf);
        running = false;
      }
    });
    io.observe(wrap);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onScheme = () => {
      readInk();
      draw(true);
    };
    mq.addEventListener("change", onScheme);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      mq.removeEventListener("change", onScheme);
    };
  }, [gap, dotSize, radius, strength, accent, fade, reduce]);

  const local = (e: React.PointerEvent) => {
    const r = wrapRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  return (
    <div
      ref={wrapRef}
      className={cn("relative isolate overflow-hidden text-zinc-300 dark:text-zinc-500", className)}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
        Object.assign(api.current.pointer, local(e), { in: true });
        api.current.wake();
      }}
      onPointerLeave={() => {
        api.current.pointer.in = false;
      }}
      onPointerDown={(e) => {
        if (!ripple) return;
        api.current.ripples.push({ ...local(e), t: performance.now() });
        api.current.wake();
      }}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 h-full w-full" />
      {children}
    </div>
  );
}
