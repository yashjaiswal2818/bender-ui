"use client";

import React from "react";
import { Terminal, type TerminalStep } from "./terminal";

const STEPS: TerminalStep[] = [
  {
    command: "npx create-northbeam@latest my-app --template saas",
    runFor: 1400,
    output: [
      { text: "✔ Scaffolded 42 files", tone: "success" },
      { text: "✔ Installed dependencies (2.8s)", tone: "success" },
      { text: "✔ Linked project to workspace “acme”", tone: "success" },
      "",
    ],
  },
  {
    command: "cd my-app && npm run dev",
    runFor: 900,
    output: [
      { text: "  ▲ northbeam dev 4.2.0", tone: "muted" },
      { text: "  - Local:    http://localhost:3000", tone: "accent" },
      { text: "  - Database: synced (3 tables)", tone: "muted" },
      "",
      { text: "✓ Ready in 612ms", tone: "success" },
    ],
  },
];

export default function TerminalDemo() {
  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="w-full max-w-[640px]">
        <Terminal steps={STEPS} title="my-app — zsh" height={300} loop />
      </div>
    </div>
  );
}
