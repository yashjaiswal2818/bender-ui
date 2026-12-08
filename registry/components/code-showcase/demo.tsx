"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import {
  CodeShowcase,
  type CodeFileTab,
  type CodeShowcaseVariant,
} from "./code-showcase";

const FILES: CodeFileTab[] = [
  {
    id: "route",
    filename: "route.ts",
    highlightLines: [5, 6, 7],
    code: `import { NextResponse } from "next/server";
import { sendReceipt } from "mailer";

export async function POST(req: Request) {
  const { email, orderId } = await req.json();
  const id = await sendReceipt({ to: email, orderId });
  return NextResponse.json({ delivered: true, id });
}`,
  },
  {
    id: "client",
    filename: "client.tsx",
    highlightLines: [4, 5],
    code: `"use client";

export async function triggerReceipt(email: string) {
  const res = await fetch("/api/receipt", {
    method: "POST",
    body: JSON.stringify({ email, orderId: "ord_1042" }),
  });
  return res.json();
}`,
  },
  {
    id: "config",
    filename: "edge.config.ts",
    highlightLines: [3],
    code: `export default {
  runtime: "edge",
  regions: ["iad1", "lhr1", "hnd1"],
  revalidate: 60,
};`,
  },
];

export default function CodeShowcaseDemo() {
  const [variant, setVariant] = useState<CodeShowcaseVariant>("window");

  return (
    <div className="dark flex w-full flex-col items-center justify-center gap-6 px-3 py-8 sm:px-6">
      <CodeShowcase files={FILES} variant={variant} />

      <div
        role="radiogroup"
        aria-label="Code window chrome"
        className="inline-flex items-center rounded-full bg-zinc-950 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.08)]"
      >
        {(
          [
            { id: "window", label: "Window" },
            { id: "minimal", label: "Minimal" },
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
                  layoutId="code-showcase-variant"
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
