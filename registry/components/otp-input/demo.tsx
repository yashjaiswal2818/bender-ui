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
        style={{ background: "radial-gradient(70% 55% at 50% 0%, rgba(255,138,76,0.09), transparent 70%), linear-gradient(180deg, #1b1b1e, #121214)" }}
      >
        <header className="w-full text-center">
          <h3 className="font-display text-[20px] font-semibold tracking-[-0.025em] text-white">Enter the code we sent to •• 47</h3>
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
