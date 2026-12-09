"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { cn } from "@/lib/utils";

export interface RotaryDialProps {
  /** Controlled value */
  value?: number;
  /** Initial value when uncontrolled */
  defaultValue?: number;
  /** Called on every detent the dial passes */
  onChange?: (value: number) => void;
  /** Minimum value */
  min?: number;
  /** Maximum value */
  max?: number;
  /** Detent spacing */
  step?: number;
  /** Diameter of the whole dial in px (LED ring included) */
  size?: number;
  /** Accessible name and small caption under the dial */
  label?: string;
  /** Formats the value for screen readers and the readout */
  format?: (value: number) => string;
  /** LED colour (any CSS colour) */
  accent?: string;
  /** Synthesised detent clicks */
  sound?: boolean;
  /** Show the value readout under the dial */
  showValue?: boolean;
  /** Additional CSS classes */
  className?: string;
}

const SWEEP = 270;
const START = -135;
const LEDS = 31;

function useTick(enabled: boolean) {
  const ctxRef = useRef<AudioContext | null>(null);
  const last = useRef(0);
  return useCallback(
    (edge = false) => {
      if (!enabled || typeof window === "undefined") return;
      const now = performance.now();
      if (now - last.current < 22) return; // fast spins: no machine-gun buzz
      last.current = now;
      try {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AC) return;
        if (!ctxRef.current) ctxRef.current = new AC();
        const ctx = ctxRef.current;
        if (ctx.state === "suspended") void ctx.resume();
        const t = ctx.currentTime;
        // A short filtered noise burst reads as a mechanical click, not a beep.
        const len = Math.floor(ctx.sampleRate * 0.012);
        const buf = ctx.createBuffer(1, len, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.frequency.value = edge ? 900 : 2600;
        bp.Q.value = 1.4;
        const g = ctx.createGain();
        g.gain.value = edge ? 0.5 : 0.28;
        src.connect(bp).connect(g).connect(ctx.destination);
        src.start(t);
      } catch {
        // audio unavailable
      }
    },
    [enabled]
  );
}

