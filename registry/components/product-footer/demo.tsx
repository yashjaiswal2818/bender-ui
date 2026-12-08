"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import {
  ProductFooter,
  type FooterColumn,
  type ProductFooterVariant,
} from "./product-footer";

const COLUMNS: FooterColumn[] = [
  {
    heading: "Product",
    links: [
      { label: "Features" },
      { label: "Pricing" },
      { label: "Changelog", badge: "New" },
    ],
  },
  {
    heading: "Developers",
    links: [
      { label: "Docs" },
      { label: "API Reference" },
      { label: "Status" },
    ],
  },
  {
    heading: "Company",
    links: [
      { label: "About" },
      { label: "Careers", badge: "Hiring" },
      { label: "Security" },
    ],
  },
];

export default function ProductFooterDemo() {
  const [variant, setVariant] = useState<ProductFooterVariant>("columns");

  return (
    <div className="dark flex w-full flex-col items-center justify-center gap-6 px-3 py-8 sm:px-6">
      <ProductFooter key={variant} columns={COLUMNS} variant={variant} />

      <div
        role="radiogroup"
        aria-label="Footer layout"
        className="inline-flex items-center rounded-full bg-zinc-950 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.08)]"
      >
        {(
          [
            { id: "columns", label: "Columns" },
            { id: "compact", label: "Compact" },
          ] as const
        ).map((v) => {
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
                  layoutId="product-footer-variant"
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
