"use client";

import React, { useEffect, useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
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
  /** Simulate or bind scrolled compact state */
  scrolled?: boolean;
  /** Additional CSS classes */
  className?: string;
}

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

  const [internalActive, setInternalActive] = useState(
    defaultActiveId ?? links[0]?.id ?? ""
  );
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

  return (
    <div className={cn("relative w-full max-w-[660px]", className)}>
      <motion.header
        layout
        transition={
          reduce
            ? { duration: 0.1 }
            : { type: "spring", stiffness: 380, damping: 32, mass: 0.8 }
        }
        className={cn(
          "relative mx-auto flex items-center justify-between gap-4 overflow-hidden border text-zinc-900 backdrop-blur-xl transition-colors dark:text-zinc-100",
          isPill
            ? "max-w-[600px] rounded-full border-indigo-200/80 bg-white/92 px-3 py-1.5 shadow-[0_12px_34px_rgba(79,70,229,0.12)] dark:border-indigo-400/20 dark:bg-[#0e101a]/92 dark:shadow-[0_18px_48px_rgba(0,0,0,0.55),0_0_32px_rgba(99,102,241,0.14)]"
            : "w-full rounded-2xl border-indigo-200/70 bg-white/95 px-4 py-2.5 shadow-[0_10px_28px_rgba(79,70,229,0.08)] dark:border-indigo-400/18 dark:bg-[#0e101a]/95 dark:shadow-[0_14px_38px_rgba(0,0,0,0.45)]"
        )}
      >
        {/* Top specular chromatic hairline */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-indigo-400/70 via-sky-400/70 to-transparent"
        />

        {/* Brand */}
        <div className="relative z-10 flex shrink-0 items-center gap-2.5 pl-1 font-display text-[14.5px] font-semibold tracking-[-0.02em] text-zinc-950 dark:text-white">
          <span className="grid h-6.5 w-6.5 place-items-center rounded-lg bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 font-mono text-[11px] font-bold text-white shadow-[0_2px_10px_rgba(99,102,241,0.45),inset_0_1px_0_rgba(255,255,255,0.35)]">
            {typeof brand === "string" ? brand[0] : "A"}
          </span>
          <span>{brand}</span>
        </div>

        {/* Desktop links */}
        <nav
          aria-label="Primary"
          onPointerLeave={() => setHoveredId(null)}
          className="relative z-10 hidden items-center gap-0.5 sm:flex"
        >
          {links.map((link) => {
            const active = link.id === activeId;
            const hovered = link.id === hoveredId;

            return (
              <a
                key={link.id}
                href={link.href ?? `#${link.id}`}
                aria-current={active ? "page" : undefined}
                onPointerEnter={() => setHoveredId(link.id)}
                onClick={(e) => {
                  if (!link.href || link.href.startsWith("#")) e.preventDefault();
                  handleSelect(link.id);
                }}
                className={cn(
                  "relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400",
                  active
                    ? "text-indigo-700 dark:text-indigo-100"
                    : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                )}
              >
                {hovered && !active && (
                  <motion.span
                    layoutId={`${uid}-nav-hover`}
                    transition={{ type: "spring", stiffness: 500, damping: 36 }}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full bg-indigo-500/[0.08] dark:bg-white/[0.06]"
                  />
                )}
                {active && (
                  <motion.span
                    layoutId={`${uid}-nav-active`}
                    transition={
                      reduce
                        ? { duration: 0.08 }
                        : { type: "spring", stiffness: 460, damping: 34 }
                    }
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-indigo-500/14 to-violet-500/10 ring-1 ring-indigo-500/25 dark:from-indigo-400/20 dark:to-violet-500/14 dark:ring-indigo-400/35"
                  />
                )}
                <span className="relative z-10">{link.label}</span>
                {link.badge && (
                  <span className="relative z-10 rounded-full bg-emerald-500/15 px-1.5 py-0.2 font-mono text-[9.5px] font-semibold uppercase tracking-wide text-emerald-600 ring-1 ring-emerald-500/25 dark:text-emerald-300 dark:ring-emerald-400/30">
                    {link.badge}
                  </span>
                )}
              </a>
            );
          })}
        </nav>

        {/* Right actions */}
        <div className="relative z-10 flex shrink-0 items-center gap-2">
          {variant !== "minimal" && secondaryLabel && (
            <button
              type="button"
              className="hidden cursor-pointer px-2 text-[12.5px] font-medium text-zinc-500 transition-colors hover:text-indigo-600 dark:text-zinc-400 dark:hover:text-indigo-200 md:inline-block"
            >
              {secondaryLabel}
            </button>
          )}

          {ctaLabel && (
            <button
              type="button"
              onClick={onCtaClick}
              className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-full bg-gradient-to-b from-indigo-500 via-indigo-500 to-violet-600 px-3.5 text-[12.5px] font-medium text-white shadow-[0_2px_14px_rgba(99,102,241,0.45),inset_0_1px_0_rgba(255,255,255,0.28)] transition-[filter,transform] hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <span>{ctaLabel}</span>
              <ArrowUpRight className="h-3.5 w-3.5 opacity-85" />
            </button>
          )}

          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((v) => !v)}
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-zinc-500 transition-colors hover:bg-indigo-500/10 hover:text-indigo-600 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-white sm:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </motion.header>

      {/* Mobile disclosure */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            aria-label="Mobile navigation"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute top-full right-0 left-0 z-30 mt-2 rounded-2xl border border-indigo-200/80 bg-white p-2 shadow-xl dark:border-indigo-400/20 dark:bg-[#0e101a] sm:hidden"
          >
            {links.map((link) => {
              const active = link.id === activeId;
              return (
                <a
                  key={link.id}
                  href={link.href ?? `#${link.id}`}
                  aria-current={active ? "page" : undefined}
                  onClick={(e) => {
                    if (!link.href || link.href.startsWith("#")) e.preventDefault();
                    handleSelect(link.id);
                  }}
                  className={cn(
                    "flex items-center justify-between rounded-xl px-3 py-2 text-[13.5px] font-medium transition-colors",
                    active
                      ? "bg-indigo-500/12 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-100"
                      : "text-zinc-500 hover:text-zinc-950 dark:text-zinc-400 dark:hover:text-white"
                  )}
                >
                  <span>{link.label}</span>
                  {link.badge && (
                    <span className="rounded-full bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-600 dark:text-emerald-300">
                      {link.badge}
                    </span>
                  )}
                </a>
              );
            })}
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  );
}