export function RotaryDial({
  value: controlled,
  defaultValue,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  size = 220,
  label = "Level",
  format = (v) => String(v),
  accent = "#fb923c",
  sound = true,
  showValue = true,
  className,
}: RotaryDialProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const tick = useTick(sound);

  const clampV = useCallback((v: number) => Math.min(max, Math.max(min, v)), [min, max]);
  const snap = useCallback((v: number) => clampV(Math.round((v - min) / step) * step + min), [clampV, min, step]);
  const toAngle = useCallback((v: number) => START + ((v - min) / (max - min)) * SWEEP, [min, max]);
  const toValue = useCallback((a: number) => min + ((a - START) / SWEEP) * (max - min), [min, max]);

  const initial = snap(controlled ?? defaultValue ?? min);
  const [val, setVal] = useState(initial);
  const angle = useMotionValue(toAngle(initial));
  const lastStep = useRef(initial);
  const knobRef = useRef<HTMLDivElement>(null);
  // True while the dial itself is moving (drag, spin, settle). Echoed `value` props are ignored then,
  // otherwise a parent re-render one detent behind would yank the spring backwards.
  const busy = useRef(false);
  const run = useCallback((p: { then: (done: () => void) => unknown }) => {
    busy.current = true;
    p.then(() => {
      if (!drag.current) busy.current = false;
    });
  }, []);
  const drag = useRef<{ prev: number; raw: number; samples: { a: number; t: number }[] } | null>(null);
  const [pressed, setPressed] = useState(false);

  // Controlled updates from outside.
  useEffect(() => {
    if (controlled === undefined || busy.current) return;
    const v = snap(controlled);
    if (v === lastStep.current) return;
    lastStep.current = v;
    setVal(v);
    void animate(angle, toAngle(v), reduce ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 26 });
  }, [controlled, snap, toAngle, angle, reduce]);

  // Every detent crossed: click + notify.
  useMotionValueEvent(angle, "change", (a) => {
    const v = snap(toValue(a));
    if (v !== lastStep.current) {
      lastStep.current = v;
      setVal(v);
      tick(v === min || v === max);
      onChange?.(v);
    }
  });

  const settleTo = (v: number, velocity = 0) => {
    run(animate(angle, toAngle(snap(v)), reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 30, velocity }));
  };

  const pointerAngle = (e: React.PointerEvent) => {
    const r = knobRef.current!.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    (e.currentTarget as HTMLElement).focus({ preventScroll: true });
    angle.stop();
    busy.current = true;
    setPressed(true);
    const a = pointerAngle(e);
    drag.current = { prev: a, raw: angle.get(), samples: [{ a: angle.get(), t: performance.now() }] };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const a = pointerAngle(e);
    let delta = a - d.prev;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;
    d.prev = a;
    d.raw += delta;
    // Rubber-band past the end stops.
    const lo = START;
    const hi = START + SWEEP;
    let shown = d.raw;
    if (d.raw < lo) shown = lo - Math.min(14, (lo - d.raw) * 0.18);
    if (d.raw > hi) shown = hi + Math.min(14, (d.raw - hi) * 0.18);
    angle.set(shown);
    const now = performance.now();
    d.samples.push({ a: d.raw, t: now });
    // Keep ~100ms of history, but never fewer than two samples (fast flicks arrive coalesced).
    while (d.samples.length > 2 && now - d.samples[0].t > 100) d.samples.shift();
  };

  const onPointerUp = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setPressed(false);
    const s = d.samples;
    // Held still before letting go: no throw.
    if (performance.now() - s[s.length - 1].t > 80) s.splice(0, s.length - 1);
    const first = s[0];
    const last = s[s.length - 1];
    const dt = Math.max(1, last.t - first.t);
    const velocity = ((last.a - first.a) / dt) * 1000; // deg/s
    const lo = START;
    const hi = START + SWEEP;
    const cur = Math.min(hi, Math.max(lo, angle.get()));

    if (!reduce && Math.abs(velocity) > 220) {
      // Momentum: project where the spin would coast to, land on that detent,
      // and let the spring carry the release velocity (it overshoots a touch at the end stops).
      const projected = Math.min(hi, Math.max(lo, cur + velocity * 0.2));
      run(
        animate(angle, toAngle(snap(toValue(projected))), {
          type: "spring",
          stiffness: 120,
          damping: 18,
          velocity,
        })
      );
    } else {
      settleTo(toValue(angle.get()));
    }
  };

  const nudge = (delta: number) => {
    const next = clampV(lastStep.current + delta);
    if (next === lastStep.current) {
      // Already at the stop: a small knock against it.
      if (!reduce) {
        const a = toAngle(next);
        run(animate(angle, [a, a + Math.sign(delta) * 5, a], { duration: 0.28, ease: "easeOut" }));
      }
      return;
    }
    settleTo(next);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const big = Math.max(step, (max - min) / 10);
    const map: Record<string, number> = {
      ArrowRight: step,
      ArrowUp: step,
      ArrowLeft: -step,
      ArrowDown: -step,
      PageUp: big,
      PageDown: -big,
    };
    if (e.key in map) {
      e.preventDefault();
      nudge(map[e.key]);
    } else if (e.key === "Home") {
      e.preventDefault();
      settleTo(min);
    } else if (e.key === "End") {
      e.preventDefault();
      settleTo(max);
    }
  };

  const wheelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wheelRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      nudge(e.deltaY < 0 || e.deltaX > 0 ? step : -step);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  });

  const knob = size * 0.62;
  const ledR = size / 2 - 8;
  const lit = Math.round(((val - min) / (max - min)) * (LEDS - 1));
  const shadow = useTransform(
    angle,
    (a) => `${(-Math.cos(((a - 90) * Math.PI) / 180) * 2).toFixed(2)}px 10px 18px -4px rgba(0,0,0,0.9), 0 2px 3px rgba(0,0,0,0.6)`
  );

  return (
    <div className={cn("inline-flex flex-col items-center select-none", className)}>
      <div ref={wheelRef} className="relative" style={{ width: size, height: size }}>
        {/* LED ring */}
        <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0" aria-hidden="true">
          {Array.from({ length: LEDS }).map((_, i) => {
            const a = ((START + (i / (LEDS - 1)) * SWEEP - 90) * Math.PI) / 180;
            // Rounded so server and browser trig agree to the digit (avoids hydration mismatches).
            const cx = Math.round((size / 2 + Math.cos(a) * ledR) * 100) / 100;
            const cy = Math.round((size / 2 + Math.sin(a) * ledR) * 100) / 100;
            const on = i <= lit;
            const head = i === lit;
            return (
              <circle
                key={i}
                cx={cx}
                cy={cy}
                r={head ? 2.6 : 2.1}
                fill={on ? accent : "#27272a"}
                style={{
                  filter: on ? `drop-shadow(0 0 ${head ? 6 : 3}px ${accent})` : undefined,
                  opacity: on ? (head ? 1 : 0.55 + (i / Math.max(lit, 1)) * 0.45) : 1,
                  transition: "fill 120ms, opacity 120ms",
                }}
              />
            );
          })}
        </svg>

        {/* Recessed well */}
        <div
          className="absolute rounded-full bg-[#060607] shadow-[inset_0_3px_8px_rgba(0,0,0,0.95),inset_0_-1px_0_rgba(255,255,255,0.06),0_1px_0_rgba(255,255,255,0.05)]"
          style={{ inset: (size - knob) / 2 - 9 }}
        />

        {/* Knob */}
        <div
          ref={knobRef}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={val}
          aria-valuetext={format(val)}
          aria-describedby={showValue ? `${uid}-readout` : undefined}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
          className="group absolute cursor-grab touch-none rounded-full outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-offset-4 focus-visible:ring-offset-[#0b0b0c]"
          style={{ width: knob, height: knob, left: (size - knob) / 2, top: (size - knob) / 2, ["--tw-ring-color" as string]: accent }}
        >
          {/* Drop shadow that leans with rotation, as if lit from above-left */}
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 rounded-full"
            style={{ boxShadow: shadow }}
          />
          {/* Rotating body: knurled skirt + indicator */}
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 rounded-full"
            style={{ rotate: angle }}
            animate={{ scale: pressed && !reduce ? 0.975 : 1 }}
            transition={{ type: "spring", stiffness: 600, damping: 30 }}
          >
            <div
              className="absolute inset-0 rounded-full"
              style={{
                background:
                  "repeating-conic-gradient(from 0deg, #3f3f46 0deg 2.2deg, #18181b 2.2deg 4.5deg)",
              }}
            />
            <div className="absolute inset-[7%] rounded-full bg-[#1c1c1f] shadow-[0_0_0_1px_rgba(0,0,0,0.7)]" />
          </motion.div>
          {/* Static brushed-metal cap: highlights stay put while the knob turns, like real light */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[16%] rounded-full"
            animate={{ scale: pressed && !reduce ? 0.97 : 1 }}
            transition={{ type: "spring", stiffness: 600, damping: 30 }}
            style={{
              background:
                "conic-gradient(from 210deg, #52525b, #a1a1aa 12%, #3f3f46 25%, #71717a 38%, #27272a 50%, #a1a1aa 62%, #3f3f46 75%, #d4d4d8 88%, #52525b)",
              boxShadow:
                "inset 0 1px 1px rgba(255,255,255,0.35), inset 0 -2px 4px rgba(0,0,0,0.5), 0 0 0 1px rgba(0,0,0,0.6)",
            }}
          >
            <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_35%_30%,rgba(255,255,255,0.35),transparent_55%)] opacity-70" />
            <div className="absolute inset-0 rounded-full bg-[repeating-radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.04)_0_1px,transparent_1px_3px)]" />
          </motion.div>
          {/* Indicator: a recessed LED pip riding on the cap */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[16%] rounded-full"
            style={{ rotate: angle }}
            animate={{ scale: pressed && !reduce ? 0.97 : 1 }}
            transition={{ type: "spring", stiffness: 600, damping: 30 }}
          >
            <span
              className="absolute left-1/2 top-[9%] h-[11%] w-[11%] min-h-[6px] min-w-[6px] -translate-x-1/2 rounded-full shadow-[inset_0_1px_2px_rgba(0,0,0,0.9)] bg-[#0a0a0b]"
            >
              <span
                className="absolute inset-[22%] rounded-full"
                style={{ background: accent, boxShadow: `0 0 6px 1px ${accent}` }}
              />
            </span>
          </motion.div>
        </div>
      </div>

      {showValue && (
        <div id={`${uid}-readout`} className="mt-1 flex flex-col items-center">
          <span className="font-mono text-[22px] font-semibold tabular-nums tracking-tight text-zinc-50" aria-hidden="true">
            {format(val)}
          </span>
          <span className="mt-0.5 font-mono text-[9.5px] uppercase tracking-[0.22em] text-zinc-500">{label}</span>
        </div>
      )}
    </div>
  );
}
