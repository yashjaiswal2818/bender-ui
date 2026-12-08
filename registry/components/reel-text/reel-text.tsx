"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type ReelTextPreset = "slot-reel" | "cipher" | "elastic";

export interface ReelTextProps {
  /** Sentence or headline to render as mechanical reel typography */
  text: string;
  /** Words to emphasize in high-contrast bold ink */
  highlightWords?: string[];
  /** Animation personality */
  preset?: ReelTextPreset;
  /** Base spin duration before the first letter locks (ms) */
  spinDuration?: number;
  /** Cascade delay between consecutive letters locking (ms) */
  staggerDelay?: number;
  /** Increment to trigger a full-sentence replay from outside */
  replayKey?: number;
  /** Enable synthesized Web Audio mechanical lock ticks */
  sound?: boolean;
  /** Additional CSS classes */
  className?: string;
}

const SLOT_COLORS = [
  "#38bdf8",
  "#fbbf24",
  "#f472b6",
  "#a78bfa",
  "#34d399",
  "#fb923c",
  "#818cf8",
] as const;

const GLYPH_POOLS: Record<ReelTextPreset, string[]> = {
  "slot-reel": ["∂", "β", "φ", "ω", "μ", "⊗", "∧", "λ", "θ", "8", "↘", "§", "†"],
  cipher: ["0", "1", "#", "%", "&", "$", "?", "X", "Z", "9", "/", "="],
  elastic: ["a", "e", "o", "x", "k", "r", "s", "t", "n", "m", "v", "z"],
};

function playLockTick(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  freq = 520
) {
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
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.72, now + 0.02);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.026);
  } catch {
    // AudioContext unavailable
  }
}

interface ReelWordProps {
  word: string;
  wordIndex: number;
  highlighted: boolean;
  preset: ReelTextPreset;
  spinDuration: number;
  staggerDelay: number;
  triggerSignal: number;
  sound: boolean;
  reduce: boolean;
  audioRef: React.MutableRefObject<AudioContext | null>;
}

function ReelWord({
  word,
  wordIndex,
  highlighted,
  preset,
  spinDuration,
  staggerDelay,
  triggerSignal,
  sound,
  reduce,
  audioRef,
}: ReelWordProps) {
  const chars = useMemo(() => word.split(""), [word]);
  const pool = GLYPH_POOLS[preset];

  const [display, setDisplay] = useState<string[]>(chars);
  const [phase, setPhase] = useState<("idle" | "spinning" | "locked")[]>(() =>
    chars.map(() => "idle")
  );

  const rafRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);
  const spinningRef = useRef(false);

  const clearTimers = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    setDisplay(chars);
    setPhase(chars.map(() => "idle"));
  }, [chars]);

  useEffect(() => clearTimers, [clearTimers]);

  const startSpin = useCallback(
    (delayOffset = 0) => {
      if (reduce) return;
      clearTimers();
      spinningRef.current = true;
      const startAt = performance.now() + delayOffset;
      let lastSwap = 0;
      const lockedSet = new Set<number>();

      const step = (now: number) => {
        if (now < startAt) {
          rafRef.current = requestAnimationFrame(step);
          return;
        }
        const elapsed = now - startAt;
        const shouldSwap = now - lastSwap >= 42;
        if (shouldSwap) lastSwap = now;

        let allDone = true;
        const nextChars: string[] = [];
        const nextPhase: ("idle" | "spinning" | "locked")[] = [];

        for (let i = 0; i < chars.length; i++) {
          const lockTime = spinDuration + i * staggerDelay;
          if (elapsed >= lockTime) {
            nextChars.push(chars[i]);
            nextPhase.push("locked");
            if (!lockedSet.has(i)) {
              lockedSet.add(i);
              if (sound && i === chars.length - 1) {
                playLockTick(audioRef, 500 + (wordIndex % 5) * 35);
              }
            }
          } else {
            allDone = false;
            nextPhase.push("spinning");
            if (shouldSwap) {
              nextChars.push(pool[Math.floor(Math.random() * pool.length)]);
            } else {
              nextChars.push(display[i] ?? pool[i % pool.length]);
            }
          }
        }

        setDisplay(nextChars);
        setPhase(nextPhase);

        if (allDone) {
          spinningRef.current = false;
          fadeTimerRef.current = window.setTimeout(() => {
            setPhase(chars.map(() => "idle"));
          }, 260);
          return;
        }

        rafRef.current = requestAnimationFrame(step);
      };

      rafRef.current = requestAnimationFrame(step);
    },
    [audioRef, chars, clearTimers, display, pool, reduce, sound, spinDuration, staggerDelay, wordIndex]
  );

  useEffect(() => {
    if (triggerSignal > 0) {
      startSpin(wordIndex * 45);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerSignal]);

  return (
    <span
      onPointerEnter={() => {
        if (!spinningRef.current) startSpin(0);
      }}
      onClick={() => startSpin(0)}
      className={cn(
        "inline-flex cursor-pointer items-center whitespace-nowrap",
        highlighted
          ? "font-bold text-zinc-950 dark:text-white"
          : "text-zinc-500 dark:text-zinc-400"
      )}
    >
      {chars.map((_, charIdx) => {
        const state = phase[charIdx] ?? "idle";
        const color =
          preset === "cipher"
            ? "#34d399"
            : SLOT_COLORS[(wordIndex * 3 + charIdx) % SLOT_COLORS.length];
        const active = state !== "idle";

        return (
          <motion.span
            key={charIdx}
            aria-hidden="true"
            animate={{
              y:
                !reduce && state === "spinning"
                  ? preset === "elastic"
                    ? -6
                    : -2
                  : 0,
              scale: !reduce && state === "locked" ? 1.04 : 1,
            }}
            transition={{ type: "spring", stiffness: 460, damping: 26 }}
            style={{
              borderColor: active ? color : "transparent",
              color: active ? color : undefined,
              backgroundColor: active ? `${color}14` : "transparent",
            }}
            className="inline-flex h-[1.45em] w-[1.08ch] items-center justify-center rounded-[5px] border transition-[border-color,background-color,color] duration-200"
          >
            {display[charIdx] ?? chars[charIdx]}
          </motion.span>
        );
      })}
    </span>
  );
}

export function ReelText({
  text,
  highlightWords = [],
  preset = "slot-reel",
  spinDuration = 260,
  staggerDelay = 52,
  replayKey = 0,
  sound = true,
  className,
}: ReelTextProps) {
  const reduce = Boolean(useReducedMotion());
  const audioRef = useRef<AudioContext | null>(null);

  const highlightSet = useMemo(
    () => new Set(highlightWords.map((w) => w.toLowerCase())),
    [highlightWords]
  );

  const words = useMemo(() => text.split(/\s+/).filter(Boolean), [text]);

  return (
    <p
      aria-label={text}
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-[0.55em] gap-y-1.5 font-mono text-[20px] leading-[1.4] tracking-[-0.01em] sm:text-[24px]",
        className
      )}
    >
      {words.map((word, idx) => {
        const clean = word.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
        return (
          <ReelWord
            key={`${idx}-${word}`}
            word={word}
            wordIndex={idx}
            highlighted={highlightSet.has(clean)}
            preset={preset}
            spinDuration={spinDuration}
            staggerDelay={staggerDelay}
            triggerSignal={replayKey}
            sound={sound}
            reduce={reduce}
            audioRef={audioRef}
          />
        );
      })}
    </p>
  );
}
