"use client";

import React, { useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  MotionConfig,
  useReducedMotion,
  type Transition,
  type Variant,
} from "motion/react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MorphingDialogContextType {
  isOpen: boolean;
  setIsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  uniqueId: string;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

const MorphingDialogContext = React.createContext<MorphingDialogContextType | null>(null);

function useMorphingDialog() {
  const context = useContext(MorphingDialogContext);
  if (!context) throw new Error("useMorphingDialog must be used within a MorphingDialog");
  return context;
}

export interface MorphingDialogProps {
  children: React.ReactNode;
  transition?: Transition;
}

export function MorphingDialog({
  children,
  transition = { type: "spring", bounce: 0.12, visualDuration: 0.42 },
}: MorphingDialogProps) {
  const reduce = Boolean(useReducedMotion());
  const [isOpen, setIsOpen] = useState(false);
  const uniqueId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const value = useMemo(() => ({ isOpen, setIsOpen, uniqueId, triggerRef }), [isOpen, uniqueId]);

  return (
    <MorphingDialogContext.Provider value={value}>
      <MotionConfig transition={reduce ? { duration: 0.15 } : transition}>{children}</MotionConfig>
    </MorphingDialogContext.Provider>
  );
}

export interface MorphingDialogTriggerProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function MorphingDialogTrigger({ children, className, style }: MorphingDialogTriggerProps) {
  const { setIsOpen, isOpen, uniqueId, triggerRef } = useMorphingDialog();
  const reduce = Boolean(useReducedMotion());
  const toggle = useCallback(() => setIsOpen((v) => !v), [setIsOpen]);

  return (
    <motion.button
      ref={triggerRef}
      type="button"
      layoutId={`dialog-${uniqueId}`}
      className={cn("group relative cursor-pointer text-left", className)}
      onClick={toggle}
      style={style}
      whileHover={reduce ? undefined : { y: -3 }}
      whileTap={reduce ? undefined : { scale: 0.985 }}
      aria-haspopup="dialog"
      aria-expanded={isOpen}
      aria-controls={`morphing-dialog-content-${uniqueId}`}
    >
      {children}
    </motion.button>
  );
}

export interface MorphingDialogContainerProps {
  children: React.ReactNode;
}

export function MorphingDialogContainer({ children }: MorphingDialogContainerProps) {
  const { isOpen, uniqueId } = useMorphingDialog();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  // Lock page scroll while open, without layout shift from the scrollbar.
  useEffect(() => {
    if (!isOpen) return;
    const { overflow, paddingRight } = document.body.style;
    const gap = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (gap > 0) document.body.style.paddingRight = `${gap}px`;
    return () => {
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
    };
  }, [isOpen]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence initial={false} mode="sync">
      {isOpen && (
        <>
          <motion.div
            key={`backdrop-${uniqueId}`}
            className="fixed inset-0 z-40 h-full w-full bg-zinc-950/70 backdrop-blur-md backdrop-saturate-150"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } }}
            exit={{ opacity: 0, transition: { duration: 0.22, ease: [0.4, 0, 1, 1] } }}
          />
          <div key={`stage-${uniqueId}`} className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {children}
          </div>
        </>
      )}
    </AnimatePresence>,
    document.body
  );
}

export interface MorphingDialogContentProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export function MorphingDialogContent({ children, className, style }: MorphingDialogContentProps) {
  const { setIsOpen, isOpen, uniqueId, triggerRef } = useMorphingDialog();
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const trigger = triggerRef.current;

    // Move focus inside once the morph has started.
    const focusTimer = window.setTimeout(() => {
      const first = containerRef.current?.querySelector<HTMLElement>(FOCUSABLE);
      (first ?? containerRef.current)?.focus({ preventScroll: true });
    }, 60);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        return;
      }
      if (e.key !== "Tab" || !containerRef.current) return;
      const nodes = Array.from(containerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
      trigger?.focus({ preventScroll: true });
    };
  }, [isOpen, setIsOpen, triggerRef]);

  return (
    <motion.div
      ref={containerRef}
      id={`morphing-dialog-content-${uniqueId}`}
      layoutId={`dialog-${uniqueId}`}
      tabIndex={-1}
      className={cn("relative overflow-hidden outline-none", className)}
      style={style}
      role="dialog"
      aria-modal="true"
      aria-labelledby={`morphing-dialog-title-${uniqueId}`}
      aria-describedby={`morphing-dialog-desc-${uniqueId}`}
    >
      {children}
    </motion.div>
  );
}

