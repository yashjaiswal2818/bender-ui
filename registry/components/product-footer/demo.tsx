"use client";

import React, { useState } from "react";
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
    <div className="dark flex w-full flex-col items-center justify-center gap-6 px-3 py-4 sm:px-6">
      <ProductFooter columns={COLUMNS} variant={variant} />

      <div
        role="group"
        aria-label="Footer layout"
        className="inline-flex items-center rounded-xl border border-line bg-tile p-1"
      >
        {(
          [
            { id: "columns", label: "Columns" },
            { id: "compact", label: "Compact" },
          ] as const
        ).map((v) => (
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
    </div>
  );
}
