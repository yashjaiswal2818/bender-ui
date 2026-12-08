"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import {
  FloatingNavbar,
  type FloatingNavbarVariant,
  type NavbarLink,
} from "./floating-navbar";

const LINKS: NavbarLink[] = [
  { id: "product", label: "Product" },
  { id: "pricing", label: "Pricing" },
  { id: "docs", label: "Docs" },
  { id: "changelog", label: "Changelog", badge: "New" },
];

const VARIANTS: readonly { id: FloatingNavbarVariant; label: string }[] = [
  { id: "pill", label: "Floating pill" },
  { id: "bar", label: "Full bar" },
  { id: "minimal", label: "Minimal" },
];

export default function FloatingNavbarDemo() {
  const [variant, setVariant] = useState<FloatingNavbarVariant>("pill");
  const [scrolled, setScrolled] = useState(false);

  return (
    <div className="dark flex w-full flex-col items-center justify-center gap-8 px-4 py-8 sm:px-8">
      <div className="flex min-h-[68px] w-full items-center justify-center">
        <FloatingNavbar
          brand="Strata"
          links={LINKS}
          variant={variant}
          scrolled={scrolled}
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-2">
        <div
          role="group"
          aria-label="Navbar variant"
          className="inline-flex items-center rounded-xl border border-line bg-tile p-1"
        >
          {VARIANTS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setVariant(v.id)}
              className={cn(
                "cursor-pointer rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors",
                variant === v.id
                  ? "bg-surface text-ink ring-1 ring-line-2"
                  : "text-ink-3 hover:text-ink"
              )}
            >
              {v.label}
            </button>
          ))}
        </div>

        {variant === "bar" && (
          <button
            type="button"
            aria-pressed={scrolled}
            onClick={() => setScrolled((s) => !s)}
            className={cn(
              "inline-flex h-[34px] cursor-pointer items-center rounded-xl border border-line px-3 text-[12.5px] font-medium transition-colors",
              scrolled
                ? "bg-surface text-ink ring-1 ring-line-2"
                : "bg-tile text-ink-2 hover:text-ink"
            )}
          >
            {scrolled ? "Scrolled: On" : "Simulate scroll"}
          </button>
        )}
      </div>
    </div>
  );
}
