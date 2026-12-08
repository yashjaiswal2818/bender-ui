"use client";

import React, { useId, useMemo } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Transition,
  type Variants,
} from "motion/react";
import { cn } from "@/lib/utils";

export interface TextMorphProps {
  /** Text string to morph character-by-character */
  children: string;
  /** Wrapper element tag */
  as?: React.ElementType;
  /** Additional CSS classes */
  className?: string;
  /** Inline styles */
  style?: React.CSSProperties;
  /** Optional custom enter/exit variants */
  variants?: Variants;
  /** Optional custom spring transition */
  transition?: Transition;
  /** Seconds between each entering character, left to right */
  stagger?: number;
}

const DEFAULT_VARIANTS: Variants = {
  initial: { opacity: 0, y: "0.28em", scale: 0.92, filter: "blur(6px)" },
  animate: { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" },
  exit: {
    opacity: 0,
    y: "-0.22em",
    scale: 0.96,
    filter: "blur(6px)",
    transition: { duration: 0.16, ease: [0.4, 0, 1, 1] },
  },
};

const REDUCED_VARIANTS: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
};

export function TextMorph({
  children,
  as: Component = "p",
  className,
  style,
  variants,
  transition,
  stagger = 0.018,
}: TextMorphProps) {
  const uniqueId = useId();
  const reduce = Boolean(useReducedMotion());

  const characters = useMemo(() => {
    const charCounts: Record<string, number> = {};
    return children.split("").map((char) => {
      const lowerChar = char.toLowerCase();
      charCounts[lowerChar] = (charCounts[lowerChar] || 0) + 1;
      return {
        id: `${uniqueId}-${lowerChar}${charCounts[lowerChar]}`,
        label: char === " " ? " " : char,
      };
    });
  }, [children, uniqueId]);

  const baseTransition: Transition = reduce
    ? { duration: 0.12 }
    : (transition ?? { type: "spring", bounce: 0.18, visualDuration: 0.42 });

  return (
    <Component
      className={cn("whitespace-pre", className)}
      aria-label={children}
      style={style}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {characters.map((character, index) => (
          <motion.span
            key={character.id}
            layoutId={reduce ? undefined : character.id}
            className="inline-block will-change-transform"
            aria-hidden="true"
            initial="initial"
            animate="animate"
            exit="exit"
            variants={variants ?? (reduce ? REDUCED_VARIANTS : DEFAULT_VARIANTS)}
            transition={
              reduce ? baseTransition : { ...baseTransition, delay: index * stagger }
            }
          >
            {character.label}
          </motion.span>
        ))}
      </AnimatePresence>
    </Component>
  );
}
