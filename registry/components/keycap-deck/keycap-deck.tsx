"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface KeycapItem {
  /** Unique identifier */
  id: string;
  /** Legend printed on the keycap face */
  label: string;
  /** Optional secondary micro-caption below the legend */
  sub?: string;
  /** Physical KeyboardEvent.key value(s) that depress this cap */
  matchKeys?: string[];
  /** Wide keycap (e.g. Shift / Enter / Space / Command) */
  wide?: boolean;
  /** Optional accent keycap color */
  accent?: "default" | "coral" | "cobalt";
  /** Fired when clicked or pressed via keyboard */
  onPress?: () => void;
}

export interface KeycapDeckProps {
  /** Sculpted keycaps to render in the deck */
  keys: KeycapItem[];
  /** Listen to live window keydown/keyup events */
  listenToKeyboard?: boolean;
  /** Enable synthesized mechanical switch thock */
  sound?: boolean;
  /** Called whenever any keycap is pressed */
  onKeyPress?: (item: KeycapItem) => void;
  /** Additional CSS classes */
  className?: string;
}

function playSwitchThock(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  down: boolean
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
    const startFreq = down ? 260 : 390;
    const endFreq = down ? 110 : 210;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.032);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(down ? 0.2 : 0.1, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.042);
  } catch {
    // AudioContext unavailable
  }
}

const ACCENT_SURFACE: Record<
  NonNullable<KeycapItem["accent"]>,
  { cap: string; base: string }
> = {
  default: {
    cap: "border-white/15 bg-gradient-to-b from-zinc-800 to-zinc-900 text-zinc-100",
    base: "bg-zinc-950 border-white/10",
  },
  coral: {
    cap: "border-rose-300/35 bg-gradient-to-b from-rose-500 to-rose-600 text-white",
    base: "bg-rose-900 border-rose-400/20",
  },
  cobalt: {
    cap: "border-sky-300/35 bg-gradient-to-b from-blue-500 to-blue-600 text-white",
    base: "bg-blue-900 border-blue-400/20",
  },
};

export function KeycapDeck({
  keys,
  listenToKeyboard = true,
  sound = true,
  onKeyPress,
  className,
}: KeycapDeckProps) {
  const reduce = Boolean(useReducedMotion());
  const audioRef = useRef<AudioContext | null>(null);
  const [pressedIds, setPressedIds] = useState<Set<string>>(() => new Set());

  const pressDown = useCallback(
    (item: KeycapItem) => {
      setPressedIds((prev) => {
        if (prev.has(item.id)) return prev;
        const next = new Set(prev);
        next.add(item.id);
        return next;
      });
      if (sound) playSwitchThock(audioRef, true);
      item.onPress?.();
      onKeyPress?.(item);
    },
    [onKeyPress, sound]
  );

  const releaseUp = useCallback(
    (id: string) => {
      setPressedIds((prev) => {
        if (!prev.has(id)) return prev;
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
      if (sound) playSwitchThock(audioRef, false);
    },
    [sound]
  );

  useEffect(() => {
    if (!listenToKeyboard) return;

    const findMatch = (evKey: string) => {
      const lower = evKey.toLowerCase();
      return keys.find((k) =>
        (k.matchKeys ?? [k.label]).some((m) => m.toLowerCase() === lower)
      );
    };

    const onDown = (e: globalThis.KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) {
        return;
      }
      const found = findMatch(e.key);
      if (found && !e.repeat) {
        pressDown(found);
      }
    };

    const onUp = (e: globalThis.KeyboardEvent) => {
      const found = findMatch(e.key);
      if (found) releaseUp(found.id);
    };

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
    };
  }, [keys, listenToKeyboard, pressDown, releaseUp]);

  return (
    <div
      role="group"
      aria-label="Interactive mechanical keycaps"
      className={cn(
        "inline-flex flex-wrap items-center justify-center gap-2.5 rounded-[22px] border border-white/10 bg-zinc-950/90 p-3.5 shadow-[inset_0_2px_8px_rgba(0,0,0,0.6),0_16px_40px_rgba(0,0,0,0.45)]",
        className
      )}
    >
      {keys.map((item) => {
        const isDown = pressedIds.has(item.id);
        const palette = ACCENT_SURFACE[item.accent ?? "default"];

        return (
          <div
            key={item.id}
            className={cn(
              "relative rounded-[14px] border pb-[6px]",
              palette.base
            )}
          >
            <motion.button
              type="button"
              aria-label={item.sub ? `${item.label} ${item.sub}` : item.label}
              aria-pressed={isDown}
              onPointerDown={() => pressDown(item)}
              onPointerUp={() => releaseUp(item.id)}
              onPointerLeave={() => releaseUp(item.id)}
              onPointerCancel={() => releaseUp(item.id)}
              animate={{
                y: !reduce && isDown ? 5 : 0,
              }}
              transition={{ type: "spring", stiffness: 620, damping: 32 }}
              className={cn(
                "relative flex h-[54px] cursor-pointer select-none flex-col items-center justify-center rounded-[12px] border px-4 font-mono shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400",
                item.wide ? "min-w-[82px]" : "min-w-[56px]",
                palette.cap
              )}
            >
              <span className="text-[16px] font-semibold leading-none">
                {item.label}
              </span>
              {item.sub && (
                <span className="mt-1 text-[9.5px] uppercase tracking-[0.06em] opacity-65">
                  {item.sub}
                </span>
              )}
            </motion.button>
          </div>
        );
      })}
    </div>
  );
}
