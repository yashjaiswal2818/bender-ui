"use client";

import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { StatusButton, type StatusButtonState } from "./status-button";

const STATES: readonly { id: StatusButtonState; label: string }[] = [
  { id: "idle", label: "Idle" },
  { id: "loading", label: "Loading" },
  { id: "success", label: "Success" },
  { id: "error", label: "Error" },
];

export default function StatusButtonDemo() {
  const [state, setState] = useState<StatusButtonState>("idle");
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const runFlow = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    setState("loading");
    timerRef.current = window.setTimeout(() => {
      setState("success");
      timerRef.current = window.setTimeout(() => {
        setState("idle");
      }, 1600);
    }, 950);
  };

  return (
    <div className="dark flex flex-col items-center justify-center gap-8 px-4 py-8 sm:px-8">
      <div className="flex min-h-[56px] items-center justify-center">
        <StatusButton state={state} onClick={runFlow} />
      </div>

      <div
        role="group"
        aria-label="Inspect state"
        className="inline-flex items-center rounded-xl border border-line bg-tile p-1"
      >
        {STATES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              if (timerRef.current !== null) window.clearTimeout(timerRef.current);
              setState(s.id);
            }}
            className={cn(
              "cursor-pointer rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors",
              state === s.id
                ? "bg-surface text-ink ring-1 ring-line-2"
                : "text-ink-3 hover:text-ink"
            )}
          >
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
