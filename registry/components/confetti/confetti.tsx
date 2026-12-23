"use client";

import React, { useCallback, useEffect, useImperativeHandle, useRef } from "react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/*  The physics. Pure functions: no DOM, no React, no timers, so the   */
/*  same pattern can be rebuilt from a seed and tested on its own.     */
/* ------------------------------------------------------------------ */
// ---- confetti core start ----

export type ConfettiShape = "square" | "strip" | "circle" | "star";
export type ConfettiPreset = "burst" | "cannons" | "fireworks" | "rain";

export interface ConfettiOptions {
  /** A ready-made pattern. `burst` is one puff, `cannons` fires from both bottom corners in two waves, `fireworks` blooms in the upper half, `rain` falls from the top. The other options still apply. */
  preset?: ConfettiPreset;
  /** Pieces per burst. Capped so that a layer never holds more than 900 at once. */
  particleCount?: number;
  /** Direction of the burst in degrees: 90 is straight up, 0 is right, 180 is left. */
  angle?: number;
  /** Width of the fan in degrees. 360 sends pieces in every direction. */
  spread?: number;
  /** How hard the pieces leave, in pixels per second. */
  startVelocity?: number;
  /** How fast pieces fall, in pixels per second squared. */
  gravity?: number;
  /** Air resistance. Higher makes pieces slow down and drift sooner. */
  drag?: number;
  /** Scales the size of every piece. */
  scalar?: number;
  /** Seconds a piece lives before it has faded out. */
  lifetime?: number;
  /** Any CSS colours. Each piece takes one at random. */
  colors?: string[];
  /** The kinds of piece to mix. */
  shapes?: ConfettiShape[];
  /** Where the burst starts, as fractions of the layer: `{ x: 0.5, y: 0.5 }` is the middle. */
  origin?: { x: number; y: number };
  /** Start the burst from the centre of an element (or a rectangle) instead of `origin`. */
  from?: Element | { left: number; top: number; width: number; height: number } | null;
  /** Stops pieces from flipping and swaying as they fall. */
  flat?: boolean;
  /** The same seed always draws the same pattern. */
  seed?: number;
}

export interface Layer {
  w: number;
  h: number;
}

export interface Emitter {
  /** Left and right ends of where pieces start, in px. Equal for a point. */
  x0: number;
  x1: number;
  y: number;
  angle: number;
  spread: number;
  velocity: number;
  /** The slowest a piece leaves, as a share of `velocity`. Close to 1 makes a ring instead of a filled puff. */
  speedMin: number;
  count: number;
  /** Seconds before this emitter's pieces appear, plus up to `delaySpan` more at random. */
  delay: number;
  delaySpan: number;
  gravityScale: number;
  colors: string[];
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  shape: ConfettiShape;
  color: string;
  rot: number;
  rotV: number;
  tilt: number;
  tiltV: number;
  wobble: number;
  wobbleV: number;
  sway: number;
  g: number;
  k: number;
  /** Negative until the piece has started. */
  age: number;
  life: number;
  /** A piece that fades in and out where it stands instead of flying. */
  still: boolean;
}

export const PALETTE = ["#ff5d73", "#ffb454", "#7ee2a8", "#6aa5ff", "#b794ff", "#ffffff"];
export const MAX_PIECES = 900;
export const MAX_PER_BURST = 500;

const DEG = Math.PI / 180;

const D = {
  particleCount: 90,
  angle: 90,
  spread: 70,
  startVelocity: 1150,
  gravity: 900,
  drag: 3.2,
  scalar: 1,
  lifetime: 3.4,
  shapes: ["square", "strip", "circle"] as ConfettiShape[],
};

/** A small seeded random number generator (mulberry32). */
export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A finite number inside a range, or the fallback. */
export function num(v: unknown, fallback: number, lo: number, hi: number): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : fallback;
}

const between = (rng: () => number, a: number, b: number) => a + (b - a) * rng();

export interface Plan {
  emitters: Emitter[];
  gravity: number;
  drag: number;
  scalar: number;
  lifetime: number;
  shapes: ConfettiShape[];
  flat: boolean;
}

/**
 * Turns options into the emitters that will create the pieces. `point` is the burst's start in px when the
 * caller gave `origin` or `from`; otherwise the preset decides.
 */
