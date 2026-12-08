"use client";

import React, { useId, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface BeamNode {
  /** Unique node identifier */
  id: string;
  /** Short visible label */
  label: string;
  /** Icon rendered inside the node tile */
  icon: ReactNode;
  /** Accent hex/CSS color for this node's beam */
  color?: string;
  /** Optional small caption under the label (e.g. a rate) */
  meta?: string;
}

export interface BeamFlowProps {
  /** Three source nodes rendered on the left */
  sources: [BeamNode, BeamNode, BeamNode];
  /** Central hub node */
  hub: BeamNode;
  /** Output destination node on the right */
  target: BeamNode;
  /** Additional CSS classes */
  className?: string;
}

// Geometry lives in a 560 × 240 viewBox. Sources leave from x=150, hub sits at 280, target enters at 420.
const HUB_X = 280;
const HUB_Y = 120;
const SRC_Y = [44, 120, 196] as const;
const SOURCE_PATHS = SRC_Y.map(
  (y) => `M 150 ${y} C 215 ${y}, 215 ${HUB_Y}, ${HUB_X - 34} ${HUB_Y}`
);
const OUT_PATH = `M ${HUB_X + 34} ${HUB_Y} L 412 ${HUB_Y}`;

function Pulse({
  d,
  color,
  duration,
  delay,
  width,
  dim,
}: {
  d: string;
  color: string;
  duration: number;
  delay: number;
  width: number;
  dim: boolean;
}) {
  return (
    <motion.g animate={{ opacity: dim ? 0.15 : 1 }} transition={{ duration: 0.3 }}>
      {/* Soft bloom */}
      <motion.path
        d={d}
        stroke={color}
        strokeWidth={width * 3.2}
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray="0.12 0.88"
        initial={{ strokeDashoffset: 0.12 }}
        animate={{ strokeDashoffset: -1 }}
        transition={{ duration, repeat: Infinity, ease: [0.45, 0, 0.55, 1], delay, repeatDelay: 0.4 }}
        style={{ filter: "blur(4px)", opacity: 0.55 }}
      />
      {/* Crisp core */}
      <motion.path
        d={d}
        stroke={color}
        strokeWidth={width}
        strokeLinecap="round"
        pathLength={1}
        strokeDasharray="0.12 0.88"
        initial={{ strokeDashoffset: 0.12 }}
        animate={{ strokeDashoffset: -1 }}
        transition={{ duration, repeat: Infinity, ease: [0.45, 0, 0.55, 1], delay, repeatDelay: 0.4 }}
      />
    </motion.g>
  );
}

export function BeamFlow({ sources, hub, target, className }: BeamFlowProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId().replace(/:/g, "");
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const isLit = (srcIdx: number | "out") => {
    if (!hoveredId || hoveredId === hub.id) return true;
    if (srcIdx === "out") return hoveredId === target.id;
    return hoveredId === sources[srcIdx].id;
  };

  const hoverProps = (id: string) => ({
    onPointerEnter: () => setHoveredId(id),
    onPointerLeave: () => setHoveredId(null),
    onFocus: () => setHoveredId(id),
    onBlur: () => setHoveredId(null),
  });

  const targetColor = target.color ?? "#34d399";

  return (
    <div
      role="img"
      aria-label={`${sources.map((s) => s.label).join(", ")} connected via ${hub.label} to ${target.label}`}
      className={cn(
        "relative w-full max-w-[580px] select-none overflow-hidden rounded-[22px] border border-zinc-200 bg-white p-4 shadow-[0_14px_38px_rgba(0,0,0,0.08)]",
        "dark:border-white/[0.07] dark:bg-[#0b0b0d] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_30px_80px_-24px_rgba(0,0,0,0.8)]",
        className
      )}
    >
      {/* Fine grid fading out from the hub */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.04)_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_at_center,#000_20%,transparent_70%)] dark:bg-[linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.035)_1px,transparent_1px)]"
      />

      <div className="relative mx-auto aspect-[560/240] w-full">
        <svg viewBox="0 0 560 240" fill="none" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
          <defs>
            <radialGradient id={`${uid}-hub`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#a5b4fc" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#a5b4fc" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Rails */}
          {SOURCE_PATHS.map((d, i) => (
            <path
              key={`rail-${i}`}
              d={d}
              strokeWidth={1.25}
              className={cn(
                "transition-[stroke] duration-300",
                isLit(i) && hoveredId ? "stroke-zinc-400 dark:stroke-white/25" : "stroke-zinc-200 dark:stroke-white/[0.08]"
              )}
            />
          ))}
          <path
            d={OUT_PATH}
            strokeWidth={1.25}
            className={cn(
              "transition-[stroke] duration-300",
              isLit("out") && hoveredId ? "stroke-zinc-400 dark:stroke-white/25" : "stroke-zinc-200 dark:stroke-white/[0.08]"
            )}
          />

          {/* Hub halo */}
          <circle cx={HUB_X} cy={HUB_Y} r={70} fill={`url(#${uid}-hub)`} />

          {!reduce &&
            SOURCE_PATHS.map((d, i) => (
              <Pulse
                key={`pulse-${i}`}
                d={d}
                color={sources[i].color ?? "#38bdf8"}
                duration={1.8 + i * 0.2}
                delay={i * 0.55}
                width={hoveredId === sources[i].id ? 2.6 : 2}
                dim={!isLit(i)}
              />
            ))}
          {!reduce && (
            <Pulse
              d={OUT_PATH}
              color={targetColor}
              duration={1.1}
              delay={0.9}
              width={hoveredId === target.id ? 2.8 : 2.2}
              dim={!isLit("out")}
            />
          )}
        </svg>

        {/* Sources */}
        {sources.map((src, i) => {
          const active = hoveredId === src.id;
          return (
            <motion.button
              key={src.id}
              type="button"
              {...hoverProps(src.id)}
              initial={reduce ? false : { opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ type: "spring", bounce: 0.2, visualDuration: 0.5, delay: 0.05 + i * 0.07 }}
              style={{ top: `${(SRC_Y[i] / 240) * 100}%`, left: 0, width: `${(150 / 560) * 100}%` }}
              className={cn(
                "absolute flex -translate-y-1/2 cursor-pointer items-center gap-2.5 rounded-[12px] border bg-white px-2.5 py-2 text-left transition-[border-color,background-color] duration-300 focus-visible:outline-2 focus-visible:outline-sky-400",
                "dark:bg-zinc-900/80 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] dark:backdrop-blur",
                active ? "border-zinc-400 dark:border-white/20 dark:bg-zinc-900" : "border-zinc-200 dark:border-white/[0.07]"
              )}
            >
              <span
                className="grid h-7 w-7 shrink-0 place-items-center rounded-[8px]"
                style={{ background: `color-mix(in oklab, ${src.color ?? "#38bdf8"} 16%, transparent)`, color: src.color }}
              >
                {src.icon}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[12px] font-semibold tracking-[-0.01em] text-zinc-900 dark:text-zinc-100">
                  {src.label}
                </span>
                {src.meta && (
                  <span className="block truncate font-mono text-[9.5px] tabular-nums text-zinc-500">{src.meta}</span>
                )}
              </span>
            </motion.button>
          );
        })}

        {/* Hub */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2"
          style={{ left: `${(HUB_X / 560) * 100}%`, top: `${(HUB_Y / 240) * 100}%` }}
        >
          {!reduce && (
            <>
              <motion.span
                aria-hidden="true"
                className="absolute inset-0 rounded-[20px] border border-indigo-300/40"
                animate={{ scale: [1, 1.55], opacity: [0.6, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut" }}
              />
              <motion.span
                aria-hidden="true"
                className="absolute inset-0 rounded-[20px] border border-indigo-300/40"
                animate={{ scale: [1, 1.55], opacity: [0.6, 0] }}
                transition={{ duration: 2.4, repeat: Infinity, ease: "easeOut", delay: 1.2 }}
              />
            </>
          )}
          <motion.button
            type="button"
            {...hoverProps(hub.id)}
            aria-label={hub.label}
            title={hub.label}
            initial={reduce ? false : { opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={reduce ? undefined : { scale: 1.06 }}
            whileTap={reduce ? undefined : { scale: 0.96 }}
            transition={{ type: "spring", bounce: 0.35, visualDuration: 0.45 }}
            className="relative grid h-[64px] w-[64px] cursor-pointer place-items-center rounded-[20px] bg-zinc-950 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_0_0_1px_rgba(0,0,0,0.8),0_12px_30px_-6px_rgba(0,0,0,0.5)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-400 dark:bg-[linear-gradient(180deg,#fafafa,#d4d4d8)] dark:text-zinc-950 dark:shadow-[inset_0_1px_0_#fff,inset_0_-2px_4px_rgba(0,0,0,0.15),0_0_40px_-4px_rgba(165,180,252,0.55),0_12px_30px_-6px_rgba(0,0,0,0.8)]"
          >
            {hub.icon}
          </motion.button>
          <span className="absolute left-1/2 top-full mt-2.5 -translate-x-1/2 whitespace-nowrap font-mono text-[9.5px] uppercase tracking-[0.16em] text-zinc-500">
            {hub.label}
          </span>
        </div>

        {/* Target */}
        <motion.button
          type="button"
          {...hoverProps(target.id)}
          initial={reduce ? false : { opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: "spring", bounce: 0.2, visualDuration: 0.5, delay: 0.3 }}
          style={{ top: "50%", right: 0, width: `${(140 / 560) * 100}%` }}
          className={cn(
            "absolute flex -translate-y-1/2 cursor-pointer items-center gap-2.5 rounded-[12px] border bg-white px-2.5 py-2 text-left transition-[border-color] duration-300 focus-visible:outline-2 focus-visible:outline-emerald-400",
            "dark:bg-zinc-900/80 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]",
            hoveredId === target.id ? "border-emerald-400/60" : "border-zinc-200 dark:border-white/[0.07]"
          )}
        >
          <span
            className="relative grid h-7 w-7 shrink-0 place-items-center rounded-[8px]"
            style={{ background: `color-mix(in oklab, ${targetColor} 16%, transparent)`, color: targetColor }}
          >
            {target.icon}
            <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full ring-2 ring-white dark:ring-zinc-900" style={{ background: targetColor }} />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[12px] font-semibold tracking-[-0.01em] text-zinc-900 dark:text-zinc-100">
              {target.label}
            </span>
            {target.meta && (
              <span className="block truncate font-mono text-[9.5px] tabular-nums text-zinc-500">{target.meta}</span>
            )}
          </span>
        </motion.button>
      </div>
    </div>
  );
}
