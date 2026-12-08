"use client";

import React, { useState } from "react";
import { MagneticSelect, type MagneticSelectOption } from "./magnetic-select";

const TOPICS: MagneticSelectOption[] = [
  { id: "design", label: "Design systems" },
  { id: "motion", label: "Motion" },
  { id: "type", label: "Typography" },
  { id: "webgl", label: "Shaders" },
  { id: "a11y", label: "Accessibility" },
  { id: "perf", label: "Performance" },
  { id: "audio", label: "Sound design" },
  { id: "layout", label: "Layout" },
];

export default function MagneticSelectDemo() {
  const [selected, setSelected] = useState<string[]>(["design", "motion"]);

  return (
    <div className="dark flex flex-col items-center justify-center gap-6 px-4 py-8 sm:px-8">
      <MagneticSelect
        options={TOPICS}
        value={selected}
        onValueChange={setSelected}
      />

      <p className="font-mono text-[12px] tabular-nums text-ink-3">
        {selected.length} selected
      </p>
    </div>
  );
}
