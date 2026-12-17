"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { PhoneInput, formatDigits, isPossible, parseE164 } from "./phone-input";

const SAMPLES = [
  { label: "India", value: "+919876543210" },
  { label: "UK", value: "+447911123456" },
  { label: "Germany", value: "+4930901820" },
  { label: "US", value: "+14155552671" },
] as const;

const PREFERRED = ["US", "IN", "GB", "DE", "AE", "SG", "AU", "CA"];

export default function PhoneInputDemo() {
  const [phone, setPhone] = useState("");
  const parsed = phone ? parseE164(phone) : null;
  const info = parsed
    ? {
        digits: parsed.digits,
        possible: isPossible(parsed.country, parsed.digits),
        international: `+${parsed.country.dial} ${formatDigits(parsed.digits, parsed.country.tpl)}`,
      }
    : null;

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-[560px] flex-col gap-5 rounded-[26px] bg-[#0d0d10] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:p-6">
        <div>
          <p className="text-[12px] font-medium text-zinc-500">Phone input</p>
          <p className="mt-0.5 font-display text-[22px] font-semibold leading-tight tracking-[-0.03em] text-zinc-50">
            Type a number, or paste one with its country code
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[12.5px] font-medium text-zinc-300">Delivery contact</span>
          <PhoneInput value={phone} onChange={setPhone} preferred={PREFERRED} name="phone" label="Delivery contact number" />
          <p className="text-[12px] leading-relaxed text-zinc-500">
            Pasting <span className="font-mono text-zinc-300">+49 30 901820</span> switches to Germany by itself. A leading{" "}
            <span className="font-mono text-zinc-300">0</span> is dropped for you.
          </p>
        </div>

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/[0.06]">
          <dt className="text-[12px] text-zinc-500">Sent to your server</dt>
          <dd data-phone-e164 className="min-h-[1.25rem] font-mono text-[13px] tabular-nums text-zinc-100">
            {phone || <span className="text-zinc-600">nothing yet</span>}
          </dd>
          <dt className="text-[12px] text-zinc-500">Written for another country</dt>
          <dd data-phone-intl className="min-h-[1.25rem] font-mono text-[13px] tabular-nums text-zinc-300">
            {info?.international || <span className="text-zinc-600">nothing yet</span>}
          </dd>
          <dt className="text-[12px] text-zinc-500">Length</dt>
          <dd data-phone-length className="text-[13px] text-zinc-300">
            {info?.digits ? (
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11.5px] font-medium",
                  info.possible ? "bg-emerald-400/15 text-emerald-200" : "bg-amber-400/15 text-amber-200",
                )}
              >
                {info.digits.length} digits, {info.possible ? "a possible length" : "not a length this country uses"}
              </span>
            ) : (
              <span className="text-zinc-600">nothing yet</span>
            )}
          </dd>
        </dl>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-zinc-500">Fill with</span>
          {SAMPLES.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => setPhone(s.value)}
              className="rounded-full bg-white/[0.06] px-3 py-1 text-[12.5px] font-medium text-zinc-200 outline-none ring-1 ring-white/[0.08] transition-colors hover:bg-white/[0.11] focus-visible:ring-2 focus-visible:ring-indigo-400/80"
            >
              {s.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setPhone("")}
            className="rounded-full px-3 py-1 text-[12.5px] font-medium text-zinc-500 outline-none transition-colors hover:text-zinc-200 focus-visible:ring-2 focus-visible:ring-indigo-400/80"
          >
            Clear
          </button>
        </div>
      </div>
    </div>
  );
}
