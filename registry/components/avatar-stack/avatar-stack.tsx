"use client";

import React, { useRef, useState, type PointerEvent } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { cn } from "@/lib/utils";

export interface AvatarStackPerson {
  /** Unique person identifier */
  id: string;
  /** Full name shown in the floating card */
  name: string;
  /** Role or status subtitle */
  role?: string;
  /** Optional portrait image URL (falls back to initials) */
  avatar?: string;
  /** Show an online indicator dot */
  online?: boolean;
}

export interface AvatarStackProps {
  /** People in the stack */
  people: AvatarStackPerson[];
  /** Maximum visible avatars before the +N expand pill */
  maxVisible?: number;
  /** Avatar diameter in pixels */
  size?: number;
  /** Optional caption shown beside the stack */
  caption?: string;
  /** Enable synthesized Web Audio hover ticks */
  sound?: boolean;
  /** Additional CSS classes */
  className?: string;
}

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

function playAvatarTick(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  freq = 480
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
    osc.frequency.exponentialRampToValueAtTime(freq * 0.78, now + 0.022);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.1, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  } catch {
    // AudioContext unavailable
  }
}

export function AvatarStack({
  people,
  maxVisible = 4,
  size = 44,
  caption,
  sound = true,
  className,
}: AvatarStackProps) {
  const reduce = Boolean(useReducedMotion());
  const audioRef = useRef<AudioContext | null>(null);

  const [expanded, setExpanded] = useState(false);
  const [railHovered, setRailHovered] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);

  const pointerOffset = useMotionValue(0);
  const smoothTilt = useSpring(
    useTransform(pointerOffset, [-24, 24], [-9, 9]),
    { stiffness: 360, damping: 22 }
  );
  const smoothShift = useSpring(
    useTransform(pointerOffset, [-24, 24], [-8, 8]),
    { stiffness: 360, damping: 24 }
  );

  const shown = expanded ? people : people.slice(0, maxVisible);
  const overflowCount = Math.max(0, people.length - maxVisible);

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    if (reduce) return;
    const rect = e.currentTarget.getBoundingClientRect();
    pointerOffset.set(e.clientX - (rect.left + rect.width / 2));
  };

  return (
    <div
      className={cn(
        "inline-flex flex-wrap items-center justify-center gap-3.5 pt-12",
        className
      )}
    >
      <div
        role="group"
        aria-label="Team members"
        onPointerEnter={() => setRailHovered(true)}
        onPointerLeave={() => {
          setRailHovered(false);
          setActiveId(null);
        }}
        className="flex items-center"
      >
        <AnimatePresence initial={false}>
          {shown.map((person, index) => {
            const isActive = activeId === person.id;
            const overlap = index === 0 ? 0 : railHovered ? 4 : -Math.round(size * 0.26);

            return (
              <motion.div
                key={person.id}
                layout
                initial={reduce ? false : { opacity: 0, scale: 0.75 }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  marginLeft: overlap,
                }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.75 }}
                transition={
                  reduce
                    ? { duration: 0.1 }
                    : { type: "spring", stiffness: 420, damping: 30 }
                }
                style={{ zIndex: isActive ? 40 : shown.length - index }}
                className="relative"
              >
                {/* Velocity-tilted floating tooltip */}
                <AnimatePresence>
                  {isActive && (
                    <motion.div
                      role="tooltip"
                      initial={
                        reduce
                          ? { opacity: 1 }
                          : { opacity: 0, y: 8, scale: 0.88 }
                      }
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={
                        reduce
                          ? { opacity: 0 }
                          : { opacity: 0, y: 4, scale: 0.92 }
                      }
                      transition={{
                        type: "spring",
                        stiffness: 460,
                        damping: 26,
                      }}
                      style={{
                        x: reduce ? "-50%" : smoothShift,
                        rotate: reduce ? 0 : smoothTilt,
                        translateX: reduce ? undefined : "-50%",
                      }}
                      className="pointer-events-none absolute -top-14 left-1/2 z-50 whitespace-nowrap rounded-xl border border-zinc-200/90 bg-zinc-950 px-3 py-1.5 text-center shadow-lg dark:border-white/14 dark:bg-white"
                    >
                      <div className="flex items-center justify-center gap-1.5 text-[12px] font-semibold text-white dark:text-zinc-950">
                        {person.online && (
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 dark:bg-emerald-500" />
                        )}
                        {person.name}
                      </div>
                      {person.role && (
                        <div className="text-[10.5px] text-zinc-400 dark:text-zinc-500">
                          {person.role}
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                <motion.button
                  type="button"
                  aria-label={`${person.name}${person.role ? `, ${person.role}` : ""}`}
                  style={{ width: size, height: size }}
                  animate={{
                    y: !reduce && isActive ? -5 : 0,
                    scale: !reduce && isActive ? 1.08 : 1,
                  }}
                  transition={{ type: "spring", stiffness: 460, damping: 26 }}
                  onPointerEnter={() => {
                    pointerOffset.set(0);
                    setActiveId(person.id);
                    if (sound) playAvatarTick(audioRef, 440 + index * 28);
                  }}
                  onPointerMove={handlePointerMove}
                  onFocus={() => {
                    setRailHovered(true);
                    setActiveId(person.id);
                  }}
                  onBlur={() => setActiveId(null)}
                  className="relative block cursor-pointer overflow-hidden rounded-full bg-zinc-200 text-[13px] font-semibold text-zinc-700 ring-2 ring-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:bg-zinc-800 dark:text-zinc-200 dark:ring-zinc-950"
                >
                  {person.avatar ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={person.avatar}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="grid h-full w-full place-items-center">
                      {initialsOf(person.name)}
                    </span>
                  )}
                </motion.button>

                {person.online && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-white dark:ring-zinc-950"
                  />
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {overflowCount > 0 && (
          <motion.button
            layout
            type="button"
            aria-expanded={expanded}
            aria-label={
              expanded
                ? "Collapse extra team members"
                : `Show ${overflowCount} more team members`
            }
            onClick={() => {
              setExpanded((v) => !v);
              if (sound) playAvatarTick(audioRef, expanded ? 380 : 580);
            }}
            style={{
              width: size,
              height: size,
              marginLeft: railHovered ? 4 : -Math.round(size * 0.22),
            }}
            className="relative z-10 grid cursor-pointer place-items-center rounded-full border border-zinc-200 bg-zinc-100 font-mono text-[12px] font-semibold tabular-nums text-zinc-700 ring-2 ring-white transition-colors hover:bg-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-white/12 dark:bg-zinc-800 dark:text-zinc-200 dark:ring-zinc-950 dark:hover:bg-zinc-700"
          >
            {expanded ? "−" : `+${overflowCount}`}
          </motion.button>
        )}
      </div>

      {caption && (
        <span className="text-[13px] font-medium text-zinc-600 dark:text-zinc-400">
          {caption}
        </span>
      )}
    </div>
  );
}
