"use client";

import React, { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { MagneticButton } from "./magnetic-button";

export default function MagneticButtonDemo() {
  const [clicks, setClicks] = useState(0);

  return (
    <div className="dark flex flex-col items-center justify-center gap-7 px-4 py-8 sm:px-8">
      <div className="flex flex-wrap items-center justify-center gap-5">
        <MagneticButton onClick={() => setClicks((c) => c + 1)}>
          <span>Start building</span>
          <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </MagneticButton>

        <MagneticButton
          variant="outline"
          strength={0.42}
          onClick={() => setClicks((c) => c + 1)}
        >
          <span>View docs</span>
        </MagneticButton>
      </div>

      <p className="font-mono text-[12px] tabular-nums text-ink-3">
        {clicks === 0
          ? "Move your pointer around either button"
          : `Triggered ${clicks} ${clicks === 1 ? "time" : "times"}`}
      </p>
    </div>
  );
}
