"use client";

import React, { useState } from "react";
import { ChevronDown, FileCode2, Folder, FolderOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { SplitPane } from "./split-pane";

const FILES = {
  "page.tsx": [
    [["import", "k"], [" { Hero } ", ""], ["from", "k"], [' "@/components/hero"', "s"], [";", ""]],
    [],
    [["export default function", "k"], [" Page", "f"], ["() {", ""]],
    [["  return", "k"], [" <", ""], ["Hero", "f"], [" title", "a"], ["=", ""], ['"Ship it"', "s"], [" />;", ""]],
    [["}", ""]],
  ],
  "split-pane.tsx": [
    [["export function", "k"], [" SplitPane", "f"], ["({ panes }) {", ""]],
    [["  const", "k"], [" [sizes, setSizes] = ", ""], ["useState", "f"], ["(startSizes(panes));", ""]],
    [["  // each handle moves two neighbours", "c"]],
    [["  return", "k"], [" <div className", "a"], ["=", ""], ['"flex"', "s"], [">{panes.map(render)}</div>;", ""]],
    [["}", ""]],
  ],
  "utils.ts": [
    [["export function", "k"], [" clamp", "f"], ["(n: number, lo: number, hi: number) {", ""]],
    [["  return", "k"], [" Math.min(hi, Math.max(lo, n));", ""]],
    [["}", ""]],
  ],
} as const;

type FileName = keyof typeof FILES;
const TONE: Record<string, string> = { k: "text-violet-300", s: "text-emerald-300", f: "text-sky-300", a: "text-amber-200", c: "text-zinc-500", "": "text-zinc-300" };

function Explorer({ file, onPick }: { file: FileName; onPick: (f: FileName) => void }) {
  return (
    <nav aria-label="Files" className="h-full overflow-hidden bg-[#0f1013] p-2.5 text-[12.5px] text-zinc-400">
      <p className="px-2 pb-2 pt-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-zinc-600">Explorer</p>
      <p className="flex items-center gap-1.5 px-2 py-1 text-zinc-300">
        <ChevronDown className="h-3.5 w-3.5 text-zinc-600" />
        <FolderOpen className="h-3.5 w-3.5 text-sky-300" />
        app
      </p>
      {(Object.keys(FILES) as FileName[]).map((f) => (
        <button
          key={f}
          type="button"
          onClick={() => onPick(f)}
          className={cn("flex w-full cursor-pointer items-center gap-1.5 truncate rounded-md py-1 pl-8 pr-2 text-left transition-colors", f === file ? "bg-white/[0.07] text-zinc-50" : "hover:bg-white/[0.04] hover:text-zinc-200")}
        >
          <FileCode2 className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
          {f}
        </button>
      ))}
      <p className="mt-1 flex items-center gap-1.5 px-2 py-1">
        <ChevronDown className="h-3.5 w-3.5 -rotate-90 text-zinc-600" />
        <Folder className="h-3.5 w-3.5 text-zinc-500" />
        public
      </p>
    </nav>
  );
}

function Editor({ file }: { file: FileName }) {
  return (
    <div className="flex h-full flex-col bg-[#0c0d10]">
      <div className="flex shrink-0 border-b border-white/[0.06] bg-[#0f1013] text-[12px]">
        <span className="border-r border-white/[0.06] border-t-2 border-t-sky-400 bg-[#0c0d10] px-4 py-2 text-zinc-100">{file}</span>
      </div>
      <pre className="min-h-0 flex-1 overflow-hidden px-4 py-3 font-mono text-[12.5px] leading-[1.75]">
        {FILES[file].map((line, i) => (
          <div key={i} className="flex">
            <span className="mr-4 w-4 shrink-0 select-none text-right text-zinc-700">{i + 1}</span>
            <span>
              {line.map(([text, tone], j) => (
                <span key={j} className={TONE[tone]}>
                  {text}
                </span>
              ))}
            </span>
          </div>
        ))}
      </pre>
    </div>
  );
}

function Terminal() {
  return (
    <div className="h-full overflow-hidden bg-[#08090b] px-4 py-3 font-mono text-[12px] leading-[1.8] text-zinc-400">
      <p>
        <span className="text-emerald-400">~/studio</span> <span className="text-zinc-600">$</span> npm run dev
      </p>
      <p className="text-zinc-500">ready in 412ms, listening on port 3000</p>
      <p>
        <span className="text-sky-300">compiled</span> /components in 96ms
      </p>
    </div>
  );
}

export default function SplitPaneDemo() {
  const [file, setFile] = useState<FileName>("split-pane.tsx");
  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <SplitPane
        className="h-[420px] w-full max-w-[880px] rounded-[20px] bg-[#0c0d10] shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_30px_80px_-24px_rgba(0,0,0,0.85)]"
        panes={[
          { id: "Explorer", defaultSize: 26, minSize: 14, maxSize: 42, collapsible: true, content: <Explorer file={file} onPick={setFile} /> },
          {
            id: "Workspace",
            defaultSize: 74,
            content: (
              <SplitPane
                direction="vertical"
                className="h-full"
                panes={[
                  { id: "Editor", defaultSize: 68, minSize: 25, content: <Editor file={file} /> },
                  { id: "Terminal", defaultSize: 32, minSize: 12, collapsible: true, content: <Terminal /> },
                ]}
              />
            ),
          },
        ]}
      />
    </div>
  );
}
