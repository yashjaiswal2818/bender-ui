"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { TreeView, type TreeNode } from "./tree-view";

const f = (path: string, disabled?: boolean): TreeNode => ({ id: path, label: path.split("/").pop()!, ...(disabled ? { disabled } : null) });
const d = (path: string, children: TreeNode[]): TreeNode => ({ id: path, label: path.split("/").pop()!, children });

const FILES: TreeNode[] = [
  d("src", [
    d("src/app", [f("src/app/layout.tsx"), f("src/app/page.tsx"), f("src/app/globals.css")]),
    d("src/components", [
      d("src/components/ui", [f("src/components/ui/button.tsx"), f("src/components/ui/dialog.tsx"), f("src/components/ui/input.tsx")]),
      f("src/components/hero.tsx"),
      f("src/components/pricing.tsx"),
    ]),
    d("src/lib", [f("src/lib/db.ts"), f("src/lib/utils.ts")]),
  ]),
  d("public", [f("public/logo.svg"), f("public/og.png")]),
  f(".env", true),
  f("package.json"),
  f("tsconfig.json"),
  f("README.md"),
];

const MODES = [
  { id: "browse", label: "Browse" },
  { id: "pick", label: "Pick files" },
] as const;

export default function TreeViewDemo() {
  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>("browse");
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<string[]>(["src/components/ui/button.tsx"]);
  const [checked, setChecked] = useState<string[]>([]);
  const [note, setNote] = useState<string | null>(null);

  const path = selected[0]?.split("/") ?? [];
  const MAX_CHIPS = 5;

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-[780px] flex-col gap-5 rounded-[26px] bg-[#0d0d10] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:flex-row md:p-6">
        <div className="min-w-0 md:w-[320px] md:shrink-0">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-9 min-w-0 flex-1 items-center gap-2 rounded-xl bg-white/[0.05] px-3 ring-1 ring-white/[0.06] focus-within:ring-indigo-400/70">
              <Search className="h-4 w-4 shrink-0 text-zinc-500" />
              <input
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder="Filter files"
                aria-label="Filter files"
                className="min-w-0 flex-1 bg-transparent text-[13px] text-zinc-100 outline-none placeholder:text-zinc-500"
              />
              {filter ? (
                <button type="button" aria-label="Clear filter" onClick={() => setFilter("")} className="text-zinc-500 outline-none hover:text-zinc-200 focus-visible:text-zinc-100">
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
            </div>
          </div>
          <div className="h-[330px] overflow-y-auto rounded-2xl bg-white/[0.025] p-1.5 ring-1 ring-white/[0.06]">
            <TreeView
              label="Project files"
              nodes={FILES}
              defaultExpanded={["src", "src/app", "src/components", "src/components/ui"]}
              selectionMode={mode === "browse" ? "single" : "none"}
              selected={mode === "browse" ? selected : []}
              onSelectedChange={setSelected}
              checkable={mode === "pick"}
              checked={checked}
              onCheckedChange={setChecked}
              renameable={mode === "browse"}
              onRename={(id, name) => setNote(`Renamed ${id.split("/").pop()} to ${name}`)}
              filter={filter}
            />
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div>
            <p className="text-[12px] font-medium text-zinc-500">Project explorer</p>
            <p className="mt-0.5 font-display text-[22px] font-semibold leading-tight tracking-[-0.03em] text-zinc-50">Deep lists, kept in reach</p>
          </div>

          <div role="radiogroup" aria-label="Mode" className="flex w-fit gap-0.5 rounded-2xl bg-white/[0.04] p-1 ring-1 ring-white/[0.06]">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={m.id === mode}
                onClick={() => (setMode(m.id), setNote(null))}
                className={cn(
                  "relative rounded-xl px-3.5 py-1.5 text-[12.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/80",
                  m.id === mode ? "text-zinc-50" : "text-zinc-400 hover:text-zinc-200",
                )}
              >
                {m.id === mode ? <motion.span layoutId="tree-mode" className="absolute inset-0 rounded-xl bg-white/[0.1]" transition={{ type: "spring", stiffness: 500, damping: 38 }} /> : null}
                <span className="relative">{m.label}</span>
              </button>
            ))}
          </div>

          <div className="flex min-h-[150px] flex-1 flex-col justify-between rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/[0.06]">
            {mode === "browse" ? (
              <>
                <div>
                  <p className="text-[11.5px] uppercase tracking-[0.1em] text-zinc-500">Selected</p>
                  {path.length ? (
                    <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-1 font-mono text-[13px] text-zinc-300">
                      {path.map((p, i) => (
                        <React.Fragment key={i}>
                          {i > 0 ? <span className="text-zinc-600">/</span> : null}
                          <span className={i === path.length - 1 ? "text-zinc-50" : undefined}>{p}</span>
                        </React.Fragment>
                      ))}
                    </p>
                  ) : (
                    <p className="mt-2 text-[13px] text-zinc-500">Nothing selected</p>
                  )}
                  {note ? <p className="mt-2 text-[12.5px] text-emerald-300/90">{note}</p> : null}
                </div>
                <p className="mt-4 text-[12px] leading-relaxed text-zinc-500">
                  Arrow keys move, <kbd className="rounded bg-white/[0.08] px-1 font-mono text-[11px] text-zinc-300">→</kbd> opens, type a letter to jump, <kbd className="rounded bg-white/[0.08] px-1 font-mono text-[11px] text-zinc-300">F2</kbd> renames.
                </p>
              </>
            ) : (
              <>
                <div>
                  <p className="text-[11.5px] uppercase tracking-[0.1em] text-zinc-500">{checked.length === 0 ? "Nothing picked" : `${checked.length} ${checked.length === 1 ? "file" : "files"} picked`}</p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {checked.slice(0, MAX_CHIPS).map((id) => (
                      <span key={id} className="rounded-full bg-indigo-400/15 px-2.5 py-1 font-mono text-[11.5px] text-indigo-100">
                        {id.split("/").pop()}
                      </span>
                    ))}
                    {checked.length > MAX_CHIPS ? <span className="rounded-full bg-white/[0.06] px-2.5 py-1 text-[11.5px] text-zinc-400">+{checked.length - MAX_CHIPS} more</span> : null}
                  </div>
                </div>
                <p className="mt-4 text-[12px] leading-relaxed text-zinc-500">
                  Tick a folder to pick everything inside it. <span className="font-mono text-zinc-400">.env</span> is greyed out: a row marked disabled cannot be picked.
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
