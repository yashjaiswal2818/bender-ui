"use client";

import React, { useEffect, useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type FloatingNavbarVariant = "pill" | "bar" | "minimal";

export interface NavbarLink {
  /** Unique link identifier */
  id: string;
  /** Visible link text */
  label: string;
  /** Destination href */
  href?: string;
  /** Optional short badge pill (e.g. "New") */
  badge?: string;
}

export interface FloatingNavbarProps {
  /** Brand wordmark or logo element */
  brand?: ReactNode;
  /** Primary navigation links */
  links: NavbarLink[];
  /** Controlled active link id */
  activeId?: string;
  /** Initial active link id when uncontrolled */
  defaultActiveId?: string;
  /** Called when a navigation link is clicked */
  onNavigate?: (id: string) => void;
  /** Optional secondary action label (e.g. "Sign in") */
  secondaryLabel?: string;
  /** Primary CTA label */
  ctaLabel?: string;
  /** Called when primary CTA is clicked */
  onCtaClick?: () => void;
  /** Layout variation */
  variant?: FloatingNavbarVariant;
  /** Scrolled state: a "bar" condenses into a floating pill */
  scrolled?: boolean;
  /** Additional CSS classes */
  className?: string;
}

const SPRING = { type: "spring", bounce: 0.18, visualDuration: 0.45 } as const;

export function FloatingNavbar({
  brand = "Acme",
  links,
  activeId: controlledActive,
  defaultActiveId,
  onNavigate,
  secondaryLabel = "Log in",
  ctaLabel = "Get started",
  onCtaClick,
  variant = "pill",
  scrolled = false,
  className,
}: FloatingNavbarProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();

  const [internalActive, setInternalActive] = useState(defaultActiveId ?? links[0]?.id ?? "");
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeId = controlledActive ?? internalActive;

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  const handleSelect = (id: string) => {
    setInternalActive(id);
    onNavigate?.(id);
    setMobileOpen(false);
  };

  const isPill = variant === "pill" || (variant === "bar" && scrolled);
  const isMinimal = variant === "minimal";
  const brandInitial = typeof brand === "string" ? brand[0] : "A";

  return (
    <MotionConfig transition={reduce ? { duration: 0 } : SPRING}>
      <div className={cn("relative flex w-full max-w-[680px] justify-center", className)}>
        <motion.header
          layout
          initial={false}
          style={{ borderRadius: isPill ? 999 : isMinimal ? 14 : 18 }}
          className={cn(
            "relative flex items-center justify-between gap-4 text-zinc-900 dark:text-zinc-100",
            isPill
              ? "w-full max-w-[580px] py-1.5 pl-2 pr-1.5"
              : isMinimal
                ? "w-full px-2 py-1.5"
                : "w-full px-4 py-2.5",
            isMinimal
              ? "bg-transparent"
              : "bg-white/80 shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_8px_30px_-8px_rgba(0,0,0,0.12)] backdrop-blur-xl backdrop-saturate-150 dark:bg-zinc-950/75 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_0_0_1px_rgba(255,255,255,0.08),0_16px_40px_-12px_rgba(0,0,0,0.7)]"
          )}
        >
          {/* Brand */}
          <motion.div layout="position" className="flex shrink-0 items-center gap-2 pl-1">
            <span className="grid h-7 w-7 place-items-center rounded-[9px] bg-zinc-900 font-display text-[13px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] dark:bg-zinc-50 dark:text-zinc-950 dark:shadow-[inset_0_-1px_0_rgba(0,0,0,0.15)]">
              {brandInitial}
            </span>
            <span className="font-display text-[14.5px] font-semibold tracking-[-0.02em]">{brand}</span>
          </motion.div>

          {/* Desktop links */}
          <motion.nav
            layout="position"
            aria-label="Primary"
            onPointerLeave={() => setHoveredId(null)}
            className="hidden items-center sm:flex"
          >
            {links.map((link, i) => {
              const active = link.id === activeId;
              const hovered = link.id === hoveredId;
              return (
                <motion.a
                  key={link.id}
                  href={link.href ?? `#${link.id}`}
                  aria-current={active ? "page" : undefined}
                  onPointerEnter={() => setHoveredId(link.id)}
                  onClick={(e) => {
                    if (!link.href || link.href.startsWith("#")) e.preventDefault();
                    handleSelect(link.id);
                  }}
                  initial={reduce ? false : { opacity: 0, y: -6, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  transition={reduce ? { duration: 0 } : { ...SPRING, delay: 0.1 + i * 0.05 }}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-zinc-400",
                    active
                      ? "text-zinc-950 dark:text-white"
                      : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                  )}
                >
                  {hovered && !active && (
                    <motion.span
                      layoutId={`${uid}-nav-hover`}
                      transition={{ type: "spring", bounce: 0.1, visualDuration: 0.25 }}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-full bg-black/[0.04] dark:bg-white/[0.05]"
                    />
                  )}
                  {active && (
                    <motion.span
                      layoutId={`${uid}-nav-active`}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-full bg-black/[0.06] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.04)] dark:bg-white/[0.09] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                    />
                  )}
                  <span className="relative">{link.label}</span>
                  {link.badge && (
                    <span className="relative rounded-full bg-emerald-500/12 px-1.5 font-mono text-[9px] font-semibold uppercase leading-[16px] tracking-wider text-emerald-600 dark:bg-emerald-400/12 dark:text-emerald-300">
                      {link.badge}
                    </span>
                  )}
                </motion.a>
              );
            })}
          </motion.nav>

          {/* Actions */}
          <motion.div layout="position" className="flex shrink-0 items-center gap-1.5">
            <AnimatePresence initial={false} mode="popLayout">
              {!isMinimal && !isPill && secondaryLabel && (
                <motion.button
                  key="secondary"
                  type="button"
                  initial={{ opacity: 0, scale: 0.9, filter: "blur(4px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.9, filter: "blur(4px)", transition: { duration: 0.12 } }}
                  className="hidden cursor-pointer rounded-full px-3 py-1.5 text-[12.5px] font-medium text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white md:inline-block"
                >
                  {secondaryLabel}
                </motion.button>
              )}
            </AnimatePresence>

            {ctaLabel && (
              <motion.button
                type="button"
                onClick={onCtaClick}
                whileTap={reduce ? undefined : { scale: 0.96 }}
                className={cn(
                  "group inline-flex h-8 cursor-pointer items-center gap-1 rounded-full px-3.5 text-[12.5px] font-semibold tracking-[-0.01em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400",
                  isMinimal
                    ? "text-zinc-900 ring-1 ring-inset ring-black/10 hover:bg-black/[0.04] dark:text-zinc-100 dark:ring-white/15 dark:hover:bg-white/[0.06]"
                    : "bg-zinc-900 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.15)] hover:bg-zinc-800 dark:bg-zinc-50 dark:text-zinc-950 dark:shadow-[inset_0_-1px_0_rgba(0,0,0,0.12)] dark:hover:bg-white"
                )}
              >
                <span>{ctaLabel}</span>
                <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-px group-hover:translate-x-px" />
              </motion.button>
            )}

            <button
              type="button"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
              className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-zinc-500 transition-colors hover:bg-black/5 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white sm:hidden"
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={mobileOpen ? "x" : "menu"}
                  initial={{ opacity: 0, rotate: -45, scale: 0.6 }}
                  animate={{ opacity: 1, rotate: 0, scale: 1 }}
                  exit={{ opacity: 0, rotate: 45, scale: 0.6 }}
                >
                  {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                </motion.span>
              </AnimatePresence>
            </button>
          </motion.div>
        </motion.header>

        {/* Mobile disclosure */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.nav
              aria-label="Mobile navigation"
              initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97, filter: "blur(6px)" }}
              animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98, filter: "blur(4px)", transition: { duration: 0.14 } }}
              style={{ transformOrigin: "top center" }}
              className="absolute left-0 right-0 top-full z-30 mt-2 rounded-[20px] bg-white/90 p-1.5 shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_20px_40px_-12px_rgba(0,0,0,0.2)] backdrop-blur-xl dark:bg-zinc-950/90 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_0_0_1px_rgba(255,255,255,0.08),0_20px_40px_-12px_rgba(0,0,0,0.7)] sm:hidden"
            >
              {links.map((link, i) => {
                const active = link.id === activeId;
                return (
                  <motion.a
                    key={link.id}
                    href={link.href ?? `#${link.id}`}
                    aria-current={active ? "page" : undefined}
                    onClick={(e) => {
                      if (!link.href || link.href.startsWith("#")) e.preventDefault();
                      handleSelect(link.id);
                    }}
                    initial={reduce ? false : { opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={reduce ? { duration: 0 } : { ...SPRING, delay: 0.04 + i * 0.04 }}
                    className={cn(
                      "flex items-center justify-between rounded-[14px] px-3 py-2.5 text-[14px] font-medium transition-colors",
                      active
                        ? "bg-black/[0.05] text-zinc-950 dark:bg-white/[0.07] dark:text-white"
                        : "text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                    )}
                  >
                    <span>{link.label}</span>
                    {link.badge && (
                      <span className="rounded-full bg-emerald-500/12 px-1.5 font-mono text-[9.5px] font-semibold uppercase leading-[16px] text-emerald-600 dark:text-emerald-300">
                        {link.badge}
                      </span>
                    )}
                  </motion.a>
                );
              })}
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
