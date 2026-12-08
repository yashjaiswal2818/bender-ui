"use client";

import React, { useState } from "react";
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
    label: "Audit logs retention",
    values: { starter: "7 days", pro: "90 days", enterprise: "365 days" },
  },
];

export default function PlanMatrixDemo() {
  const [variant, setVariant] = useState<PlanMatrixVariant>("highlighted");

  return (
    <div className="dark flex w-full flex-col items-center justify-center gap-5 px-3 py-4 sm:px-6">
      <PlanMatrix plans={PLANS} rows={ROWS} variant={variant} />

      <div
        role="group"
        aria-label="Table style"
        className="inline-flex items-center rounded-xl border border-line bg-tile p-1"
      >
        {(
          [
            { id: "highlighted", label: "Highlighted" },
            { id: "flat", label: "Flat" },
          ] as const
        ).map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setVariant(v.id)}
            className={cn(
              "cursor-pointer rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition-colors",
              variant === v.id
                ? "bg-surface text-ink ring-1 ring-line-2"
                : "text-ink-3 hover:text-ink"
            )}
          >
            {v.label}
          </button>
        ))}
      </div>
    </div>
  );
}