export function planEmitters(options: ConfettiOptions, layer: Layer, point: { x: number; y: number } | undefined, rng: () => number): Plan {
  const count = Math.round(num(options.particleCount, D.particleCount, 0, MAX_PER_BURST));
  const spread = num(options.spread, D.spread, 0, 360);
  const angle = num(options.angle, D.angle, -720, 720);
  const velocity = num(options.startVelocity, D.startVelocity, 0, 6000);
  const colors = Array.isArray(options.colors) && options.colors.length ? options.colors.filter((c) => typeof c === "string" && c) : PALETTE;
  const palette = colors.length ? colors : PALETTE;
  const shapes = Array.isArray(options.shapes) && options.shapes.length ? options.shapes : D.shapes;
  const { w, h } = layer;
  const at = point ?? { x: w / 2, y: h / 2 };
  const emitters: Emitter[] = [];
  const base = { delay: 0, delaySpan: 0, gravityScale: 1, speedMin: 0.45, colors: palette };
  const preset = options.preset ?? "burst";

  if (preset === "cannons") {
    const side = Math.max(24, Math.min(w, h) * 0.04);
    for (const wave of [0, 0.2]) {
      emitters.push({ ...base, x0: side, x1: side, y: h - side, angle: angle === 90 ? 62 : angle, spread: Math.min(spread, 52), velocity: velocity * 1.55, count: Math.round(count * 0.75), delay: wave });
      emitters.push({ ...base, x0: w - side, x1: w - side, y: h - side, angle: angle === 90 ? 118 : 180 - angle, spread: Math.min(spread, 52), velocity: velocity * 1.55, count: Math.round(count * 0.75), delay: wave });
    }
  } else if (preset === "fireworks") {
    const bursts = 5;
    for (let i = 0; i < bursts; i++) {
      const x = between(rng, 0.2, 0.8) * w;
      const y = between(rng, 0.18, 0.5) * h;
      const hue = [palette[Math.floor(rng() * palette.length)], palette[Math.floor(rng() * palette.length)], "#ffffff"];
      emitters.push({ x0: x, x1: x, y, angle: 90, spread: 360, velocity: velocity * 0.55, speedMin: 0.82, count: Math.round(count * 0.7), delay: i * 0.38 + rng() * 0.12, delaySpan: 0, gravityScale: 0.45, colors: hue });
    }
  } else if (preset === "rain") {
    emitters.push({ x0: -20, x1: w + 20, y: -30, angle: 270, spread: 16, velocity: 140, speedMin: 0.45, count: Math.round(count * 2), delay: 0, delaySpan: 2.4, gravityScale: 0.9, colors: palette });
  } else {
    emitters.push({ ...base, x0: at.x, x1: at.x, y: at.y, angle, spread, velocity, count });
  }

  return {
    emitters,
    gravity: num(options.gravity, D.gravity, 0, 8000),
    drag: num(options.drag, D.drag, 0.05, 40),
    scalar: num(options.scalar, D.scalar, 0.2, 6),
    lifetime: num(options.lifetime, D.lifetime, 0.4, 20),
    shapes,
    flat: Boolean(options.flat),
  };
}

/** The pieces one emitter makes. */
export function spawn(e: Emitter, plan: Plan, rng: () => number): Particle[] {
  const out: Particle[] = [];
  for (let i = 0; i < e.count; i++) {
    const shape = plan.shapes[Math.floor(rng() * plan.shapes.length)];
    const size = 9 * plan.scalar * between(rng, 0.72, 1.25);
    const dir = (e.angle + between(rng, -e.spread / 2, e.spread / 2)) * DEG;
    const speed = e.velocity * between(rng, e.speedMin, 1);
    const w = shape === "strip" ? size * 0.42 : shape === "circle" ? size * 0.8 : shape === "star" ? size * 1.15 : size;
    const h = shape === "strip" ? size * 1.7 : shape === "circle" ? size * 0.8 : shape === "star" ? size * 1.15 : size * 0.62;
    out.push({
      x: e.x0 + (e.x1 - e.x0) * rng(),
      y: e.y,
      vx: Math.cos(dir) * speed,
      vy: -Math.sin(dir) * speed,
      w,
      h,
      shape,
      color: e.colors[Math.floor(rng() * e.colors.length)],
      rot: rng() * Math.PI * 2,
      rotV: plan.flat ? 0 : between(rng, -5, 5),
      tilt: rng() * Math.PI * 2,
      tiltV: plan.flat ? 0 : between(rng, 5, 11),
      wobble: rng() * Math.PI * 2,
      wobbleV: plan.flat ? 0 : between(rng, 4, 9),
      sway: plan.flat ? 0 : between(rng, 18, 46),
      g: plan.gravity * e.gravityScale,
      k: plan.drag,
      age: -(e.delay + rng() * e.delaySpan),
      life: plan.lifetime * between(rng, 0.8, 1.15),
      still: false,
    });
  }
  return out;
}

