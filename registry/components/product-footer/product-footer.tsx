"use client";

import React, { useState, type FormEvent } from "react";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUpRight, Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type ProductFooterVariant = "columns" | "compact";

export interface FooterColumn {
  /** Column heading */
  heading: string;
  /** Column links */
  links: { label: string; href?: string; badge?: string }[];
}

export interface ProductFooterProps {
  /** Brand name */
  brand?: string;
  /** Short brand tagline */
  tagline?: string;
  /** Link columns (used in columns variant) */
  columns: FooterColumn[];
  /** Live system status text */
  statusLabel?: string;
  /** Layout variation */
  variant?: ProductFooterVariant;
  /** Copyright owner line */
  copyright?: string;
  /** Additional CSS classes */
  className?: string;
}

const SPRING = { type: "spring", bounce: 0.15, visualDuration: 0.5 } as const;

function FooterLink({ label, href, badge }: { label: string; href?: string; badge?: string }) {
  return (
    <a
      href={href ?? "#"}
      onClick={(e) => {
        if (!href || href === "#") e.preventDefault();
      }}
      className="group/link inline-flex items-center gap-1.5 rounded-sm text-zinc-500 transition-colors duration-200 hover:text-zinc-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400 dark:text-zinc-400 dark:hover:text-zinc-50"
    >
      <span className="relative">
        {label}
        <span className="absolute -bottom-0.5 left-0 h-px w-full origin-right scale-x-0 bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/link:origin-left group-hover/link:scale-x-100" />
      </span>
      {badge && (
        <span className="rounded-full bg-black/[0.05] px-1.5 font-mono text-[9px] font-medium uppercase leading-[16px] tracking-[0.08em] text-zinc-600 dark:bg-white/[0.07] dark:text-zinc-300">
          {badge}
        </span>
      )}
    </a>
  );
}

function StatusPill({ label }: { label: string }) {
  return (
    <a
      href="#status"
      onClick={(e) => e.preventDefault()}
      className="group/status inline-flex items-center gap-2 rounded-full bg-black/[0.03] py-1 pl-2 pr-2.5 text-[11.5px] font-medium text-zinc-600 ring-1 ring-inset ring-black/[0.06] transition-colors hover:text-zinc-950 dark:bg-white/[0.03] dark:text-zinc-300 dark:ring-white/[0.07] dark:hover:text-white"
    >
      <span className="relative flex h-2 w-2">
        <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-60 [animation-duration:2.4s] motion-reduce:hidden" />
        <span className="relative h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]" />
      </span>
      {label}
      <ArrowUpRight className="h-3 w-3 opacity-0 transition-opacity group-hover/status:opacity-60" />
    </a>
  );
}

