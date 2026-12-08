"use client";

import React, { useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";

export interface LogoMarqueeItem {
  /** Unique logo identifier */
  id: string;
  /** Accessible brand name */
  name: string;
  /** Optional custom mark / SVG icon */
  icon?: ReactNode;
}

export interface LogoMarqueeProps {
  /** Brands to display in the scrolling rail */
  items: LogoMarqueeItem[];
  /** Optional heading above the strip */
  heading?: string;
  /** Full loop duration in seconds */
  durationSeconds?: number;
  /** Pause motion while pointer hovers the rail */
  pauseOnHover?: boolean;
  /** Reverse scroll direction */
  reverse?: boolean;
  /** Show a subtle pause/play toggle button for accessibility */
  showPauseControl?: boolean;
  /** Additional CSS classes */
  className?: string;
}

export function LogoMarquee({
  items,
  heading,
  durationSeconds = 26,
  pauseOnHover = true,
  reverse = false,
  showPauseControl = true,
  className,
}: LogoMarqueeProps) {
  const [paused, setPaused] = useState(false);

  return (
    <section
      aria-label={heading ?? "Trusted teams"}
      className={cn("w-full max-w-[640px]", className)}
    >
      <style>{`
        @keyframes bender-marquee {
          from { transform: translate3d(0, 0, 0); }
          to { transform: translate3d(-50%, 0, 0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .bender-marquee-track { animation: none !important; }
        }
      `}</style>

      {(heading || showPauseControl) && (
        <div className="mb-4 flex items-center justify-between gap-3 px-1">
          {heading ? (
            <p className="text-[12.5px] font-medium tracking-[-0.01em] text-zinc-500 dark:text-zinc-400">
              {heading}
            </p>
          ) : (
            <span />
          )}

          {showPauseControl && (
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Play logo marquee" : "Pause logo marquee"}
              className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-lg border border-zinc-200/80 bg-zinc-50 px-2 text-[11.5px] font-medium text-zinc-500 transition-colors hover:text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              {paused ? (
                <>
                  <Play className="h-3 w-3" />
                  Play
                </>
              ) : (
                <>
                  <Pause className="h-3 w-3" />
                  Pause
                </>
              )}
            </button>
          )}
        </div>
      )}

      <div
        className={cn(
          "group relative overflow-hidden rounded-2xl border border-zinc-200/90 bg-white py-5 [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)] dark:border-white/10 dark:bg-zinc-900/90"
        )}
      >
        <div
          style={{
            animation: `bender-marquee ${durationSeconds}s linear infinite`,
            animationDirection: reverse ? "reverse" : "normal",
            animationPlayState: paused ? "paused" : undefined,
          }}
          className={cn(
            "bender-marquee-track flex w-max items-center",
            pauseOnHover && "group-hover:[animation-play-state:paused]"
          )}
        >
          {[0, 1].map((dup) => (
            <ul
              key={dup}
              aria-hidden={dup === 1 || undefined}
              className="flex shrink-0 items-center gap-8 pr-8"
            >
              {items.map((item) => (
                <li
                  key={`${dup}-${item.id}`}
                  className="inline-flex items-center gap-2 text-[14.5px] font-semibold tracking-[-0.02em] text-zinc-400 transition-colors duration-200 hover:text-zinc-950 dark:text-zinc-500 dark:hover:text-white"
                >
                  {item.icon && (
                    <span className="shrink-0 opacity-85">{item.icon}</span>
                  )}
                  <span className="whitespace-nowrap">{item.name}</span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