/**
 * What a person who asked the system for less motion gets: pieces that appear around the origin, hold still and
 * fade away. No flying, no falling, no flipping.
 */
export function stillPieces(plan: Plan, rng: () => number): Particle[] {
  const out: Particle[] = [];
  for (const e of plan.emitters) {
    const n = Math.min(36, Math.round(e.count * 0.4));
    const cx = (e.x0 + e.x1) / 2;
    const reach = e.spread >= 180 ? 90 : 70;
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const r = Math.sqrt(rng()) * reach;
      const size = 9 * plan.scalar * between(rng, 0.8, 1.2);
      const shape = plan.shapes[Math.floor(rng() * plan.shapes.length)];
      out.push({
        x: cx + Math.cos(a) * r,
        y: e.y + Math.sin(a) * r * 0.7,
        vx: 0,
        vy: 0,
        w: shape === "strip" ? size * 0.42 : size,
        h: shape === "strip" ? size * 1.7 : shape === "square" ? size * 0.62 : size,
        shape,
        color: e.colors[Math.floor(rng() * e.colors.length)],
        rot: rng() * Math.PI,
        rotV: 0,
        tilt: 0,
        tiltV: 0,
        wobble: 0,
        wobbleV: 0,
        sway: 0,
        g: 0,
        k: 1,
        age: 0,
        life: 1.3,
        still: true,
      });
    }
  }
  return out;
}

/**
 * Moves a piece forward by `dt` seconds. The motion is integrated exactly (linear drag plus gravity), so a piece
 * ends up in the same place whether the screen runs at 30 or 144 frames a second.
 * Returns false once the piece is finished.
 */
export function step(p: Particle, dt: number, layer: Layer): boolean {
  if (p.age < 0) {
    p.age += dt;
    if (p.age < 0) return true;
    dt = p.age; // the part of this frame after the piece started
  } else {
    p.age += dt;
  }
  if (p.age >= p.life) return false;
  if (p.still) return true;
  const e = Math.exp(-p.k * dt);
  const reach = (1 - e) / p.k;
  const terminal = p.g / p.k;
  p.x += p.vx * reach + Math.sin(p.wobble) * p.sway * dt;
  p.y += terminal * dt + (p.vy - terminal) * reach;
  p.vx *= e;
  p.vy = terminal + (p.vy - terminal) * e;
  p.rot += p.rotV * dt;
  p.tilt += p.tiltV * dt;
  p.wobble += p.wobbleV * dt;
  return p.y < layer.h + 60;
}

/** How visible a piece is: it ramps in briefly, then fades over the last part of its life. */
export function alphaOf(p: Particle): number {
  if (p.age < 0) return 0;
  const inn = p.still ? Math.min(1, p.age / 0.14) : 1;
  const fadeFrom = p.life * (p.still ? 0.45 : 0.7);
  const out = p.age < fadeFrom ? 1 : Math.max(0, 1 - (p.age - fadeFrom) / (p.life - fadeFrom));
  return inn * out;
}

// ---- confetti core end ----

/* ------------------------------------------------------------------ */
/*  The canvas layer                                                   */
/* ------------------------------------------------------------------ */

export interface ConfettiHandle {
  /** Launch a burst. Options override the layer's `defaults`. */
  fire: (options?: ConfettiOptions) => void;
  /** Remove every piece at once. */
  clear: () => void;
  /** How many pieces are on the layer right now, including ones still waiting to start. */
  readonly count: number;
}

export interface ConfettiProps {
  /** `viewport` lays the canvas over the whole window, `parent` over the nearest positioned ancestor. */
  fill?: "viewport" | "parent";
  /** Options every `fire()` starts from. */
  defaults?: ConfettiOptions;
  /** Fire one burst when the layer first appears. */
  autoFire?: boolean;
  /** When the system asks for reduced motion, show pieces that fade in place instead of flying. Turn off to always fly. */
  respectReducedMotion?: boolean;
  /** Stacking order of the canvas when it fills the viewport. */
  zIndex?: number;
  /** Called when the last piece has gone. */
  onDone?: () => void;
  className?: string;
  /** Gives you `fire`, `clear` and `count`. */
  ref?: React.Ref<ConfettiHandle>;
}

const STAR = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 === 0 ? 0.5 : 0.21;
  const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
  return [Math.cos(a) * r, Math.sin(a) * r] as const;
});

