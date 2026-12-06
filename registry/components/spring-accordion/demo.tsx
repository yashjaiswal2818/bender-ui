"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import {
  SpringAccordion,
  type SpringAccordionItem,
} from "./spring-accordion";

const ITEMS: SpringAccordionItem[] = [
  {
    id: "install",
    title: "How do I install components into my project?",
    meta: "CLI",
    content:
      "Run the shadcn CLI command shown on any component page. The TypeScript source lands directly in your components/ui folder so you own and edit every line.",
  },
  {
    id: "deps",
    title: "What dependencies are required?",
    meta: "Stack",
    content:
      "Every component relies only on React, Tailwind CSS v4, Motion, and Lucide icons. No extra runtime packages or hidden wrappers.",
  },
  {
    id: "license",
    title: "Can I use these in commercial projects?",
    meta: "MIT",
    content:
      "Yes. All components are MIT licensed—copy, customize, and ship them in client sites, SaaS dashboards, or open-source templates.",
  },
];

export default function SpringAccordionDemo() {
  const [multiple, setMultiple] = useState(false);

  return (
    <div className="dark flex flex-col items-center justify-center gap-6 px-4 py-10 sm:px-8">
      <SpringAccordion
        key={multiple ? "multi" : "single"}
        items={ITEMS}
        multiple={multiple}
        defaultOpen="install"
      />

      <div
        role="group"
        aria-label="Accordion mode"
        className="inline-flex items-center rounded-xl border border-line bg-tile p-1"
      >
        {[
          { label: "Single open", value: false },
          { label: "Multiple open", value: true },
        ].map((opt) => (
          <button
            key={opt.label}
            type="button"
            onClick={() => setMultiple(opt.value)}
            className={cn(
              "cursor-pointer rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors",
              multiple === opt.value
                ? "bg-surface text-ink ring-1 ring-line-2"
                : "text-ink-3 hover:text-ink"
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}
