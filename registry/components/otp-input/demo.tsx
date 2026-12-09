"use client";

import React, { useState } from "react";
import { Check, RotateCcw } from "lucide-react";
import { OtpInput, type OtpInputStatus } from "./otp-input";

const DEMO_CODE = "482910";

export default function OtpInputDemo() {
  const [code, setCode] = useState("482");
  const [status, setStatus] = useState<OtpInputStatus>("idle");

  const handleChange = (next: string) => {
    setCode(next);
    if (next.length < 6) setStatus("idle");
  };

  const handleComplete = (finalCode: string) => {
    setStatus(finalCode === DEMO_CODE ? "success" : "error");
  };

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-8">
      <div
        className="relative isolate flex w-full max-w-[560px] flex-col items-center gap-7 overflow-hidden rounded-[28px] px-6 pb-10 pt-8 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_0_0_1px_rgba(0,0,0,0.5),0_30px_80px_-24px_rgba(0,0,0,0.8)] justify-center"
        style={{ background: "radial-gradient(90% 70% at 50% 0%, rgba(255,138,76,0.30), transparent 70%), linear-gradient(180deg, #4d1e10, #170805)" }}
      >
        {/* Film grain keeps the colour from looking flat */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 opacity-[0.18] mix-blend-overlay" style={{ backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")" }} />
        <header className="w-full text-center">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em]" style={{ color: "rgba(255,138,76,0.85)" }}>Two-step sign-in</p>
          <h3 className="mt-1.5 font-display text-[20px] font-semibold tracking-[-0.025em] text-white">Enter the code we sent to •• 47</h3>
        </header>
      <OtpInput
        value={code}
        onChange={handleChange}
        onComplete={handleComplete}
        status={status}
      />

      <div className="flex flex-wrap items-center justify-center gap-2 text-[12.5px]">
        <button
          type="button"
          onClick={() => {
            setCode(DEMO_CODE);
            setStatus("success");
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black/25 px-3.5 ring-1 ring-white/10 backdrop-blur py-1.5 font-medium text-white/80 transition-colors hover:text-white"
        >
          <Check className="h-3.5 w-3.5 text-emerald-400" />
          Fill valid ({DEMO_CODE})
        </button>

        <button
          type="button"
          onClick={() => {
            setCode("999999");
            setStatus("error");
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black/25 px-3.5 ring-1 ring-white/10 backdrop-blur py-1.5 font-medium text-white/80 transition-colors hover:text-white"
        >
          Trigger error
        </button>

        <button
          type="button"
          onClick={() => {
            setCode("");
            setStatus("idle");
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-black/25 px-3.5 ring-1 ring-white/10 backdrop-blur py-1.5 font-medium text-white/65 transition-colors hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Clear
        </button>
      </div>
      </div>
    </div>
  );
}
