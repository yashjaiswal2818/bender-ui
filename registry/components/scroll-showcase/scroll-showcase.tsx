"use client";

import React, { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";

export type ShowcaseCallout = {
  /** Short bold label, e.g. "Live cursors". */
  label: string;
  /** One line under the label. */
  detail?: string;
  /** Icon shown in the callout's badge. */
  icon?: ReactNode;
  /** Horizontal anchor over the screen, 0–100 (%). */
  x: number;
  /** Vertical anchor over the screen, 0–100 (%). */
  y: number;
  /** Which side of the anchor the card sits on. Default "right". */
  side?: "left" | "right";
};

export interface ScrollShowcaseProps {
  /** Small line above the title. */
  eyebrow?: ReactNode;
  /** Headline. Wrap a phrase in <em> to tint it with the accent. */
  title: ReactNode;
  /** Supporting sentence under the headline. */
  description?: ReactNode;
  /** The product screen shown inside the window frame. */
  children: ReactNode;
  /** Address shown in the window's URL bar. Set to null to hide the bar. */
  url?: string | null;
  /** Feature callouts pinned over the screen; they appear one by one near the end of the scroll. */
  callouts?: ShowcaseCallout[];
  /** Scrollable ancestor to track. Defaults to the page. */
  container?: RefObject<HTMLElement | null>;
  /** Height of the pinned viewport. Default "100vh"; use a pixel value inside a scrolling panel. */
  viewportHeight?: string;
  /** Total scroll distance of the section. Default "240vh". */
  length?: string;
  /** Width of the window frame once it is flat, as a CSS length. Default "min(1080px, 92%)". */
  frameWidth?: string;
  /** Aspect ratio of the screen area. Default 16 / 10. */
  aspect?: number;
  /** Accent colour for the glow, tinted title and callout badges. */
  accent?: string;
  className?: string;
}

function Callout({
  c,
  index,
  total,
  progress,
}: {
  c: ShowcaseCallout;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const start = 0.62 + (index / Math.max(total, 1)) * 0.22;
  const opacity = useTransform(progress, [start, start + 0.06], [0, 1]);
  const y = useTransform(progress, [start, start + 0.08], [10, 0]);
  const scale = useTransform(progress, [start, start + 0.08], [0.94, 1]);
  const left = c.side === "left";
  return (
    <motion.div
      style={{ left: `${c.x}%`, top: `${c.y}%`, opacity }}
      className="pointer-events-none absolute z-20"
    >
      <span className="absolute -left-[5px] -top-[5px] block h-[10px] w-[10px] rounded-full bg-[var(--accent)] shadow-[0_0_0_4px_color-mix(in_oklab,var(--accent)_22%,transparent)]" />
      <motion.div
        style={{ y, scale }}
        className={cn(
          "absolute top-1/2 flex w-max max-w-[220px] -translate-y-1/2 items-center gap-2.5 rounded-xl bg-white py-2 pl-2 pr-3.5 shadow-[0_1px_0_rgba(255,255,255,0.6)_inset,0_0_0_1px_rgba(28,25,23,0.08),0_12px_32px_-12px_rgba(28,25,23,0.35)] backdrop-blur-md dark:bg-stone-900 dark:shadow-[0_1px_0_rgba(255,255,255,0.06)_inset,0_0_0_1px_rgba(255,255,255,0.09),0_12px_32px_-12px_rgba(0,0,0,0.7)]",
          left ? "right-4 origin-right" : "left-4 origin-left",
        )}
      >
        {c.icon && (
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[color-mix(in_oklab,var(--accent)_14%,transparent)] text-[var(--accent)] [&_svg]:h-3.5 [&_svg]:w-3.5">
            {c.icon}
          </span>
        )}
        <span className="min-w-0">
          <span className="block text-[12.5px] font-semibold leading-tight text-stone-900 dark:text-stone-100">{c.label}</span>
          {c.detail && <span className="mt-0.5 block text-[11.5px] leading-snug text-stone-500 dark:text-stone-400">{c.detail}</span>}
        </span>
      </motion.div>
    </motion.div>
  );
}

/**
 * A product reveal for landing pages. The section pins while you scroll: the headline
 * fades up and away while a window frame holding your product screen tips forward from
 * a tilted, receding pose, settles flat, and finally widens toward the edges as feature
 * callouts appear over it one by one.
 */
export function ScrollShowcase({
  eyebrow,
  title,
  description,
  children,
  url = "app.example.com",
  callouts = [],
  container,
  viewportHeight = "100vh",
  length = "240vh",
  frameWidth = "min(1080px, 92%)",
  aspect = 16 / 10,
  accent = "#0e7490",
  className,
}: ScrollShowcaseProps) {
  const ref = useRef<HTMLElement>(null);
  const prefersReduced = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const reduce = mounted && prefersReduced;
  const { scrollYProgress } = useScroll({ target: ref, container, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 260, damping: 40, mass: 0.4, restDelta: 0.0005 });

  const titleOpacity = useTransform(p, [0.04, 0.3], [1, 0]);
  const titleY = useTransform(p, [0, 0.3], [0, -48]);
  const titleBlur = useTransform(p, [0.05, 0.3], ["blur(0px)", "blur(8px)"]);

  const rotateX = useTransform(p, [0, 0.5], [26, 0]);
  const scale = useTransform(p, [0, 0.5, 0.82], [0.8, 1, 1.035]);
  const frameY = useTransform(p, [0, 0.5], ["52%", "0%"]);
  const radius = useTransform(p, [0.5, 0.82], [18, 12]);
  const glowOpacity = useTransform(p, [0.1, 0.5, 1], [0.35, 0.9, 0.6]);
  const shadeOpacity = useTransform(p, [0, 0.45], [0.55, 0]);

  const vars = { "--accent": accent } as React.CSSProperties;

  const heading = (
    <div className="mx-auto max-w-[680px] px-6 text-center">
      {eyebrow && (
        <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1 text-[11.5px] font-medium text-stone-600 ring-1 ring-stone-900/[0.07] backdrop-blur dark:bg-white/[0.05] dark:text-stone-300 dark:ring-white/10">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          {eyebrow}
        </p>
      )}
      <h2 className="text-balance text-[clamp(28px,4.4vw,52px)] font-semibold leading-[1.04] tracking-[-0.035em] text-stone-900 dark:text-stone-50 [&_em]:not-italic [&_em]:text-[var(--accent)]">
        {title}
      </h2>
      {description && (
        <p className="mx-auto mt-4 max-w-[520px] text-pretty text-[15px] leading-relaxed text-stone-500 dark:text-stone-400">{description}</p>
      )}
    </div>
  );

  const frame = (
    <div className="relative overflow-hidden bg-white shadow-[0_0_0_1px_rgba(28,25,23,0.09),0_2px_4px_rgba(28,25,23,0.04),0_40px_100px_-30px_rgba(28,25,23,0.45)] dark:bg-stone-950 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1),0_40px_100px_-30px_rgba(0,0,0,0.9)]" style={{ borderRadius: "inherit" }}>
      {url !== null && (
        <div className="relative flex h-9 items-center border-b border-stone-900/[0.07] bg-stone-50 px-3.5 dark:border-white/[0.07] dark:bg-stone-900">
          <span className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/90" />
          </span>
          <span className="absolute left-1/2 flex h-[22px] w-[min(320px,46%)] -translate-x-1/2 items-center justify-center gap-1.5 rounded-md bg-stone-900/[0.045] text-[11px] text-stone-500 dark:bg-white/[0.06] dark:text-stone-400">
            <Lock className="h-2.5 w-2.5" />
            <span className="truncate">{url}</span>
          </span>
        </div>
      )}
      <div className="relative w-full overflow-hidden" style={{ aspectRatio: aspect }}>
        {children}
      </div>
    </div>
  );

  if (reduce) {
    return (
      <section ref={ref} style={vars} className={cn("relative py-20", className)}>
        {heading}
        <div className="relative mx-auto mt-12 rounded-[14px]" style={{ width: frameWidth }}>
          {frame}
        </div>
      </section>
    );
  }

  return (
    <section ref={ref} style={{ ...vars, height: length }} className={cn("relative", className)}>
      <div className="sticky top-0 flex flex-col items-center overflow-hidden" style={{ height: viewportHeight }}>
        <motion.div
          aria-hidden
          style={{ opacity: glowOpacity }}
          className="pointer-events-none absolute left-1/2 top-[55%] h-[70%] w-[80%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--accent)_30%,transparent),transparent)] blur-2xl"
        />
        <motion.div style={{ opacity: titleOpacity, y: titleY, filter: titleBlur }} className="relative pt-[8%]">
          {heading}
        </motion.div>

        <div className="absolute inset-x-0 bottom-0 top-0 flex items-center justify-center [perspective:1400px]">
          <motion.div
            style={{ width: frameWidth, rotateX, scale, y: frameY, borderRadius: radius, transformOrigin: "50% 0%" }}
            className="relative will-change-transform"
          >
            {frame}
            <motion.div
              aria-hidden
              style={{ opacity: shadeOpacity, borderRadius: "inherit" }}
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-stone-900/40 dark:to-black/60"
            />
            {callouts.map((c, i) => (
              <Callout key={c.label} c={c} index={i} total={callouts.length} progress={p} />
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
}
