"use client";

import React from "react";
import { PaymentCard } from "./payment-card";

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export default function PaymentCardDemo() {
  return (
    <div className="flex w-full items-center justify-center px-4 py-10">
      <div className="w-full max-w-[880px] rounded-[26px] bg-[#f6f5f2] p-6 shadow-[0_0_0_1px_rgba(28,25,23,0.06),0_30px_80px_-28px_rgba(0,0,0,0.6)] sm:p-8">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-[12px] text-stone-500">Studio Pro, billed yearly</p>
            <h3 className="font-display text-[24px] font-semibold tracking-[-0.025em] text-stone-900">Payment details</h3>
          </div>
          <p className="font-display text-[24px] font-semibold tracking-[-0.03em] text-stone-900">$48.00</p>
        </div>
        <PaymentCard layout="split" amount="$48.00" defaultValues={{ name: "Alex Rivera", number: "4242424242424242" }} onSubmit={() => wait(1400)} />
        <p className="mt-5 text-center text-[12px] leading-relaxed text-stone-500">
          This form sends nothing anywhere. Try the test number with any future date and any 3 digits, or type 378282246310005 for the American Express layout.
        </p>
      </div>
    </div>
  );
}
