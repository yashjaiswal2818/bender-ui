"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface SplitFlapProps {
  /** Target string displayed on the board (automatically uppercased) */
  text: string;
  /** Fixed number of character cells (defaults to text length) */
  length?: number;
  /** Milliseconds between each mechanical flap step */
  stepMs?: number;
  /** Enable synthesized Web Audio mechanical flap clack */
  sound?: boolean;
  /** Cell size */
  size?: "sm" | "md" | "lg";
  /** Render cells only, without the housing frame */
  bare?: boolean;
  /** Extra classes for each glyph (e.g. a text colour) */
  glyphClassName?: string;
  /** Additional CSS classes */
  className?: string;
}

const ALPHABET = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:-.+/";
const MAX_STEPS = 9;

const SIZES = {
  sm: { cell: "h-[36px] w-[25px] rounded-[5px]", text: "text-[19px]", h: 36 },
  md: { cell: "h-[52px] w-[36px] rounded-[7px]", text: "text-[28px]", h: 52 },
  lg: { cell: "h-[68px] w-[48px] rounded-[9px]", text: "text-[38px]", h: 68 },
} as const;

function playFlapClick(ctxRef: React.MutableRefObject<AudioContext | null>) {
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
    osc.type = "square";
    osc.frequency.setValueAtTime(240 + Math.random() * 60, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.018);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.024);
  } catch {
    // AudioContext unavailable
  }
}

/** The characters a real drum passes through from `from` to `to`, capped. */
function sequence(from: string, to: string) {
  const a = Math.max(0, ALPHABET.indexOf(from));
  const b = Math.max(0, ALPHABET.indexOf(to));
  const out: string[] = [];
  let i = a;
  while (i !== b) {
    i = (i + 1) % ALPHABET.length;
    out.push(ALPHABET[i]);
  }
  return out.length > MAX_STEPS ? out.slice(-MAX_STEPS) : out;
}

const Glyph = ({ ch, half, h, className }: { ch: string; half: "top" | "bottom"; h: number; className: string }) => (
  <span
    className={cn(
      "absolute inset-x-0 flex items-center justify-center leading-none",
      half === "top" ? "top-0" : "bottom-0",
      className
    )}
    style={{ height: h }}
  >
    {ch === " " ? " " : ch}
  </span>
);

