"use client";

import React, { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TourStep {
  /** The element to spotlight: a CSS selector such as `[data-tour="search"]`, or a function that returns it. Leave it out for a centred step with no spotlight, like a welcome or a finish. */
  target?: string | (() => HTMLElement | null);
  /** Short heading */
  title: string;
  /** The explanation */
  body: React.ReactNode;
  /** Which side of the target the card sits on. `"auto"` picks the first side with room: below, above, right, then left. */
  side?: "auto" | "top" | "bottom" | "left" | "right";
  /** Space between the target and the edge of the spotlight, in px */
  padding?: number;
  /** Corner radius of the spotlight in px. By default it copies the target's own radius. */
  radius?: number;
}

export interface TourLabels {
  next?: string;
  back?: string;
  finish?: string;
  close?: string;
}

export interface ProductTourProps {
  /** The stops, in order */
  steps: TourStep[];
  /** Whether the tour is showing */
  open: boolean;
  /** Called with `false` when the tour is closed, finished or skipped */
  onOpenChange: (open: boolean) => void;
  /** The step shown, when you control it yourself */
  step?: number;
  /** The step the tour starts on when you do not control it */
  defaultStep?: number;
  /** Called when the step changes */
  onStepChange?: (index: number) => void;
  /** Called when the last step's button is pressed (the tour also closes) */
  onFinish?: () => void;
  /** Close the tour when the dimmed backdrop is clicked */
  closeOnBackdropClick?: boolean;
  /** Button and close labels, for other languages */
  labels?: TourLabels;
  /** Classes for the overlay root. The tour renders in `document.body`, so put `dark` here for the dark card. */
  className?: string;
}

type Rect = { x: number; y: number; w: number; h: number; r: number };
type Side = "top" | "bottom" | "left" | "right";

const CARD_W = 336;
const GAP = 14; // card to spotlight
const MARGIN = 12; // card to viewport edge
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

function resolve(target: TourStep["target"]): HTMLElement | null {
  if (!target) return null;
  if (typeof target === "function") return target();
  try {
    return document.querySelector<HTMLElement>(target);
  } catch {
    return null;
  }
}

const sameRect = (a: Rect | null, b: Rect | null) =>
  a === b || (!!a && !!b && Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5 && Math.abs(a.w - b.w) < 0.5 && Math.abs(a.h - b.h) < 0.5 && Math.abs(a.r - b.r) < 0.5);

/** Where the card goes, and which way its little arrow points. */
function place(rect: Rect | null, card: { w: number; h: number }, vw: number, vh: number, want: TourStep["side"]) {
  if (!rect) return { x: (vw - card.w) / 2, y: (vh - card.h) / 2, side: null as Side | null, arrow: 0 };
  const room = {
    top: rect.y - MARGIN,
    bottom: vh - (rect.y + rect.h) - MARGIN,
    left: rect.x - MARGIN,
    right: vw - (rect.x + rect.w) - MARGIN,
  };
  const fits: Record<Side, boolean> = {
    top: room.top >= card.h + GAP,
    bottom: room.bottom >= card.h + GAP,
    left: room.left >= card.w + GAP,
    right: room.right >= card.w + GAP,
  };
  const order: Side[] = ["bottom", "top", "right", "left"];
  const side: Side =
    want && want !== "auto" && fits[want]
      ? want
      : order.find((s) => fits[s]) ?? order.reduce((best, s) => (room[s] > room[best] ? s : best), "bottom" as Side);
  let x: number;
  let y: number;
  if (side === "bottom" || side === "top") {
    x = clamp(rect.x + rect.w / 2 - card.w / 2, MARGIN, Math.max(MARGIN, vw - card.w - MARGIN));
    y = side === "bottom" ? rect.y + rect.h + GAP : rect.y - card.h - GAP;
  } else {
    y = clamp(rect.y + rect.h / 2 - card.h / 2, MARGIN, Math.max(MARGIN, vh - card.h - MARGIN));
    x = side === "right" ? rect.x + rect.w + GAP : rect.x - card.w - GAP;
  }
  y = clamp(y, MARGIN, Math.max(MARGIN, vh - card.h - MARGIN));
  x = clamp(x, MARGIN, Math.max(MARGIN, vw - card.w - MARGIN));
  const arrow =
    side === "bottom" || side === "top"
      ? clamp(rect.x + rect.w / 2 - x, 24, card.w - 24)
      : clamp(rect.y + rect.h / 2 - y, 24, card.h - 24);
  return { x, y, side, arrow };
}

export function ProductTour({
  steps,
  open,
  onOpenChange,
  step: stepProp,
  defaultStep = 0,
  onStepChange,
  onFinish,
  closeOnBackdropClick = false,
  labels,
  className,
}: ProductTourProps) {
  const [mounted, setMounted] = useState(false);
  const [inner, setInner] = useState(defaultStep);
  useEffect(() => setMounted(true), []);

  const controlled = stepProp !== undefined;
  const index = clamp(controlled ? stepProp : inner, 0, Math.max(0, steps.length - 1));

  // each time the tour opens it starts from the beginning (or from defaultStep)
  const wasOpen = useRef(open);
  useEffect(() => {
    if (open && !wasOpen.current && !controlled) setInner(defaultStep);
    wasOpen.current = open;
  }, [open, controlled, defaultStep]);

  const go = (next: number) => {
    const n = clamp(next, 0, steps.length - 1);
    if (!controlled) setInner(n);
    onStepChange?.(n);
  };
  const close = () => onOpenChange(false);
  const advance = () => {
    if (index >= steps.length - 1) {
      onFinish?.();
      close();
    } else go(index + 1);
  };

  if (!mounted || steps.length === 0) return null;
  return createPortal(
    <AnimatePresence>
      {open ? (
        <TourLayer
          key="tour"
          steps={steps}
          index={index}
          labels={labels}
          onBack={() => go(index - 1)}
          onNext={advance}
          onClose={close}
          closeOnBackdropClick={closeOnBackdropClick}
          className={className}
        />
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

function TourLayer({
  steps,
  index,
  labels,
  onBack,
  onNext,
  onClose,
  closeOnBackdropClick,
  className,
}: {
  steps: TourStep[];
  index: number;
  labels?: TourLabels;
  onBack: () => void;
  onNext: () => void;
  onClose: () => void;
  closeOnBackdropClick: boolean;
  className?: string;
}) {
  const reduce = Boolean(useReducedMotion());
  const titleId = useId();
  const bodyId = useId();
  const step = steps[index];
  const count = steps.length;
  const last = index === count - 1;
  const text = { next: "Next", back: "Back", finish: "Done", close: "Close tour", ...labels };

  const [rect, setRect] = useState<Rect | null>(null);
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  const [ready, setReady] = useState(false);
  const [glide, setGlide] = useState(false);
  const [card, setCard] = useState({ w: CARD_W, h: 200 });
  const cardRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const stepRef = useRef(step);
  stepRef.current = step;
  const firstStep = useRef(true);

  /* Follow the target. One measure per frame also keeps the spotlight on it through scrolling, resizing and layout shifts. */
  useEffect(() => {
    let raf = 0;
    let waited = 0;
    let scrolled = false;
    let first = true;
    if (!firstStep.current) {
      setGlide(true);
    }
    firstStep.current = false;
    const stopGlide = window.setTimeout(() => setGlide(false), 900);

    const loop = () => {
      const s = stepRef.current;
      const el = resolve(s.target);
      // a target that is not on the page yet gets about a second before the step falls back to the centre
      if (s.target && !el && waited < 60) {
        waited++;
        raf = requestAnimationFrame(loop);
        return;
      }
      if (el && !scrolled) {
        scrolled = true;
        const b = el.getBoundingClientRect();
        const m = 96;
        if (b.top < m || b.bottom > window.innerHeight - m) {
          el.scrollIntoView({ block: b.height > window.innerHeight - 2 * m ? "start" : "center", inline: "nearest", behavior: reduce ? "auto" : "smooth" });
        }
      }
      let next: Rect | null = null;
      if (el) {
        const b = el.getBoundingClientRect();
        if (b.width > 0 || b.height > 0) {
          const pad = s.padding ?? 8;
          const w = b.width + pad * 2;
          const h = b.height + pad * 2;
          const own = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
          next = { x: b.left - pad, y: b.top - pad, w, h, r: Math.min(s.radius ?? own + pad, Math.min(w, h) / 2) };
        }
      }
      setRect((prev) => (sameRect(prev, next) ? prev : next));
      setVp((prev) => (prev.w === window.innerWidth && prev.h === window.innerHeight ? prev : { w: window.innerWidth, h: window.innerHeight }));
      if (first) {
        first = false;
        setReady(true);
      }
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(stopGlide);
    };
  }, [index, reduce]);

  /* the card's own size decides where it fits */
  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const read = () => setCard((c) => (c.w === el.offsetWidth && c.h === el.offsetHeight ? c : { w: el.offsetWidth, h: el.offsetHeight }));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ready]);

  /* focus goes to the primary button, and back to where it was when the tour ends */
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    return () => {
      if (before && document.contains(before)) before.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    if (ready) nextRef.current?.focus({ preventScroll: true });
  }, [ready]);

  /* keyboard: arrows step through, Escape leaves, Tab stays inside the card */
  const keys = useRef({ onBack, onNext, onClose, index, last });
  keys.current = { onBack, onNext, onClose, index, last };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = keys.current;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        k.onClose();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (!k.last) k.onNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (k.index > 0) k.onBack();
      } else if (e.key === "Tab") {
        const els = Array.from(cardRef.current?.querySelectorAll<HTMLElement>("button:not([disabled])") ?? []);
        if (els.length === 0) return;
        const at = els.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && at <= 0) {
          e.preventDefault();
          els[els.length - 1].focus();
        } else if (!e.shiftKey && (at === -1 || at === els.length - 1)) {
          e.preventDefault();
          els[0].focus();
        }
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, []);

  const pos = place(rect, card, vp.w, vp.h, step.side);
  const move = glide && !reduce ? { type: "spring" as const, stiffness: 260, damping: 30, mass: 0.9 } : { duration: 0 };
  const sp = rect ?? { x: vp.w / 2, y: vp.h / 2, w: 0, h: 0, r: 0 };

  return (
    <motion.div
      className={cn("fixed inset-0 z-[9999]", className)}
      initial={{ opacity: 0 }}
      animate={{ opacity: ready ? 1 : 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0 : 0.2 }}
    >
      {/* catches clicks so the page behind cannot be used during the tour */}
      <div className="absolute inset-0" onClick={closeOnBackdropClick ? onClose : undefined} aria-hidden />

      {ready ? (
        <>
          <motion.div
            aria-hidden
            className="pointer-events-none absolute left-0 top-0"
            initial={{ x: sp.x, y: sp.y, width: sp.w, height: sp.h, borderRadius: sp.r }}
            animate={{ x: sp.x, y: sp.y, width: sp.w, height: sp.h, borderRadius: sp.r }}
            transition={move}
            style={{ boxShadow: "0 0 0 9999px rgba(9,9,11,0.7)" }}
          >
            <motion.span
              className="absolute inset-0 rounded-[inherit] ring-2 ring-indigo-400/90"
              initial={false}
              animate={{ opacity: rect ? 1 : 0 }}
              transition={{ duration: reduce ? 0 : 0.2 }}
            />
          </motion.div>

          <motion.div
            ref={cardRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={bodyId}
            className="absolute left-0 top-0 w-[336px] max-w-[calc(100vw-24px)] rounded-2xl bg-white p-4 text-zinc-900 shadow-[0_24px_60px_-16px_rgba(0,0,0,0.55)] ring-1 ring-black/5 dark:bg-zinc-900 dark:text-zinc-100 dark:ring-white/10"
            initial={{ x: pos.x, y: pos.y + (reduce ? 0 : 10), opacity: 0, scale: reduce ? 1 : 0.97 }}
            animate={{ x: pos.x, y: pos.y, opacity: 1, scale: 1 }}
            transition={move}
          >
            {pos.side ? (
              <span
                aria-hidden
                className="absolute h-3 w-3 rotate-45 bg-white ring-1 ring-black/5 dark:bg-zinc-900 dark:ring-white/10"
                style={{
                  ...(pos.side === "bottom" ? { top: -6, left: pos.arrow - 6 } : null),
                  ...(pos.side === "top" ? { bottom: -6, left: pos.arrow - 6 } : null),
                  ...(pos.side === "right" ? { left: -6, top: pos.arrow - 6 } : null),
                  ...(pos.side === "left" ? { right: -6, top: pos.arrow - 6 } : null),
                  // a rotated square cut to the half that points at the target
                  clipPath:
                    pos.side === "bottom"
                      ? "polygon(0 0, 100% 0, 0 100%)"
                      : pos.side === "top"
                        ? "polygon(100% 0, 100% 100%, 0 100%)"
                        : pos.side === "right"
                          ? "polygon(0 0, 0 100%, 100% 100%)"
                          : "polygon(0 0, 100% 0, 100% 100%)",
                }}
              />
            ) : null}

            <div className="relative">
              <div className="flex items-start justify-between gap-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] tabular-nums text-indigo-600 dark:text-indigo-300">
                  Step {index + 1} of {count}
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label={text.close}
                  className="-mr-1.5 -mt-1.5 grid h-7 w-7 place-items-center rounded-lg text-zinc-400 outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-800 focus-visible:ring-2 focus-visible:ring-indigo-400/80 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: reduce ? 0 : 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: reduce ? 0 : -6 }}
                  transition={{ duration: reduce ? 0 : 0.16 }}
                >
                  <h2 id={titleId} className="mt-1.5 font-display text-[19px] font-semibold leading-snug tracking-[-0.02em]">
                    {step.title}
                  </h2>
                  <div id={bodyId} className="mt-1.5 text-[13.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {step.body}
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="mt-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5" aria-hidden>
                  {steps.map((_, i) => (
                    <motion.span
                      key={i}
                      className={cn("h-1.5 rounded-full", i === index ? "bg-indigo-500" : i < index ? "bg-indigo-300 dark:bg-indigo-400/50" : "bg-zinc-200 dark:bg-white/15")}
                      animate={{ width: i === index ? 18 : 6 }}
                      transition={{ duration: reduce ? 0 : 0.2 }}
                    />
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  {index > 0 ? (
                    <button
                      type="button"
                      onClick={onBack}
                      className="inline-flex h-8 items-center gap-1 rounded-full px-3 text-[13px] font-medium text-zinc-600 outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-400/80 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      {text.back}
                    </button>
                  ) : null}
                  <button
                    ref={nextRef}
                    type="button"
                    onClick={onNext}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-zinc-900 pl-3.5 pr-3 text-[13px] font-semibold text-white outline-none transition-transform hover:bg-zinc-800 focus-visible:ring-2 focus-visible:ring-indigo-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-white active:scale-[0.97] dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-white dark:focus-visible:ring-offset-zinc-900"
                  >
                    {last ? text.finish : text.next}
                    {last ? <Check className="h-3.5 w-3.5" strokeWidth={2.6} /> : <ArrowRight className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            </div>
            <p className="sr-only" aria-live="polite">{`Step ${index + 1} of ${count}: ${step.title}`}</p>
          </motion.div>
        </>
      ) : null}
    </motion.div>
  );
}
