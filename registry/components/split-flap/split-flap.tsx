"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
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
  /** Additional CSS classes */
  className?: string;
}

const ALPHABET = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:-.+";

function playFlapClick(ctxRef: React.MutableRefObject<AudioContext | null>) {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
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
    gain.gain.linearRampToValueAtTime(0.06, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.024);
  } catch {
    // AudioContext unavailable
  }
}

function FlapCell({
  targetChar,
  index,
  stepMs,
  sound,
  reduce,
  audioRef,
}: {
  targetChar: string;
  index: number;
  stepMs: number;
  sound: boolean;
  reduce: boolean;
  audioRef: React.MutableRefObject<AudioContext | null>;
}) {
  const [current, setCurrent] = useState(targetChar);
  const [flipCount, setFlipCount] = useState(0);

  useEffect(() => {
    if (reduce || targetChar === current) {
      setCurrent(targetChar);
      return;
    }

    let stepsRemaining = 4 + (index % 4);
    let timer: number | null = null;
    const startDelay = index * 32;

    const runStep = () => {
      stepsRemaining -= 1;
      if (stepsRemaining <= 0) {
        setCurrent(targetChar);
        setFlipCount((c) => c + 1);
        if (sound && index % 2 === 0) playFlapClick(audioRef);
        return;
      }
      const nextChar = ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
      setCurrent(nextChar);
      setFlipCount((c) => c + 1);
      if (sound && stepsRemaining === 2 && index % 3 === 0) {
        playFlapClick(audioRef);
      }
      timer = window.setTimeout(runStep, stepMs);
    };

    const initial = window.setTimeout(runStep, startDelay);
    return () => {
      window.clearTimeout(initial);
      if (timer !== null) window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetChar, reduce]);

  return (
    <span
      aria-hidden="true"
      style={{ perspective: 260 }}
      className="relative inline-flex h-[48px] w-[32px] select-none items-center justify-center overflow-hidden rounded-[7px] border border-white/12 bg-zinc-950 font-mono text-[22px] font-semibold tracking-normal text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_4px_10px_rgba(0,0,0,0.45)] sm:h-[56px] sm:w-[38px] sm:text-[26px]"
    >
      {/* Top static half tint */}
      <span className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-white/[0.03]" />

      {/* Flipping glyph */}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={`${flipCount}-${current}`}
          initial={reduce ? false : { rotateX: -75, opacity: 0.4 }}
          animate={{ rotateX: 0, opacity: 1 }}
          exit={reduce ? { opacity: 0 } : { rotateX: 75, opacity: 0 }}
          transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: "center center" }}
          className="relative z-10 leading-none"
        >
          {current === " " ? "\u00A0" : current}
        </motion.span>
      </AnimatePresence>

      {/* Mechanical center split crease */}
      <span className="pointer-events-none absolute inset-x-0 top-1/2 z-20 h-[1.5px] -translate-y-1/2 bg-black/85 shadow-[0_1px_0_rgba(255,255,255,0.06)]" />
    </span>
  );
}

export function SplitFlap({
  text,
  length,
  stepMs = 58,
  sound = true,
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
        "inline-flex flex-wrap items-center justify-center gap-1 rounded-2xl border border-white/10 bg-zinc-900/95 p-2.5 shadow-[0_14px_38px_rgba(0,0,0,0.45)]",
        className
      )}
    >
      {normalized.map((ch, idx) => (
        <FlapCell
          key={idx}
          targetChar={ch}
          index={idx}
          stepMs={stepMs}
          sound={sound}
          reduce={reduce}
          audioRef={audioRef}
        />
      ))}
    </div>
  );
}
