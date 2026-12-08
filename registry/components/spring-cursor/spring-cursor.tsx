"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
  type SpringOptions,
  type Transition,
  type Variant,
} from "motion/react";
import { cn } from "@/lib/utils";

/** What the cursor is currently over, read from the nearest `data-cursor` attribute. */
export interface SpringCursorTarget {
  /** Value of the nearest `data-cursor` attribute, or null over plain surface */
  kind: string | null;
  /** Value of the nearest `data-cursor-label` attribute, if any */
  label: string | null;
}

export interface SpringCursorProps {
  /**
   * Custom cursor content. Pass a function to morph the cursor based on the
   * hovered element's `data-cursor` / `data-cursor-label` attributes.
   */
  children: React.ReactNode | ((target: SpringCursorTarget) => React.ReactNode);
  /** Additional CSS classes */
  className?: string;
  /** Spring physics for cursor following */
  springConfig?: SpringOptions;
  /** Scope visibility & hidden native pointer strictly to the parent element */
  attachToParent?: boolean;
  /** Enter/exit transition */
  transition?: Transition;
  /** Enter/exit animation variants */
  variants?: {
    initial: Variant;
    animate: Variant;
    exit: Variant;
  };
  /** Stretch and lean the cursor in the direction of travel */
  stretch?: boolean;
  /** Optional callback fired on pointer move */
  onPositionChange?: (x: number, y: number) => void;
}

const EMPTY_TARGET: SpringCursorTarget = { kind: null, label: null };

export function SpringCursor({
  children,
  className,
  springConfig = { stiffness: 380, damping: 30, mass: 0.5 },
  attachToParent = true,
  variants = {
    initial: { scale: 0.3, opacity: 0, filter: "blur(6px)" },
    animate: { scale: 1, opacity: 1, filter: "blur(0px)" },
    exit: { scale: 0.3, opacity: 0, filter: "blur(6px)" },
  },
  transition = { type: "spring", bounce: 0.3, visualDuration: 0.32 },
  stretch = true,
  onPositionChange,
}: SpringCursorProps) {
  const reduce = Boolean(useReducedMotion());
  const cursorX = useMotionValue(0);
  const cursorY = useMotionValue(0);
  const cursorRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(!attachToParent);
  const [target, setTarget] = useState<SpringCursorTarget>(EMPTY_TARGET);
  const targetRef = useRef<SpringCursorTarget>(EMPTY_TARGET);

  const springX = useSpring(cursorX, reduce ? { stiffness: 2000, damping: 100 } : springConfig);
  const springY = useSpring(cursorY, reduce ? { stiffness: 2000, damping: 100 } : springConfig);

  // Velocity-driven stretch: the pill leans and elongates along its travel.
  const vx = useVelocity(springX);
  const vy = useVelocity(springY);
  const speed = useTransform(() => Math.min(Math.hypot(vx.get(), vy.get()) / 2600, 1));
  const stretchSpring = useSpring(speed, { stiffness: 500, damping: 40 });
  const scaleX = useTransform(stretchSpring, [0, 1], [1, 1.16]);
  const scaleY = useTransform(stretchSpring, [0, 1], [1, 0.9]);
  const rotate = useTransform(() => {
    const x = vx.get();
    const y = vy.get();
    if (Math.hypot(x, y) < 40) return 0;
    const deg = (Math.atan2(y, x) * 180) / Math.PI;
    // Keep the label readable: fold angles into [-90, 90].
    const folded = deg > 90 ? deg - 180 : deg < -90 ? deg + 180 : deg;
    return folded * 0.12;
  });
  const rotateSpring = useSpring(rotate, { stiffness: 300, damping: 30 });

  useEffect(() => {
    const updatePosition = (e: MouseEvent) => {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
      onPositionChange?.(e.clientX, e.clientY);

      const el = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-cursor]") : null;
      const parent = cursorRef.current?.parentElement;
      const scoped = el && (!attachToParent || (parent && parent.contains(el)));
      const kind = scoped ? el.dataset.cursor ?? null : null;
      const label = scoped ? el.dataset.cursorLabel ?? null : null;
      const prev = targetRef.current;
      if (prev.kind !== kind || prev.label !== label) {
        targetRef.current = { kind, label };
        setTarget(targetRef.current);
      }
    };

    document.addEventListener("mousemove", updatePosition);
    return () => {
      document.removeEventListener("mousemove", updatePosition);
    };
  }, [cursorX, cursorY, onPositionChange, attachToParent]);

  useEffect(() => {
    if (!attachToParent || !cursorRef.current) return;
    const parent = cursorRef.current.parentElement;
    if (!parent) return;

    const onEnter = (e: MouseEvent) => {
      // Jump instead of sweeping in from the last known position.
      springX.jump(e.clientX);
      springY.jump(e.clientY);
      parent.style.cursor = "none";
      setIsVisible(true);
    };
    const onLeave = () => {
      parent.style.cursor = "";
      setIsVisible(false);
      targetRef.current = EMPTY_TARGET;
      setTarget(EMPTY_TARGET);
    };

    parent.addEventListener("mouseenter", onEnter);
    parent.addEventListener("mouseleave", onLeave);
    return () => {
      parent.style.cursor = "";
      parent.removeEventListener("mouseenter", onEnter);
      parent.removeEventListener("mouseleave", onLeave);
    };
  }, [attachToParent, springX, springY]);

  const useStretch = stretch && !reduce;

  return (
    <motion.div
      ref={cursorRef}
      aria-hidden="true"
      className={cn("pointer-events-none fixed top-0 left-0 z-50", className)}
      style={{
        x: springX,
        y: springY,
        translateX: "-50%",
        translateY: "-50%",
      }}
    >
      <AnimatePresence>
        {isVisible && (
          <motion.div
            initial="initial"
            animate="animate"
            exit="exit"
            variants={variants}
            transition={reduce ? { duration: 0.12 } : transition}
          >
            <motion.div
              style={
                useStretch
                  ? { scaleX, scaleY, rotate: rotateSpring, transformOrigin: "50% 50%" }
                  : undefined
              }
            >
              {typeof children === "function" ? children(target) : children}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
