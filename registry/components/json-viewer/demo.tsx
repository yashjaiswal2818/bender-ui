"use client";

import React, { useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { JsonViewer } from "./json-viewer";

// the data lives outside the component, so its reference stays the same between renders
const ORDER = {
  id: "ord_4821",
  object: "order",
  status: "paid",
  livemode: false,
  amount: 4800,
  currency: "usd",
  created: "2026-12-23T09:41:12.000Z",
  customer: {
    id: "cus_91f2",
    name: "Ada Okafor",
    email: "ada@example.com",
    vip: true,
    address: { line1: "12 Marine Drive", city: "Mumbai", postal_code: "400020", country: "IN" },
  },
  items: [
    { sku: "studio-12m", name: "Studio plan, 12 months", quantity: 1, unit_amount: 4200, tags: ["plan", "annual"] },
    { sku: "seat-extra", name: "Extra seat", quantity: 1, unit_amount: 600, tags: ["seat"] },
  ],
  payment: {
    method: "card",
    brand: "visa",
    last4: "4242",
    three_d_secure: null,
    receipt_url: "https://example.com/receipts/rcpt_77e1",
  },
  metadata: {
    campaign: "winter-launch",
    theme_color: "#6366f1",
    referrer: null,
    notes: "Leave at the front desk. Ring twice, the bell is quiet and the courier sometimes misses it entirely.",
  },
  refunds: [],
  discounts: {},
};

const CONFIG = {
  name: "storefront",
  version: "3.14.0",
  private: true,
  scripts: { dev: "next dev", build: "next build", test: "vitest run", lint: "eslint ." },
  dependencies: { next: "16.4.3", react: "19.3.0", "react-dom": "19.3.0", zod: "^4.1.0" },
  features: { checkout: { enabled: true, rollout: 0.25, regions: ["IN", "SG", "AE"] }, search: { enabled: false, rollout: 0 } },
  limits: { requestsPerMinute: 600, maxUploadMb: 25, timeoutMs: 8000 },
  "release-channel": "beta",
};

const PLANS = ["free", "pro", "team", "enterprise"];
const CITIES = ["Mumbai", "Lagos", "Berlin", "Austin", "Osaka", "Lima", "Cairo", "Oslo"];

function makeBig() {
  let seed = 7;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  return Array.from({ length: 20000 }, (_, i) => ({
    id: i + 1,
    handle: `user-${i + 1}`,
    plan: PLANS[Math.floor(rnd() * PLANS.length)],
    active: rnd() > 0.2,
    score: Math.round(rnd() * 1000) / 10,
    address: { city: CITIES[Math.floor(rnd() * CITIES.length)], zip: String(10000 + Math.floor(rnd() * 89999)) },
    tags: Array.from({ length: Math.floor(rnd() * 3) }, () => PLANS[Math.floor(rnd() * PLANS.length)]),
  }));
}

type Tab = "order" | "config" | "big";
const TABS: { id: Tab; label: string }[] = [
  { id: "order", label: "Order" },
  { id: "config", label: "Config" },
  { id: "big", label: "20,000 users" },
];

export default function JsonViewerDemo() {
  const [tab, setTab] = useState<Tab>("order");
  const [big, setBig] = useState<ReturnType<typeof makeBig> | null>(null);
  const pick = (t: Tab) => {
    if (t === "big" && !big) setBig(makeBig());
    setTab(t);
  };
  const data = tab === "order" ? ORDER : tab === "config" ? CONFIG : big;

  return (
    <MotionConfig reducedMotion="user">
      <div className="dark flex w-full items-center justify-center px-4 py-10">
        <div className="flex w-full max-w-[820px] flex-col gap-5 rounded-[26px] bg-[#0d0d10] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[12px] font-medium text-zinc-500">JSON viewer</p>
              <p className="mt-0.5 font-display text-[22px] font-semibold leading-tight tracking-[-0.03em] text-zinc-50">What the API actually sent</p>
            </div>
            <div role="radiogroup" aria-label="Payload" className="flex gap-0.5 rounded-2xl bg-white/[0.04] p-1 ring-1 ring-white/[0.06]">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={t.id === tab}
                  onClick={() => pick(t.id)}
                  className={cn(
                    "relative rounded-xl px-3.5 py-1.5 text-[12.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/80",
                    t.id === tab ? "text-zinc-50" : "text-zinc-400 hover:text-zinc-200",
                  )}
                >
                  {t.id === tab ? <motion.span layoutId="json-tab" className="absolute inset-0 rounded-xl bg-white/[0.1]" transition={{ type: "spring", stiffness: 500, damping: 38 }} /> : null}
                  <span className="relative">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {data ? <JsonViewer key={tab} data={data} defaultExpandDepth={tab === "big" ? 1 : 2} label={`${TABS.find((t) => t.id === tab)?.label} payload`} height={400} /> : null}

          <p className="text-[12px] leading-relaxed text-zinc-500">
            {tab === "big"
              ? "Twenty thousand objects, and only the lines you can see are drawn. Search for “user-19999”, or open one and press c to copy it."
              : "Search finds keys and values and opens what holds them. Click a row for its path, or press c to copy a value and p to copy its path."}
          </p>
        </div>
      </div>
    </MotionConfig>
  );
}
