"use client";

import React, { useRef, type RefObject } from "react";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";

type Offset = NonNullable<Parameters<typeof useScroll>[0]>["offset"];

export interface ScrollRevealTextProps {
  /** The text to reveal, word by word */
  children: string;
  /** Element to render */
  as?: "p" | "h2" | "h3" | "blockquote";
  /** Scrollable ancestor to track instead of the page */
  container?: RefObject<HTMLElement | null>;
  /** When the reveal starts and ends, as motion scroll offsets */
  offset?: Offset;
  /** Opacity of words that haven't been reached yet */
  dimOpacity?: number;
  /** Words to colour with the accent once revealed (case and punctuation ignored) */
  highlight?: string[];
  /** Classes for highlighted words */
  highlightClassName?: string;
  /** Soft blur on words that haven't been reached */
  blur?: boolean;
  /** Additional classes for the text element */
  className?: string;
}

const clean = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}'-]/gu, "");

function Word({
  children,
  progress,
  range,
  dim,
  blur,
  className,
}: {
  children: string;
  progress: MotionValue<number>;
  range: [number, number];
  dim: number;
  blur: boolean;
  className?: string;
}) {
  const opacity = useTransform(progress, range, [dim, 1]);
  const filter = useTransform(progress, range, ["blur(4px)", "blur(0px)"]);
  return (
    <motion.span className={cn("inline-block will-change-[opacity]", className)} style={{ opacity, filter: blur ? filter : undefined }}>
      {children}
    </motion.span>
  );
}

export function ScrollRevealText({
  children,
  as = "p",
  container,
  offset = ["start 0.85", "end 0.5"],
  dimOpacity = 0.16,
  highlight = [],
  highlightClassName = "text-amber-500 dark:text-amber-300",
  blur = true,
  className,
}: ScrollRevealTextProps) {
  const reduce = Boolean(useReducedMotion());
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, container, offset });
  const marks = new Set(highlight.map(clean));
  const words = children.split(/\s+/).filter(Boolean);
  const n = words.length;
  const Tag = motion[as] as typeof motion.p;

  return (
    <Tag
      ref={ref as React.Ref<HTMLParagraphElement>}
      className={cn("font-display text-[28px] font-semibold leading-[1.25] tracking-[-0.03em] text-zinc-900 dark:text-zinc-50", className)}
    >
      {words.map((w, i) => {
        // Each word fades over a window three words wide, so the edge of the reveal is soft.
        const start = i / n;
        const end = Math.min(1, start + 3 / n);
        const accent = marks.has(clean(w)) ? highlightClassName : undefined;
        return (
          <React.Fragment key={i}>
            {reduce ? (
              <span className={accent}>{w}</span>
            ) : (
              <Word progress={scrollYProgress} range={[start, end]} dim={dimOpacity} blur={blur} className={accent}>
                {w}
              </Word>
            )}
            {i < n - 1 ? " " : null}
          </React.Fragment>
        );
      })}
    </Tag>
  );
}
