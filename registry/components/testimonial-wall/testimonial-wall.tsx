"use client";

import React, { useEffect, useRef, useState, type ReactNode } from "react";
import { motion, useAnimationFrame, useMotionValue, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface Testimonial {
  /** The quote. Wrap a phrase in <mark> to highlight it. */
  quote: ReactNode;
  /** Person's name */
  name: string;
  /** Role and company */
  role?: string;
  /** Avatar image URL. Falls back to initials. */
  avatar?: string;
}

export interface TestimonialWallProps {
  /** Testimonials, spread across the columns in order */
  items: Testimonial[];
  /** Number of columns on wide screens (fewer on small ones) */
  columns?: 2 | 3 | 4;
  /** Scroll speed in px per second */
  speed?: number;
  /** Height of the wall in px */
  height?: number;
  /** Ease to a stop while the pointer is over a column */
  pauseOnHover?: boolean;
  /** Replace the default card */
  renderCard?: (item: Testimonial) => ReactNode;
  /** Additional classes for the root */
  className?: string;
}

const TONES = [
  "from-rose-300 to-orange-300",
  "from-sky-300 to-indigo-300",
  "from-emerald-300 to-teal-300",
  "from-amber-200 to-yellow-400",
  "from-violet-300 to-fuchsia-300",
];

function initials(name: string) {
  return name
    .split(" ")
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function TestimonialCard({ item }: { item: Testimonial }) {
  const tone = TONES[item.name.length % TONES.length];
  return (
    <figure className="rounded-2xl bg-white p-5 shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.04)] dark:bg-zinc-900/70 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.07),inset_0_1px_0_rgba(255,255,255,0.04)]">
      <blockquote className="text-[14px] leading-relaxed text-zinc-700 dark:text-zinc-300 [&_mark]:rounded-[3px] [&_mark]:bg-amber-200/70 [&_mark]:px-0.5 [&_mark]:text-zinc-900 dark:[&_mark]:bg-amber-300/15 dark:[&_mark]:text-amber-100">
        {item.quote}
      </blockquote>
      <figcaption className="mt-4 flex items-center gap-3">
        {item.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.avatar} alt="" className="h-8 w-8 rounded-full object-cover" />
        ) : (
          <span className={cn("grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br text-[11px] font-bold text-zinc-900/80", tone)}>
            {initials(item.name)}
          </span>
        )}
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-semibold tracking-[-0.01em] text-zinc-900 dark:text-zinc-100">{item.name}</span>
          {item.role && <span className="block truncate text-[12px] text-zinc-500">{item.role}</span>}
        </span>
      </figcaption>
    </figure>
  );
}

function Column({
  items,
  direction,
  speed,
  pauseOnHover,
  running,
  renderCard,
  className,
}: {
  items: Testimonial[];
  direction: 1 | -1;
  speed: number;
  pauseOnHover: boolean;
  running: boolean;
  renderCard: (item: Testimonial) => ReactNode;
  className?: string;
}) {
  const reduce = Boolean(useReducedMotion());
  const setRef = useRef<HTMLDivElement>(null);
  const y = useMotionValue(0);
  const offset = useRef(0);
  const current = useRef(speed);
  const [hovered, setHovered] = useState(false);

  useAnimationFrame((_, delta) => {
    const half = setRef.current?.offsetHeight ?? 0;
    if (!half || reduce) return;
    // Ease the speed toward its target so hovering slows the column instead of freezing it.
    const target = running && !(pauseOnHover && hovered) ? speed : 0;
    current.current += (target - current.current) * Math.min(1, delta / 220);
    if (Math.abs(current.current) < 0.05 && target === 0) return;
    offset.current = (offset.current + (current.current * delta) / 1000) % half;
    y.set(direction === 1 ? -offset.current : offset.current - half);
  });

  return (
    <div
      className={cn("relative min-w-0 flex-1", className)}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
    >
      <motion.div style={{ y: reduce ? 0 : y }} className="flex flex-col">
        <div ref={setRef} className="flex flex-col gap-4 pb-4">
          {items.map((t, i) => (
            <React.Fragment key={i}>{renderCard(t)}</React.Fragment>
          ))}
        </div>
        {/* Second copy for the seamless loop; hidden from assistive tech */}
        {!reduce && (
          <div aria-hidden="true" className="flex flex-col gap-4 pb-4" inert>
            {items.map((t, i) => (
              <React.Fragment key={i}>{renderCard(t)}</React.Fragment>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}

export function TestimonialWall({
  items,
  columns = 3,
  speed = 28,
  height = 560,
  pauseOnHover = true,
  renderCard = (item) => <TestimonialCard item={item} />,
  className,
}: TestimonialWallProps) {
  const reduce = Boolean(useReducedMotion());
  const rootRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  // No work while scrolled away.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const cols: Testimonial[][] = Array.from({ length: columns }, () => []);
  items.forEach((t, i) => cols[i % columns].push(t));

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label="Testimonials"
      className={cn(
        "flex gap-4",
        reduce ? "overflow-y-auto" : "overflow-hidden [mask-image:linear-gradient(to_bottom,transparent,#000_14%,#000_86%,transparent)]",
        className
      )}
      style={{ height }}
    >
      {cols.map((col, i) => (
        <Column
          key={i}
          items={col}
          direction={i % 2 === 0 ? 1 : -1}
          // Neighbouring columns drift at slightly different speeds so the wall never looks like one sheet.
          speed={speed * (1 + ((i * 37) % 3) * 0.12)}
          pauseOnHover={pauseOnHover}
          running={inView}
          renderCard={renderCard}
          className={cn(i === 1 && "hidden sm:block", i >= 2 && "hidden lg:block")}
        />
      ))}
    </div>
  );
}
