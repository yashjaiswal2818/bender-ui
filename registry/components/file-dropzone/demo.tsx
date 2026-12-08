"use client";

import React, { useState } from "react";
import { Plus } from "lucide-react";
import { FileDropzone, type DropzoneFileItem } from "./file-dropzone";

const INITIAL_FILES: DropzoneFileItem[] = [
  {
    id: "seed-1",
    name: "design-tokens.json",
    size: 14820,
    progress: 100,
    status: "complete",
  },
  {
    id: "seed-2",
    name: "preview-card.webp",
    size: 184320,
    progress: 100,
    status: "complete",
  },
];

const SAMPLES = [
  { name: "invoice-q4.pdf", size: 412800 },
  { name: "architecture.svg", size: 68400 },
  { name: "release-notes.md", size: 6140 },
];

export default function FileDropzoneDemo() {
  const [runKey, setRunKey] = useState(0);
  const [sampleIdx, setSampleIdx] = useState(0);
  const [seed, setSeed] = useState<DropzoneFileItem[]>(INITIAL_FILES);

  const simulateDrop = () => {
    const sample = SAMPLES[sampleIdx % SAMPLES.length];
    setSampleIdx((i) => i + 1);
    setSeed((prev) => [
      {
        id: `sim-${Date.now()}`,
        name: sample.name,
        size: sample.size,
        progress: 100,
        status: "complete",
      },
      ...prev.slice(0, 3),
    ]);
    setRunKey((k) => k + 1);
  };

  return (
    <div className="dark flex flex-col items-center justify-center gap-5 px-4 py-6 sm:px-8">
      <FileDropzone key={runKey} defaultFiles={seed} />

      <button
        type="button"
        onClick={simulateDrop}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-tile px-3 py-1.5 text-[12.5px] font-medium text-ink-2 transition-colors hover:text-ink"
      >
        <Plus className="h-3.5 w-3.5" />
        Simulate sample file
      </button>
    </div>
  );
}
