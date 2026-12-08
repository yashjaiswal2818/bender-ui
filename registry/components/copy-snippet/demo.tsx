"use client";

import React from "react";
import { CopySnippet, type CopySnippetTab } from "./copy-snippet";

const TABS: CopySnippetTab[] = [
  {
    id: "npm",
    label: "npm",
    code: "npx shadcn@latest add @bender/copy-snippet",
  },
  {
    id: "pnpm",
    label: "pnpm",
    code: "pnpm dlx shadcn@latest add @bender/copy-snippet",
  },
  {
    id: "bun",
    label: "bun",
    code: "bunx --bun shadcn@latest add @bender/copy-snippet",
  },
  {
    id: "token",
    label: "API Key",
    code: "bnd_live_94k2m8x7p3q1v6w0",
    secret: true,
  },
];

export default function CopySnippetDemo() {
  return (
    <div className="dark flex items-center justify-center px-4 py-8 sm:px-8">
      <CopySnippet tabs={TABS} defaultTabId="npm" />
    </div>
  );
}