export function Confetti({ ref, fill = "viewport", defaults, autoFire = false, respectReducedMotion = true, zIndex = 60, onDone, className }: ConfettiProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engine = useRef({ pieces: [] as Particle[], raf: 0, last: -1, dpr: 1 });
  const latest = useRef({ defaults, respectReducedMotion, onDone });
  latest.current = { defaults, respectReducedMotion, onDone };

  const draw = useCallback((now: number) => {
    const canvas = canvasRef.current;
    const en = engine.current;
    en.raf = 0;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const layer = { w: canvas.clientWidth, h: canvas.clientHeight };
    const dt = en.last < 0 ? 0 : Math.min(0.05, Math.max(0, (now - en.last) / 1000));
    en.last = now;
    ctx.setTransform(en.dpr, 0, 0, en.dpr, 0, 0);
    ctx.clearRect(0, 0, layer.w, layer.h);
    const alive: Particle[] = [];
    for (const p of en.pieces) {
      if (!step(p, dt, layer)) continue;
      alive.push(p);
      const a = alphaOf(p);
      if (a <= 0) continue;
      const flip = p.still ? 1 : Math.max(0.14, Math.abs(Math.cos(p.tilt)));
      ctx.globalAlpha = a * (0.72 + 0.28 * flip);
      ctx.fillStyle = p.color;
      ctx.setTransform(en.dpr, 0, 0, en.dpr, 0, 0);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.scale(1, flip);
      if (p.shape === "circle") {
        ctx.beginPath();
        ctx.arc(0, 0, p.w / 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.shape === "star") {
        ctx.beginPath();
        STAR.forEach(([sx, sy], i) => (i === 0 ? ctx.moveTo(sx * p.w * 1.1, sy * p.w * 1.1) : ctx.lineTo(sx * p.w * 1.1, sy * p.w * 1.1)));
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
    }
    ctx.globalAlpha = 1;
    en.pieces = alive;
    if (alive.length) {
      en.raf = requestAnimationFrame(draw);
    } else {
      en.last = -1;
      ctx.setTransform(en.dpr, 0, 0, en.dpr, 0, 0);
      ctx.clearRect(0, 0, layer.w, layer.h);
      latest.current.onDone?.();
    }
  }, []);

  const fire = useCallback(
    (options?: ConfettiOptions) => {
      const canvas = canvasRef.current;
      if (!canvas || typeof window === "undefined") return;
      const en = engine.current;
      const o: ConfettiOptions = { ...latest.current.defaults, ...options };
      const box = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const wantW = Math.max(1, Math.round(box.width * dpr));
      const wantH = Math.max(1, Math.round(box.height * dpr));
      if (canvas.width !== wantW || canvas.height !== wantH) {
        canvas.width = wantW;
        canvas.height = wantH;
      }
      en.dpr = dpr;
      let point: { x: number; y: number } | undefined;
      if (o.from) {
        const b = o.from instanceof Element ? o.from.getBoundingClientRect() : o.from;
        point = { x: b.left + b.width / 2 - box.left, y: b.top + b.height / 2 - box.top };
      } else if (o.origin) {
        point = { x: num(o.origin.x, 0.5, -1, 2) * box.width, y: num(o.origin.y, 0.5, -1, 2) * box.height };
      }
      const rng = createRng(typeof o.seed === "number" ? o.seed : Math.floor(Math.random() * 4294967296));
      const plan = planEmitters(o, { w: box.width, h: box.height }, point, rng);
      const reduce = latest.current.respectReducedMotion && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      const made = reduce ? stillPieces(plan, rng) : plan.emitters.flatMap((e) => spawn(e, plan, rng));
      const room = MAX_PIECES - en.pieces.length;
      if (room <= 0 || !made.length) return;
      en.pieces.push(...made.slice(0, room));
      if (!en.raf) {
        en.last = -1;
        en.raf = requestAnimationFrame(draw);
      }
    },
    [draw],
  );

  const clear = useCallback(() => {
    const en = engine.current;
    en.pieces = [];
    if (en.raf) cancelAnimationFrame(en.raf);
    en.raf = 0;
    en.last = -1;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      fire,
      clear,
      get count() {
        return engine.current.pieces.length;
      },
    }),
    [fire, clear],
  );

  useEffect(() => {
    if (autoFire) fire();
    return clear;
  }, [autoFire, fire, clear]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      data-confetti=""
      className={cn("pointer-events-none h-full w-full", fill === "viewport" ? "fixed inset-0" : "absolute inset-0", className)}
      style={fill === "viewport" ? { zIndex } : undefined}
    />
  );
}
