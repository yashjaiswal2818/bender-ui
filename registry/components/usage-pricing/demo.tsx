"use client";

import React from "react";
import { UsagePricing, type PricingTier } from "./usage-pricing";

const TIERS: PricingTier[] = [{ upTo: 100_000, price: 0.4 }, { upTo: 1_000_000, price: 0.25 }, { upTo: 10_000_000, price: 0.12 }, { price: 0.06 }];

export default function UsagePricingDemo() {
  return (
    <div className="flex w-full items-center justify-center px-4 py-10">
      <UsagePricing className="max-w-[640px]" tiers={TIERS} base={19} max={50_000_000} step={1000} unit="requests" defaultValue={2_400_000} yearlyDiscount={20} cta="Start building" />
    </div>
  );
}
