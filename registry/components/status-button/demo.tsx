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
    <div className="dark flex w-full items-center justify-center px-4 py-8">
      <div
        className="relative isolate flex w-full max-w-[560px] flex-col items-center gap-7 overflow-hidden rounded-[28px] px-6 pb-10 pt-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_0_1px_rgba(0,0,0,0.5),0_30px_80px_-24px_rgba(0,0,0,0.8)] justify-center"
        style={{ background: "radial-gradient(90% 70% at 50% 0%, rgba(61,220,132,0.30), transparent 70%), linear-gradient(180deg, #124030, #06150f)" }}
      >
        {/* Film grain keeps the colour from looking flat */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-[0.18] mix-blend-overlay" style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")" }} />
        <header className="w-full text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "rgba(61,220,132,0.85)" }}>Async actions</p>
          <h3 className="mt-1.5 font-display text-[20px] font-semibold tracking-[-0.025em] text-white">One button, every state</h3>
        </header>
      <div className="flex min-h-[56px] items-center justify-center">
        <StatusButton state={state} onClick={runFlow} />
      </div>

      <div
        role="group"
        aria-label="Inspect state"
        className="inline-flex items-center rounded-full bg-black/25 p-1 ring-1 ring-white/10 backdrop-blur"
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
              "cursor-pointer rounded-full px-3 py-1.5 text-[12.5px] font-medium transition-colors",
              state === s.id
                ? "bg-white text-zinc-900 shadow-[0_2px_10px_rgba(0,0,0,0.3)]"
                : "text-white/65 hover:text-white"
            )}
          >
            {s.label}
          </button>
        ))}
      </div>
      </div>
    </div>
  );
}
