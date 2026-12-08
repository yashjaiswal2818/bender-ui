"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { FloatingNavbar, type FloatingNavbarVariant, type NavbarLink } from "./floating-navbar";

const LINKS: NavbarLink[] = [
  { id: "product", label: "Product" },
  { id: "pricing", label: "Pricing" },
  { id: "docs", label: "Docs" },
  { id: "changelog", label: "Changelog", badge: "New" },
];

const VARIANTS: readonly { id: FloatingNavbarVariant; label: string }[] = [
  { id: "bar", label: "Bar → pill on scroll" },
  { id: "pill", label: "Pill" },
  { id: "minimal", label: "Minimal" },
];

export default function FloatingNavbarDemo() {
  const [variant, setVariant] = useState<FloatingNavbarVariant>("bar");
  const [scrolled, setScrolled] = useState(false);

  return (
    <div className="dark flex w-full flex-col items-center justify-center gap-5 px-4 py-8 sm:px-8">
      {/* Mini page: scroll it to condense the bar */}
      <div className="relative w-full max-w-[720px] overflow-hidden rounded-[20px] bg-[#0a0a0b] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.8)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 h-64 w-[520px] -translate-x-1/2 rounded-full bg-sky-500/10 blur-3xl"
        />
        <div
          className="h-[340px] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 24)}
        >
          <div className="sticky top-0 z-20 px-3 pt-3">
            <FloatingNavbar brand="Strata" links={LINKS} variant={variant} scrolled={scrolled} />
          </div>

          <div className="relative px-8 pb-10 pt-14 text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.04] px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-400 ring-1 ring-inset ring-white/[0.08]">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
              Strata 3.0
            </span>
            <h3 className="mx-auto mt-5 max-w-[420px] font-display text-[34px] font-semibold leading-[1.05] tracking-[-0.04em] text-zinc-50">
              The data layer your product deserves.
            </h3>
            <p className="mx-auto mt-4 max-w-[360px] text-[14px] leading-relaxed text-zinc-400">
              Scroll this page: the bar lifts off the edge and settles into a floating pill.
            </p>
            <div className="mx-auto mt-10 grid max-w-[520px] grid-cols-3 gap-3">
              {["Sync", "Query", "Observe", "Branch", "Replay", "Audit"].map((t) => (
                <div
                  key={t}
                  className="h-24 rounded-[14px] bg-white/[0.025] p-3 text-left ring-1 ring-inset ring-white/[0.05]"
                >
                  <div className="h-5 w-5 rounded-md bg-white/[0.06]" />
                  <div className="mt-6 text-[12.5px] font-medium text-zinc-300">{t}</div>
                </div>
              ))}
            </div>
            <div className="mx-auto mt-3 h-40 max-w-[520px] rounded-[14px] bg-white/[0.02] ring-1 ring-inset ring-white/[0.05]" />
          </div>
        </div>
      </div>

      <div
        role="radiogroup"
        aria-label="Navbar variant"
        className="inline-flex items-center rounded-full bg-zinc-950 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.08)]"
      >
        {VARIANTS.map((v) => {
          const active = variant === v.id;
          return (
            <button
              key={v.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setVariant(v.id)}
              className={cn(
                "relative cursor-pointer rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-zinc-400",
                active ? "text-zinc-950" : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              {active && (
                <motion.span
                  layoutId="floating-navbar-variant"
                  transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }}
                  className="absolute inset-0 rounded-full bg-zinc-100"
                />
              )}
              <span className="relative">{v.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