export function ProductFooter({
  brand = "Strata",
  tagline = "Infrastructure primitives for teams that ship daily.",
  columns,
  statusLabel = "All systems operational",
  variant = "columns",
  copyright = "© 2026 Strata Inc.",
  className,
}: ProductFooterProps) {
  const reduce = Boolean(useReducedMotion());
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return;
    setSubscribed(true);
    setEmail("");
  };

  const shell =
    "relative w-full max-w-[700px] overflow-hidden rounded-[24px] bg-white text-zinc-900 shadow-[0_0_0_1px_rgba(0,0,0,0.06),0_20px_50px_-16px_rgba(0,0,0,0.15)] dark:bg-[#0a0a0b] dark:text-zinc-100 dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)]";

  const Mark = (
    <span className="grid h-7 w-7 place-items-center rounded-[9px] bg-zinc-900 font-display text-[13px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] dark:bg-zinc-50 dark:text-zinc-950">
      {brand[0]}
    </span>
  );

  if (variant === "compact") {
    const flatLinks = columns.flatMap((c) => c.links).slice(0, 5);
    return (
      <MotionConfig transition={reduce ? { duration: 0 } : SPRING}>
        <motion.footer
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(shell, "px-5 py-4", className)}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 font-display text-[14px] font-semibold tracking-[-0.02em]">
              {Mark}
              {brand}
            </div>
            <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px]">
              {flatLinks.map((l) => (
                <FooterLink key={l.label} label={l.label} href={l.href} />
              ))}
            </nav>
            <StatusPill label={statusLabel} />
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-black/[0.05] pt-3 text-[11.5px] text-zinc-500 dark:border-white/[0.06]">
            <span>{copyright}</span>
            <div className="flex items-center gap-4">
              <FooterLink label="Privacy" href="#privacy" />
              <FooterLink label="Terms" href="#terms" />
            </div>
          </div>
        </motion.footer>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig transition={reduce ? { duration: 0 } : SPRING}>
      <motion.footer
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.3 }}
        variants={{ hidden: {}, show: { transition: { staggerChildren: reduce ? 0 : 0.07 } } }}
        className={cn(shell, "px-7 pt-7", className)}
      >
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-12">
          {/* Brand + newsletter */}
          <motion.div
            variants={{ hidden: { opacity: 0, y: 14, filter: "blur(4px)" }, show: { opacity: 1, y: 0, filter: "blur(0px)" } }}
            className="col-span-2 flex flex-col gap-5 sm:col-span-5"
          >
            <div>
              <div className="flex items-center gap-2.5 font-display text-[15px] font-semibold tracking-[-0.02em]">
                {Mark}
                {brand}
              </div>
              <p className="mt-3 max-w-[28ch] text-[13px] leading-relaxed text-zinc-500 dark:text-zinc-400">{tagline}</p>
            </div>

            <div>
              <div className="mb-2 font-mono text-[9.5px] uppercase tracking-[0.18em] text-zinc-500">Changelog, monthly</div>
              <form
                onSubmit={handleSubscribe}
                className="flex items-center gap-1 rounded-full bg-black/[0.03] p-1 ring-1 ring-inset ring-black/[0.06] transition-shadow focus-within:ring-black/20 dark:bg-white/[0.03] dark:ring-white/[0.08] dark:focus-within:ring-white/25"
              >
                <input
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (subscribed) setSubscribed(false);
                  }}
                  placeholder="you@studio.com"
                  aria-label="Newsletter email"
                  className="h-8 min-w-0 flex-1 bg-transparent px-3 text-[12.5px] text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100 dark:placeholder:text-zinc-600"
                />
                <motion.button
                  type="submit"
                  layout
                  aria-label={subscribed ? "Subscribed" : "Subscribe"}
                  whileTap={reduce ? undefined : { scale: 0.92 }}
                  style={{ borderRadius: 999 }}
                  className={cn(
                    "grid h-8 shrink-0 cursor-pointer place-items-center px-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400",
                    subscribed
                      ? "bg-emerald-400 text-emerald-950"
                      : "bg-zinc-900 text-white dark:bg-zinc-50 dark:text-zinc-950"
                  )}
                >
                  <AnimatePresence mode="popLayout" initial={false}>
                    <motion.span
                      key={subscribed ? "ok" : "go"}
                      initial={{ opacity: 0, scale: 0.5, filter: "blur(3px)" }}
                      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                      exit={{ opacity: 0, scale: 0.5, filter: "blur(3px)" }}
                      className="inline-flex items-center gap-1 text-[12px] font-semibold"
                    >
                      {subscribed ? (
                        <>
                          <Check className="h-3.5 w-3.5" strokeWidth={3} />
                          Subscribed
                        </>
                      ) : (
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
                      )}
                    </motion.span>
                  </AnimatePresence>
                </motion.button>
              </form>
            </div>
          </motion.div>

          {/* Columns */}
          <div className="col-span-2 grid grid-cols-3 gap-6 sm:col-span-7">
            {columns.slice(0, 3).map((col) => (
              <motion.div
                key={col.heading}
                variants={{ hidden: { opacity: 0, y: 14, filter: "blur(4px)" }, show: { opacity: 1, y: 0, filter: "blur(0px)" } }}
              >
                <h3 className="font-mono text-[9.5px] font-medium uppercase tracking-[0.18em] text-zinc-400 dark:text-zinc-600">
                  {col.heading}
                </h3>
                <ul className="mt-3.5 space-y-2.5 text-[13px]">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <FooterLink {...link} />
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Legal + status */}
        <motion.div
          variants={{ hidden: { opacity: 0 }, show: { opacity: 1 } }}
          className="mt-9 flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.05] pt-4 text-[11.5px] text-zinc-500 dark:border-white/[0.06]"
        >
          <span>{copyright}</span>
          <StatusPill label={statusLabel} />
        </motion.div>

        {/* Oversized wordmark, cropped by the frame */}
        <motion.div
          aria-hidden="true"
          variants={{
            hidden: { opacity: 0, y: 40 },
            show: { opacity: 1, y: 0, transition: reduce ? { duration: 0 } : { type: "spring", bounce: 0.1, visualDuration: 0.9 } },
          }}
          className="pointer-events-none -mb-[0.24em] mt-2 select-none bg-gradient-to-b from-black/[0.12] to-black/0 bg-clip-text text-center font-display text-[clamp(72px,19vw,150px)] font-semibold leading-none tracking-[-0.06em] text-transparent dark:from-white/[0.14] dark:to-white/0"
        >
          {brand.toLowerCase()}
        </motion.div>
      </motion.footer>
    </MotionConfig>
  );
}
