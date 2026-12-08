"use client";

import React, { useState } from "react";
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
    <div className="dark flex w-full flex-col items-center justify-center gap-6 px-3 py-4 sm:px-6">
      <CodeShowcase files={FILES} variant={variant} />

      <div
        role="group"
        aria-label="Code window chrome"
        className="inline-flex items-center rounded-xl border border-line bg-tile p-1"
      >
        {(
          [
            { id: "window", label: "Window" },
            { id: "minimal", label: "Minimal" },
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
