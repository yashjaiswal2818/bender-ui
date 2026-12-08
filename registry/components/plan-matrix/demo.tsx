"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import {
  PlanMatrix,
  type PlanColumn,
  type PlanFeatureRow,
  type PlanMatrixVariant,
} from "./plan-matrix";

const PLANS: PlanColumn[] = [
  { id: "starter", name: "Starter", monthly: 0, yearly: 0 },
  { id: "pro", name: "Pro", monthly: 29, yearly: 23, featured: true },
  { id: "enterprise", name: "Enterprise", monthly: "Custom", yearly: "Custom" },
];

const ROWS: PlanFeatureRow[] = [
  {
    label: "Edge deployments",
    values: { starter: true, pro: true, enterprise: true },
  },
  {
    label: "Team seats",
    values: { starter: "1", pro: "Up to 10", enterprise: "Unlimited" },
  },
  {
    label: "Preview URLs per PR",
    values: { starter: true, pro: true, enterprise: true },
  },
  {
    label: "SSO & SAML",
    values: { starter: false, pro: false, enterprise: true },
  },
  {
    label: "Analytics events / mo",
    values: { starter: "50k", pro: "5M", enterprise: "Unlimited" },
  },
  {
    label: "Priority support",
    values: { starter: false, pro: true, enterprise: true },
  },
  {
    label: "Audit log retention",
    values: { starter: "7 days", pro: "90 days", enterprise: "365 days" },
  },
];

export default function PlanMatrixDemo() {
  const [variant, setVariant] = useState<PlanMatrixVariant>("highlighted");

  return (
    <div className="dark flex w-full flex-col items-center justify-center gap-6 px-3 py-8 sm:px-6">
      <PlanMatrix plans={PLANS} rows={ROWS} variant={variant} />

      <div
        role="radiogroup"
        aria-label="Table style"
        className="inline-flex items-center rounded-full bg-zinc-950 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.08)]"
      >
        {(
          [
            { id: "highlighted", label: "Highlighted" },
            { id: "flat", label: "Flat" },
          ] as const
        ).map((v) => {
          const active = variant === v.id;
          return (
            <button
              key={v.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setVariant(v.id)}
              className={cn(
                "relative cursor-pointer rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-zinc-400",
                active ? "text-zinc-950" : "text-zinc-400 hover:text-zinc-200"
              )}
            >
              {active && (
                <motion.span
                  layoutId="plan-matrix-variant"
                  transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }}
                  className="absolute inset-0 rounded-full bg-zinc-100"
                />
              )}
              <span className="relative">{v.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