/** Shared media slot: place one in the trigger and one in the content to morph the artwork between them. */
export function MorphingDialogImage({ children, className }: { children: React.ReactNode; className?: string }) {
  const { uniqueId } = useMorphingDialog();
  return (
    <motion.div layoutId={`dialog-img-${uniqueId}`} className={cn("relative overflow-hidden", className)}>
      {children}
    </motion.div>
  );
}

export function MorphingDialogTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  const { uniqueId } = useMorphingDialog();
  return (
    <motion.div
      layoutId={`dialog-title-${uniqueId}`}
      id={`morphing-dialog-title-${uniqueId}`}
      className={className}
      layout="position"
    >
      {children}
    </motion.div>
  );
}

export function MorphingDialogSubtitle({ children, className }: { children: React.ReactNode; className?: string }) {
  const { uniqueId } = useMorphingDialog();
  return (
    <motion.div layoutId={`dialog-subtitle-${uniqueId}`} className={className} layout="position">
      {children}
    </motion.div>
  );
}

export function MorphingDialogDescription({
  children,
  className,
  variants,
}: {
  children: React.ReactNode;
  className?: string;
  variants?: { initial: Variant; animate: Variant; exit: Variant };
}) {
  const { uniqueId } = useMorphingDialog();
  const reduce = Boolean(useReducedMotion());
  const items = React.Children.toArray(children);

  const itemVariants = variants ?? {
    initial: reduce ? { opacity: 0 } : { opacity: 0, y: 14, filter: "blur(6px)" },
    animate: reduce
      ? { opacity: 1 }
      : { opacity: 1, y: 0, filter: "blur(0px)", transition: { type: "spring", bounce: 0.15, visualDuration: 0.5 } },
    exit: { opacity: 0, y: reduce ? 0 : 6, filter: "blur(4px)", transition: { duration: 0.12 } },
  };

  // Children cascade in one after another once the container has morphed.
  return (
    <motion.div
      id={`morphing-dialog-desc-${uniqueId}`}
      initial="initial"
      animate="animate"
      exit="exit"
      variants={{
        initial: {},
        animate: { transition: { staggerChildren: reduce ? 0 : 0.06, delayChildren: reduce ? 0 : 0.12 } },
        exit: {},
      }}
      className={className}
    >
      {items.map((child, i) => (
        <motion.div key={i} variants={itemVariants}>
          {child}
        </motion.div>
      ))}
    </motion.div>
  );
}

export function MorphingDialogClose({ className, children }: { className?: string; children?: React.ReactNode }) {
  const { setIsOpen, uniqueId } = useMorphingDialog();
  const reduce = Boolean(useReducedMotion());
  return (
    <motion.button
      key={`dialog-close-${uniqueId}`}
      type="button"
      aria-label="Close dialog"
      onClick={() => setIsOpen(false)}
      initial={{ opacity: 0, scale: reduce ? 1 : 0.6 }}
      animate={{ opacity: 1, scale: 1, transition: { type: "spring", bounce: 0.4, visualDuration: 0.35, delay: reduce ? 0 : 0.18 } }}
      exit={{ opacity: 0, scale: reduce ? 1 : 0.6, transition: { duration: 0.1 } }}
      whileTap={reduce ? undefined : { scale: 0.9 }}
      className={cn(
        "absolute right-4 top-4 z-10 grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-black/40 text-zinc-300 ring-1 ring-inset ring-white/15 backdrop-blur-md transition-colors hover:bg-black/60 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-300",
        className
      )}
    >
      {children ?? <X className="h-4 w-4" />}
    </motion.button>
  );
}
