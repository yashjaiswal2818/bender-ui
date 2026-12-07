"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  Check,
  Pause,
  Phone,
  PhoneOff,
  Play,
  RotateCcw,
  SkipForward,
  Timer,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type DynamicIslandMode = "compact" | "timer" | "call" | "player";

export interface DynamicIslandProps {
  /** Controlled active mode */
  mode?: DynamicIslandMode;
  /** Default mode when uncontrolled */
  defaultMode?: DynamicIslandMode;
  /** Called when the mode changes */
  onModeChange?: (mode: DynamicIslandMode) => void;
  /** Compact status label */
  statusText?: string;
  /** Caller name in call mode */
  callerName?: string;
  /** Caller subtitle in call mode */
  callerSubtitle?: string;
  /** Track title in player mode */
  trackTitle?: string;
  /** Track artist/subtitle in player mode */
  trackArtist?: string;
  /** Initial countdown seconds in timer mode */
  initialSeconds?: number;
  /** Enable synthesized Web Audio tactile ticks */
  sound?: boolean;
  /** Additional CSS classes */
  className?: string;
}

function playIslandTick(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  freq = 520,
  gainPeak = 0.13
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
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.76, now + 0.03);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.038);
  } catch {
    // AudioContext unavailable
  }
}

const DIMENSIONS: Record<
  DynamicIslandMode,
  { width: number; height: number; radius: number }
> = {
  compact: { width: 176, height: 38, radius: 999 },
  timer: { width: 288, height: 58, radius: 29 },
  call: { width: 320, height: 74, radius: 32 },
  player: { width: 332, height: 92, radius: 28 },
};

