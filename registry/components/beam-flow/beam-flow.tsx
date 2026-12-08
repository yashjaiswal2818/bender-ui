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

const SOURCE_PATHS = [
  "M 76 48 C 165 48, 175 110, 260 110",
  "M 76 110 L 260 110",
  "M 76 172 C 165 172, 175 110, 260 110",
] as const;

const OUT_PATH = "M 320 110 L 484 110";

export function BeamFlow({
  sources,
  hub,
  target,
  className,
}: BeamFlowProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  return (
    <div
      role="img"
      aria-label={`${sources.map((s) => s.label).join(", ")} connected via ${hub.label} to ${target.label}`}
      className={cn(
        "relative w-full max-w-[560px] select-none rounded-2xl border border-zinc-200/90 bg-white px-4 py-5 shadow-[0_14px_38px_rgba(0,0,0,0.08)] dark:border-white/10 dark:bg-zinc-900/95 dark:shadow-[0_18px_46px_rgba(0,0,0,0.5)]",
        className
      )}
    >
      <div className="relative mx-auto h-[220px] w-full max-w-[560px]">
        {/* Curved SVG beam rails */}
        <svg
          viewBox="0 0 560 220"
          fill="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            {sources.map((src, i) => {
              const color = src.color ?? "#38bdf8";
              return (
                <linearGradient
                  key={src.id}
                  id={`${uid}-grad-${i}`}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop offset="0%" stopColor={color} stopOpacity="0" />
                  <stop offset="50%" stopColor={color} stopOpacity="1" />
                  <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
              );
            })}
            <linearGradient id={`${uid}-grad-out`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0" />
              <stop offset="50%" stopColor="#34d399" stopOpacity="1" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Static track lines */}
          {SOURCE_PATHS.map((d, i) => {
            const active = hoveredId === sources[i].id || hoveredId === hub.id;
            return (
              <path
                key={`base-${i}`}
                d={d}
                stroke="currentColor"
                strokeWidth={active ? 2 : 1.5}
                className={cn(
                  "transition-colors duration-200",
                  active
                    ? "text-zinc-400 dark:text-zinc-500"
                    : "text-zinc-200 dark:text-white/10"
                )}
              />
            );
          })}

          <path
            d={OUT_PATH}
            stroke="currentColor"
            strokeWidth={hoveredId === target.id || hoveredId === hub.id ? 2 : 1.5}
            className="text-zinc-200 dark:text-white/10"
          />

          {/* Animated glowing signal pulses */}
          {!reduce &&
            SOURCE_PATHS.map((d, i) => (
              <motion.path
                key={`pulse-${i}`}
                d={d}
                stroke={`url(#${uid}-grad-${i})`}
                strokeWidth={hoveredId === sources[i].id ? 3 : 2.25}
                strokeLinecap="round"
                pathLength={1}
                strokeDasharray="0.24 0.76"
                initial={{ strokeDashoffset: 1 }}
                animate={{ strokeDashoffset: -1 }}
                transition={{
                  duration: 2.2 + i * 0.25,
                  repeat: Infinity,
                  ease: "linear",
                  delay: i * 0.45,
                }}
              />
            ))}

          {!reduce && (
            <motion.path
              d={OUT_PATH}
              stroke={`url(#${uid}-grad-out)`}
              strokeWidth={hoveredId === target.id ? 3 : 2.5}
              strokeLinecap="round"
              pathLength={1}
              strokeDasharray="0.3 0.7"
              initial={{ strokeDashoffset: 1 }}
              animate={{ strokeDashoffset: -1 }}
              transition={{
                duration: 1.9,
                repeat: Infinity,
                ease: "linear",
                delay: 0.3,
              }}
            />
          )}
        </svg>

        {/* Left source nodes */}
        {sources.map((src, i) => {
          const topPct = i === 0 ? "21.8%" : i === 1 ? "50%" : "78.2%";
          const active = hoveredId === src.id;
          return (
            <button
              key={src.id}
              type="button"
              onPointerEnter={() => setHoveredId(src.id)}
              onPointerLeave={() => setHoveredId(null)}
              onFocus={() => setHoveredId(src.id)}
              onBlur={() => setHoveredId(null)}
              style={{ top: topPct }}
              className={cn(
                "absolute left-3 flex -translate-y-1/2 cursor-pointer items-center gap-2 rounded-xl border bg-white px-2.5 py-2 text-[12px] font-medium text-zinc-800 shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:bg-zinc-900 dark:text-zinc-200",
                active
                  ? "border-zinc-400 dark:border-white/30"
                  : "border-zinc-200/90 dark:border-white/12"
              )}
            >
              <span className="shrink-0">{src.icon}</span>
              <span className="hidden sm:inline">{src.label}</span>
            </button>
          );
        })}

        {/* Center hub node */}
        <button
          type="button"
          onPointerEnter={() => setHoveredId(hub.id)}
          onPointerLeave={() => setHoveredId(null)}
          onFocus={() => setHoveredId(hub.id)}
          onBlur={() => setHoveredId(null)}
          className="absolute top-1/2 left-1/2 flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center justify-center rounded-2xl border border-zinc-900/20 bg-zinc-950 text-white shadow-[0_10px_28px_rgba(0,0,0,0.35)] transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-white/25 dark:bg-white dark:text-zinc-950"
          aria-label={hub.label}
          title={hub.label}
        >
          {hub.icon}
        </button>

        {/* Right destination node */}
        <button
          type="button"
          onPointerEnter={() => setHoveredId(target.id)}
          onPointerLeave={() => setHoveredId(null)}
          onFocus={() => setHoveredId(target.id)}
          onBlur={() => setHoveredId(null)}
          className={cn(
            "absolute top-1/2 right-3 flex -translate-y-1/2 cursor-pointer items-center gap-2 rounded-xl border bg-white px-3 py-2 text-[12px] font-medium text-zinc-900 shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 dark:bg-zinc-900 dark:text-zinc-100",
            hoveredId === target.id
              ? "border-emerald-400/60"
              : "border-zinc-200/90 dark:border-white/12"
          )}
        >
          <span className="shrink-0 text-emerald-500">{target.icon}</span>
          <span className="hidden sm:inline">{target.label}</span>
        </button>
      </div>
    </div>
  );
}
