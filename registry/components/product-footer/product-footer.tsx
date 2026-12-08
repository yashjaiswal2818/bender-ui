"use client";

import React, { useState, type FormEvent } from "react";
import { ArrowRight, Check } from "lucide-react";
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

export function ProductFooter({
  brand = "Strata",
  tagline = "Infrastructure primitives for teams that ship daily.",
  columns,
  statusLabel = "All systems operational",
  variant = "columns",
  copyright = "© 2026 Strata Inc.",
  className,
}: ProductFooterProps) {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email.includes("@")) return;
    setSubscribed(true);
    setEmail("");
  };

  if (variant === "compact") {
    const flatLinks = columns.flatMap((c) => c.links).slice(0, 5);
    return (
      <footer
        className={cn(
          "relative w-full max-w-[660px] overflow-hidden rounded-2xl border border-teal-200/80 bg-white px-5 py-4 text-zinc-900 shadow-[0_12px_32px_rgba(20,184,166,0.08)] dark:border-teal-400/18 dark:bg-[#0b1016] dark:text-zinc-100 dark:shadow-[0_18px_46px_rgba(0,0,0,0.5)]",
          className
        )}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-teal-400/75 via-sky-400/70 to-transparent"
        />

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-display text-[14px] font-semibold tracking-[-0.02em]">
            <span className="grid h-5.5 w-5.5 place-items-center rounded-md bg-gradient-to-br from-teal-400 via-emerald-500 to-cyan-600 font-mono text-[10px] font-bold text-white shadow-[0_2px_10px_rgba(20,184,166,0.4)]">
              {brand[0]}
            </span>
            <span>{brand}</span>
          </div>

          <nav
            aria-label="Footer"
            className="flex flex-wrap items-center gap-4 text-[12.5px] text-zinc-500 dark:text-zinc-400"
          >
            {flatLinks.map((l) => (
              <a
                key={l.label}
                href={l.href ?? "#"}
                onClick={(e) => {
                  if (!l.href || l.href === "#") e.preventDefault();
                }}
                className="transition-colors hover:text-teal-600 dark:hover:text-teal-300"
              >
                {l.label}
              </a>
            ))}
          </nav>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-65" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
            </span>
            {statusLabel}
          </span>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-zinc-200/70 pt-3 text-[11.5px] text-zinc-400 dark:border-white/8 dark:text-zinc-500">
          <span>{copyright}</span>
          <div className="flex items-center gap-4">
            <a
              href="#privacy"
              onClick={(e) => e.preventDefault()}
              className="hover:text-teal-600 dark:hover:text-teal-300"
            >
              Privacy
            </a>
            <a
              href="#terms"
              onClick={(e) => e.preventDefault()}
              className="hover:text-teal-600 dark:hover:text-teal-300"
            >
              Terms
            </a>
          </div>
        </div>
      </footer>
    );
  }

  return (
    <footer
      className={cn(
        "relative w-full max-w-[660px] overflow-hidden rounded-2xl border border-teal-200/80 bg-white p-6 text-zinc-900 shadow-[0_14px_38px_rgba(20,184,166,0.08)] dark:border-teal-400/18 dark:bg-[#0b1016] dark:text-zinc-100 dark:shadow-[0_20px_50px_rgba(0,0,0,0.55),0_0_36px_rgba(20,184,166,0.08)]",
        className
      )}
    >
      {/* Top chromatic hairline + soft ambient glow */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-teal-400/80 via-sky-400/70 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-16 h-48 w-64 rounded-full bg-teal-500/12 blur-3xl"
      />

      <div className="relative z-10 grid grid-cols-2 gap-6 sm:grid-cols-12">
        {/* Brand + inline newsletter */}
        <div className="col-span-2 flex flex-col justify-between gap-4 sm:col-span-5">
          <div>
            <div className="flex items-center gap-2.5 font-display text-[15px] font-semibold tracking-[-0.02em]">
              <span className="grid h-6.5 w-6.5 place-items-center rounded-lg bg-gradient-to-br from-teal-400 via-emerald-500 to-cyan-600 font-mono text-[11px] font-bold text-white shadow-[0_2px_12px_rgba(20,184,166,0.45),inset_0_1px_0_rgba(255,255,255,0.35)]">
                {brand[0]}
              </span>
              <span>{brand}</span>
            </div>
            <p className="mt-2 max-w-[26ch] text-[12.5px] leading-relaxed text-zinc-500 dark:text-slate-400">
              {tagline}
            </p>
          </div>

          <form onSubmit={handleSubscribe} className="flex items-center gap-1.5">
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (subscribed) setSubscribed(false);
              }}
              placeholder="Changelog updates…"
              aria-label="Newsletter email"
              className="h-8.5 min-w-0 flex-1 rounded-lg border border-zinc-200 bg-zinc-50 px-2.5 text-[12px] text-zinc-900 placeholder:text-zinc-400 focus:border-teal-400/70 focus:outline-none dark:border-white/12 dark:bg-[#070a0f]/80 dark:text-zinc-100 dark:placeholder:text-slate-500 dark:focus:border-teal-400/50"
            />
            <button
              type="submit"
              aria-label="Subscribe"
              className={cn(
                "grid h-8.5 w-8.5 shrink-0 cursor-pointer place-items-center rounded-lg transition-[filter,transform] hover:brightness-110 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400",
                subscribed
                  ? "bg-emerald-500 text-white shadow-[0_2px_10px_rgba(16,185,129,0.45)]"
                  : "bg-gradient-to-b from-teal-400 to-emerald-500 text-zinc-950 shadow-[0_2px_12px_rgba(20,184,166,0.4),inset_0_1px_0_rgba(255,255,255,0.35)]"
              )}
            >
              {subscribed ? (
                <Check className="h-3.5 w-3.5 stroke-[2.5]" />
              ) : (
                <ArrowRight className="h-3.5 w-3.5 stroke-[2.25]" />
              )}
            </button>
          </form>
        </div>

        {/* Navigation columns */}
        <div className="col-span-2 grid grid-cols-3 gap-4 sm:col-span-7">
          {columns.slice(0, 3).map((col) => (
            <div key={col.heading}>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-teal-600/80 dark:text-teal-300/80">
                {col.heading}
              </h3>
              <ul className="mt-2.5 space-y-2 text-[12.5px] text-zinc-600 dark:text-slate-300/85">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href ?? "#"}
                      onClick={(e) => {
                        if (!link.href || link.href === "#") e.preventDefault();
                      }}
                      className="inline-flex items-center gap-1.5 transition-colors hover:text-teal-600 dark:hover:text-teal-200"
                    >
                      <span>{link.label}</span>
                      {link.badge && (
                        <span className="rounded-full bg-teal-500/15 px-1.5 py-0.2 font-mono text-[9.5px] font-semibold text-teal-600 ring-1 ring-teal-500/25 dark:text-teal-300 dark:ring-teal-400/30">
                          {link.badge}
                        </span>
                      )}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom legal + operational status bar */}
      <div className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200/80 pt-4 text-[11.5px] text-zinc-400 dark:border-white/10 dark:text-slate-500">
        <span>{copyright}</span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-65" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
          </span>
          {statusLabel}
        </span>
      </div>
    </footer>
  );
}
