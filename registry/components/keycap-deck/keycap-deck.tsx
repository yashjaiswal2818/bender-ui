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
  /** Called with the ids of every key currently held down (for chords) */
  onPressedChange?: (ids: string[]) => void;
  /** Additional CSS classes */
  className?: string;
}

function playSwitchThock(ctxRef: React.MutableRefObject<AudioContext | null>, down: boolean) {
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
    osc.type = "triangle";
    osc.frequency.setValueAtTime(down ? 260 : 390, now);
    osc.frequency.exponentialRampToValueAtTime(down ? 110 : 210, now + 0.032);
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

const PALETTE: Record<
  NonNullable<KeycapItem["accent"]>,
  { skirt: string; wall: string; top: string; legend: string; glow: string }
> = {
  default: {
    skirt: "linear-gradient(180deg,#34343a 0%,#232327 55%,#1b1b1f 100%)",
    wall: "#0d0d0f",
    top: "radial-gradient(120% 90% at 50% 20%,#3a3a40 0%,#2a2a2f 60%,#232327 100%)",
    legend: "text-zinc-100",
    glow: "rgba(255,255,255,0.0)",
  },
  coral: {
    skirt: "linear-gradient(180deg,#fb7185 0%,#e11d48 60%,#be123c 100%)",
    wall: "#5f0f24",
    top: "radial-gradient(120% 90% at 50% 20%,#fda4af 0%,#f43f5e 55%,#e11d48 100%)",
    legend: "text-white",
    glow: "rgba(244,63,94,0.55)",
  },
  cobalt: {
    skirt: "linear-gradient(180deg,#60a5fa 0%,#2563eb 60%,#1d4ed8 100%)",
    wall: "#102a6b",
    top: "radial-gradient(120% 90% at 50% 20%,#93c5fd 0%,#3b82f6 55%,#2563eb 100%)",
    legend: "text-white",
    glow: "rgba(59,130,246,0.55)",
  },
};

const DEPTH = 6;

export function KeycapDeck({
  keys,
  listenToKeyboard = true,
  sound = true,
  onKeyPress,
  onPressedChange,
  className,
}: KeycapDeckProps) {
  const reduce = Boolean(useReducedMotion());
  const audioRef = useRef<AudioContext | null>(null);
  const [pressedIds, setPressedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    onPressedChange?.([...pressedIds]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pressedIds]);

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
      return keys.find((k) => (k.matchKeys ?? [k.label]).some((m) => m.toLowerCase() === lower));
    };

    const onDown = (e: globalThis.KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      const found = findMatch(e.key);
      if (found && !e.repeat) pressDown(found);
    };
    const onUp = (e: globalThis.KeyboardEvent) => {
      const found = findMatch(e.key);
      if (found) releaseUp(found.id);
      // macOS swallows keyup for other keys while ⌘ is held; release everything with it.
      if (e.key === "Meta") setPressedIds(new Set());
    };
    const onBlur = () => setPressedIds(new Set());

    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onDown);
      window.removeEventListener("keyup", onUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [keys, listenToKeyboard, pressDown, releaseUp]);

  return (
    <div
      role="group"
      aria-label="Interactive mechanical keycaps"
      className={cn(
        "relative inline-flex flex-wrap items-end justify-center gap-2 rounded-[22px] p-3 pb-3.5",
        "bg-[linear-gradient(180deg,#18181b,#0e0e10)] shadow-[inset_0_1px_0_rgba(255,255,255,0.07),inset_0_-1px_0_rgba(0,0,0,0.6),0_0_0_1px_rgba(0,0,0,0.6),0_24px_60px_-16px_rgba(0,0,0,0.85)]",
        className
      )}
    >
      {/* Plate recess */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[6px] rounded-[17px] bg-[#09090b] shadow-[inset_0_2px_6px_rgba(0,0,0,0.9),inset_0_0_0_1px_rgba(255,255,255,0.03)]"
      />

      {keys.map((item) => {
        const isDown = pressedIds.has(item.id);
        const p = PALETTE[item.accent ?? "default"];
        const press = !reduce && isDown;

        return (
          <div key={item.id} className="relative" style={{ paddingBottom: DEPTH }}>
            {/* Key wall / shadow under the cap */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 rounded-[12px]"
              style={{ top: DEPTH, background: p.wall, boxShadow: "0 6px 12px -2px rgba(0,0,0,0.8)" }}
            />
            <motion.button
              type="button"
              aria-label={item.sub ? `${item.label} ${item.sub}` : item.label}
              aria-pressed={isDown}
              onPointerDown={() => pressDown(item)}
              onPointerUp={() => releaseUp(item.id)}
              onPointerLeave={() => releaseUp(item.id)}
              onPointerCancel={() => releaseUp(item.id)}
              onKeyDown={(e) => {
                if ((e.key === " " || e.key === "Enter") && !e.repeat) pressDown(item);
              }}
              onKeyUp={(e) => {
                if (e.key === " " || e.key === "Enter") releaseUp(item.id);
              }}
              animate={{ y: press ? DEPTH - 1 : 0 }}
              transition={
                press
                  ? { type: "spring", stiffness: 1400, damping: 40 }
                  : { type: "spring", stiffness: 700, damping: 22 }
              }
              className={cn(
                "group relative block cursor-pointer select-none rounded-[12px] p-[5px] pb-[9px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-400",
                item.wide ? "w-[86px]" : "w-[60px]"
              )}
              style={{
                background: p.skirt,
                boxShadow: "inset 0 1px 0 rgba(255,255,255,0.14), inset 0 -2px 3px rgba(0,0,0,0.35)",
              }}
            >
              {/* Sculpted dish */}
              <span
                className="relative flex h-[44px] flex-col items-center justify-center rounded-[8px]"
                style={{
                  background: p.top,
                  boxShadow:
                    "inset 0 1px 0 rgba(255,255,255,0.16), inset 0 -1px 0 rgba(0,0,0,0.25), 0 1px 2px rgba(0,0,0,0.35)",
                }}
              >
                <span className={cn("font-mono text-[15px] font-semibold leading-none", p.legend)}>
                  {item.label}
                </span>
                {item.sub && (
                  <span className={cn("mt-1 font-mono text-[8.5px] uppercase tracking-[0.14em] opacity-60", p.legend)}>
                    {item.sub}
                  </span>
                )}
              </span>

              {/* Under-glow when pressed */}
              <motion.span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-[12px]"
                animate={{ opacity: isDown ? 1 : 0 }}
                transition={{ duration: isDown ? 0.05 : 0.35 }}
                style={{
                  boxShadow:
                    item.accent && item.accent !== "default"
                      ? `0 0 24px 2px ${p.glow}`
                      : "inset 0 0 0 1px rgba(255,255,255,0.12)",
                }}
              />
            </motion.button>
          </div>
        );
      })}
    </div>
  );
}