function formatClock(totalSeconds: number) {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function DynamicIsland({
  mode: controlledMode,
  defaultMode = "timer",
  onModeChange,
  statusText = "All systems live",
  callerName = "Maya Lin",
  callerSubtitle = "Design review huddle",
  trackTitle = "Late Night Build",
  trackArtist = "Studio Session · 03",
  initialSeconds = 145,
  sound = true,
  className,
}: DynamicIslandProps) {
  const reduce = Boolean(useReducedMotion());
  const audioRef = useRef<AudioContext | null>(null);

  const [internalMode, setInternalMode] =
    useState<DynamicIslandMode>(defaultMode);
  const mode = controlledMode ?? internalMode;

  const [seconds, setSeconds] = useState(initialSeconds);
  const [timerRunning, setTimerRunning] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [callConnected, setCallConnected] = useState(false);

  const switchMode = (next: DynamicIslandMode) => {
    setInternalMode(next);
    onModeChange?.(next);
    if (next !== "call") setCallConnected(false);
    if (sound) playIslandTick(audioRef, 540, 0.14);
  };

  useEffect(() => {
    if (mode !== "timer" || !timerRunning) return;
    const id = window.setInterval(() => {
      setSeconds((s) => (s > 0 ? s - 1 : initialSeconds));
    }, 1000);
    return () => window.clearInterval(id);
  }, [initialSeconds, mode, timerRunning]);

  const dim = DIMENSIONS[mode];
  const spring = reduce
    ? { duration: 0.12 }
    : ({ type: "spring", stiffness: 420, damping: 31, mass: 0.78 } as const);

  return (
    <div
      role="region"
      aria-label="Live activity capsule"
      className={cn("inline-flex items-center justify-center", className)}
    >
      <motion.div
        animate={{
          width: dim.width,
          height: dim.height,
          borderRadius: dim.radius,
        }}
        transition={spring}
        className="relative overflow-hidden bg-zinc-950 text-white shadow-[0_18px_42px_rgba(0,0,0,0.45)] ring-1 ring-white/15"
      >
        <AnimatePresence mode="wait" initial={false}>
          {mode === "compact" && (
            <motion.button
              key="compact"
              type="button"
              onClick={() => switchMode("timer")}
              initial={reduce ? false : { opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.14 }}
              className="flex h-full w-full cursor-pointer items-center justify-between px-3.5 text-[12.5px] font-medium focus-visible:outline-none"
            >
              <span className="inline-flex items-center gap-2 truncate">
                <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
                <span className="truncate text-zinc-200">{statusText}</span>
              </span>
              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
            </motion.button>
          )}

          {mode === "timer" && (
            <motion.div
              key="timer"
              initial={reduce ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="flex h-full w-full items-center justify-between px-4"
            >
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-full bg-amber-500/20 text-amber-400">
                  <Timer className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-[11px] text-zinc-400">Focus session</div>
                  <div className="font-mono text-[16px] font-semibold leading-tight tabular-nums text-amber-300">
                    {formatClock(seconds)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label={timerRunning ? "Pause timer" : "Resume timer"}
                  onClick={() => {
                    setTimerRunning((r) => !r);
                    if (sound) playIslandTick(audioRef, 480, 0.12);
                  }}
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-amber-500/20 text-amber-300 transition-colors hover:bg-amber-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                >
                  {timerRunning ? (
                    <Pause className="h-3.5 w-3.5" />
                  ) : (
                    <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Reset timer"
                  onClick={() => {
                    setSeconds(initialSeconds);
                    if (sound) playIslandTick(audioRef, 380, 0.11);
                  }}
                  className="grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-white/10 text-zinc-300 transition-colors hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          )}

          {mode === "call" && (
            <motion.div
              key="call"
              initial={reduce ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="flex h-full w-full items-center justify-between px-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-zinc-800 text-[13px] font-semibold text-white ring-1 ring-white/15">
                  ML
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[13.5px] font-medium text-white">
                    {callerName}
                  </div>
                  <div className="truncate text-[11.5px] text-zinc-400">
                    {callConnected ? "Connected · 00:08" : callerSubtitle}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  aria-label="End call"
                  onClick={() => switchMode("compact")}
                  className="grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-rose-500 text-white transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
                >
                  <PhoneOff className="h-4 w-4" />
                </button>
                {!callConnected && (
                  <button
                    type="button"
                    aria-label="Accept call"
                    onClick={() => {
                      setCallConnected(true);
                      if (sound) playIslandTick(audioRef, 720, 0.16);
                    }}
                    className="grid h-9 w-9 cursor-pointer place-items-center rounded-full bg-emerald-500 text-white transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
                  >
                    <Phone className="h-4 w-4" />
                  </button>
                )}
              </div>
            </motion.div>
          )}

          {mode === "player" && (
            <motion.div
              key="player"
              initial={reduce ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.15 }}
              className="flex h-full w-full flex-col justify-between px-4 py-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="h-9 w-9 shrink-0 rounded-lg bg-gradient-to-br from-sky-400 to-indigo-600 shadow-inner" />
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-medium text-white">
                      {trackTitle}
                    </div>
                    <div className="truncate text-[11.5px] text-zinc-400">
                      {trackArtist}
                    </div>
                  </div>
                </div>

                {/* Equalizer indicator */}
                <div
                  aria-hidden="true"
                  className="flex h-4 items-end gap-[2.5px] pr-1"
                >
                  {[0.55, 1, 0.7, 0.88].map((peak, i) => (
                    <motion.span
                      key={i}
                      animate={{
                        scaleY: playing && !reduce ? peak : 0.28,
                      }}
                      transition={
                        playing && !reduce
                          ? {
                              duration: 0.42 + i * 0.09,
                              repeat: Infinity,
                              repeatType: "reverse",
                              ease: "easeInOut",
                            }
                          : { duration: 0.15 }
                      }
                      style={{ originY: 1 }}
                      className="h-3.5 w-[3px] rounded-full bg-sky-400"
                    />
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                  <div className="h-full w-3/5 rounded-full bg-white/85" />
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label={playing ? "Pause audio" : "Play audio"}
                    onClick={() => {
                      setPlaying((p) => !p);
                      if (sound) playIslandTick(audioRef, 500, 0.12);
                    }}
                    className="grid h-6 w-6 cursor-pointer place-items-center rounded-full text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                  >
                    {playing ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label="Next track"
                    onClick={() => {
                      if (sound) playIslandTick(audioRef, 600, 0.12);
                    }}
                    className="grid h-6 w-6 cursor-pointer place-items-center rounded-full text-zinc-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