function FlapCell({
  targetChar,
  index,
  stepMs,
  sound,
  reduce,
  audioRef,
  size,
  glyphClassName,
}: {
  targetChar: string;
  index: number;
  stepMs: number;
  sound: boolean;
  reduce: boolean;
  audioRef: React.MutableRefObject<AudioContext | null>;
  size: keyof typeof SIZES;
  glyphClassName?: string;
}) {
  const [current, setCurrent] = useState(targetChar);
  const [prev, setPrev] = useState(targetChar);
  const [flip, setFlip] = useState(0);
  const currentRef = useRef(targetChar);

  useEffect(() => {
    if (reduce || targetChar === currentRef.current) {
      currentRef.current = targetChar;
      setPrev(targetChar);
      setCurrent(targetChar);
      return;
    }

    const steps = sequence(currentRef.current, targetChar);
    let i = 0;
    let timer: number | null = null;

    const tick = () => {
      const next = steps[i];
      setPrev(currentRef.current);
      currentRef.current = next;
      setCurrent(next);
      setFlip((f) => f + 1);
      if (sound && (i === steps.length - 1 ? index % 2 === 0 : index % 4 === 0)) playFlapClick(audioRef);
      i += 1;
      if (i < steps.length) timer = window.setTimeout(tick, stepMs);
    };

    timer = window.setTimeout(tick, index * 38);
    return () => {
      if (timer !== null) window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetChar, reduce]);

  const s = SIZES[size];
  const half = s.h / 2;
  const d = Math.max(stepMs * 0.9, 50) / 1000;
  const glyph = cn("font-mono font-semibold text-zinc-100", s.text, glyphClassName);
  const halfBox = "absolute inset-x-0 overflow-hidden";

  return (
    <span
      aria-hidden="true"
      style={{ perspective: s.h * 5 }}
      className={cn(
        "relative inline-block shrink-0 select-none bg-[#151517] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.05),0_1px_0_rgba(255,255,255,0.04),0_3px_6px_rgba(0,0,0,0.6)]",
        s.cell
      )}
    >
      {/* Static top: the new character, revealed as the old flap falls */}
      <span className={cn(halfBox, "top-0 rounded-t-[inherit] bg-[linear-gradient(180deg,#232326,#1a1a1d)]")} style={{ height: half }}>
        <Glyph ch={current} half="top" h={s.h} className={glyph} />
      </span>
      {/* Static bottom: the old character until the new flap lands on it */}
      <span className={cn(halfBox, "bottom-0 rounded-b-[inherit] bg-[linear-gradient(180deg,#18181b,#131315)]")} style={{ height: half }}>
        <Glyph ch={prev} half="bottom" h={s.h} className={glyph} />
      </span>

      {!reduce && flip > 0 && (
        <>
          {/* Falling top flap (old char) */}
          <motion.span
            key={`t${flip}`}
            className={cn(halfBox, "top-0 z-10 rounded-t-[inherit] bg-[linear-gradient(180deg,#232326,#1a1a1d)] [backface-visibility:hidden]")}
            style={{ height: half, transformOrigin: "50% 100%" }}
            initial={{ rotateX: 0 }}
            animate={{ rotateX: -90 }}
            transition={{ duration: d / 2, ease: "easeIn" }}
          >
            <Glyph ch={prev} half="top" h={s.h} className={glyph} />
            <motion.span
              className="absolute inset-0 bg-black"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.55 }}
              transition={{ duration: d / 2, ease: "easeIn" }}
            />
          </motion.span>
          {/* Landing bottom flap (new char) */}
          <motion.span
            key={`b${flip}`}
            className={cn(halfBox, "bottom-0 z-10 rounded-b-[inherit] bg-[linear-gradient(180deg,#18181b,#131315)] [backface-visibility:hidden]")}
            style={{ height: half, transformOrigin: "50% 0%" }}
            initial={{ rotateX: 90 }}
            animate={{ rotateX: 0 }}
            transition={{ duration: d / 2, delay: d / 2, ease: [0.3, 1.4, 0.5, 1] }}
          >
            <Glyph ch={current} half="bottom" h={s.h} className={glyph} />
            <motion.span
              className="absolute inset-0 bg-white"
              initial={{ opacity: 0.08 }}
              animate={{ opacity: 0 }}
              transition={{ duration: d / 2, delay: d / 2 }}
            />
          </motion.span>
        </>
      )}

      {/* Hinge: split line + axle pins */}
      <span className="pointer-events-none absolute inset-x-0 top-1/2 z-20 h-px -translate-y-1/2 bg-black shadow-[0_1px_0_rgba(255,255,255,0.05)]" />
      <span className="pointer-events-none absolute left-0 top-1/2 z-20 h-[5px] w-[2px] -translate-y-1/2 rounded-r-full bg-zinc-700" />
      <span className="pointer-events-none absolute right-0 top-1/2 z-20 h-[5px] w-[2px] -translate-y-1/2 rounded-l-full bg-zinc-700" />
    </span>
  );
}

export function SplitFlap({
  text,
  length,
  stepMs = 70,
  sound = true,
  size = "md",
  bare = false,
  glyphClassName,
  className,
}: SplitFlapProps) {
  const reduce = Boolean(useReducedMotion());
  const audioRef = useRef<AudioContext | null>(null);

  const normalized = useMemo(() => {
    const upper = text.toUpperCase();
    const targetLen = length ?? upper.length;
    return upper.padEnd(targetLen, " ").slice(0, targetLen).split("");
  }, [length, text]);

  return (
    <div
      role="status"
      aria-label={text}
      className={cn(
        "inline-flex items-center justify-center",
        size === "sm" ? "gap-[3px]" : "gap-1",
        !bare &&
          "rounded-[16px] bg-[linear-gradient(180deg,#0e0e10,#09090a)] p-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),inset_0_0_0_1px_rgba(255,255,255,0.04),0_20px_50px_-12px_rgba(0,0,0,0.7)]",
        className
      )}
    >
      {normalized.map((ch, idx) => (
        <FlapCell
          key={idx}
          targetChar={ALPHABET.includes(ch) ? ch : " "}
          index={idx}
          stepMs={stepMs}
          sound={sound}
          reduce={reduce}
          audioRef={audioRef}
          size={size}
          glyphClassName={glyphClassName}
        />
      ))}
    </div>
  );
}
