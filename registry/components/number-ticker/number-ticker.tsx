"use client";

import React, { useMemo } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface NumberTickerProps {
  /** Target numeric value to display and animate toward */
  value: number;
  /** Number of decimal places to display */
  decimals?: number;
  /** Optional prefix string (e.g. "$") */
  prefix?: string;
  /** Optional suffix string (e.g. "%", "+", "k") */
  suffix?: string;
  /** Locale used for grouping separators */
  locale?: string;
  /** Spring stiffness for the rolling digits */
  stiffness?: number;
  /** Spring damping for the rolling digits */
  damping?: number;
  /** Additional CSS classes */
  className?: string;
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

function DigitColumn({
  digit,
  stiffness,
  damping,
  reduce,
}: {
  digit: number;
  stiffness: number;
  damping: number;
  reduce: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      className="relative inline-block h-[1.15em] w-[0.64em] overflow-hidden align-top leading-[1.15em]"
    >
      <motion.span
        initial={false}
        animate={{ y: `${-digit * 10}%` }}
        transition={
          reduce
            ? { duration: 0 }
            : { type: "spring", stiffness, damping, mass: 0.75 }
        }
        className="flex flex-col items-center"
      >
        {DIGITS.map((n) => (
          <span
            key={n}
            className="flex h-[1.15em] items-center justify-center leading-[1.15em]"
          >
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export function NumberTicker({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  locale = "en-US",
  stiffness = 280,
  damping = 28,
  className,
}: NumberTickerProps) {
  const reduce = Boolean(useReducedMotion());

  const formatted = useMemo(() => {
    try {
      return new Intl.NumberFormat(locale, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      }).format(value);
    } catch {
      return value.toFixed(decimals);
    }
  }, [decimals, locale, value]);

  const chars = useMemo(() => formatted.split(""), [formatted]);
  const fullLabel = `${prefix}${formatted}${suffix}`;

  return (
    <span
      aria-label={fullLabel}
      className={cn(
        "inline-flex items-baseline font-mono tabular-nums leading-[1.15em] tracking-[-0.03em]",
        className
      )}
    >
      {prefix && (
        <span aria-hidden="true" className="mr-[0.04em]">
          {prefix}
        </span>
      )}

      {chars.map((ch, idx) => {
        const keyFromRight = chars.length - idx;
        if (ch >= "0" && ch <= "9") {
          return (
            <DigitColumn
              key={`d-${keyFromRight}`}
              digit={Number(ch)}
              stiffness={stiffness}
              damping={damping}
              reduce={reduce}
            />
          );
        }
        return (
          <span
            key={`s-${keyFromRight}-${ch}`}
            aria-hidden="true"
            className="inline-block leading-[1.15em]"
          >
            {ch}
          </span>
        );
      })}

      {suffix && (
        <span aria-hidden="true" className="ml-[0.04em]">
          {suffix}
        </span>
      )}
    </span>
  );
}
