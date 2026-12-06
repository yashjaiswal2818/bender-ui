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
    <div className="dark flex flex-col items-center justify-center gap-6 px-4 py-10 sm:px-8">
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
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-tile px-3 py-1.5 font-medium text-ink-2 transition-colors hover:text-ink"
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
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-tile px-3 py-1.5 font-medium text-ink-2 transition-colors hover:text-ink"
        >
          Trigger error
        </button>

        <button
          type="button"
          onClick={() => {
            setCode("");
            setStatus("idle");
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-tile px-3 py-1.5 font-medium text-ink-3 transition-colors hover:text-ink"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Clear
        </button>
      </div>
    </div>
  );
}
