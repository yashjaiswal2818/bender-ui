"use client";

import React from "react";
import { Globe, Lock, Zap } from "lucide-react";
import { SpotlightCard } from "./spotlight-card";

const FEATURES = [
  {
    title: "Edge caching",
    body: "Serve static and dynamic responses from 38 regions with sub-30ms TTFB.",
    metric: "24 ms",
    icon: Globe,
    tint: "rgba(56, 189, 248, 0.12)",
    border: "rgba(56, 189, 248, 0.45)",
  },
  {
    title: "Zero-config TLS",
    body: "Automatic certificate provisioning and renewal for every custom domain.",
    metric: "TLS 1.3",
    icon: Lock,
    tint: "rgba(52, 211, 153, 0.12)",
    border: "rgba(52, 211, 153, 0.45)",
  },
  {
    title: "Instant rollbacks",
    body: "Every deployment is immutable. Revert production in a single click.",
    metric: "0.4 s",
    icon: Zap,
    tint: "rgba(251, 191, 36, 0.12)",
    border: "rgba(251, 191, 36, 0.45)",
  },
] as const;

export default function SpotlightCardDemo() {
  return (
    <div className="dark grid w-full grid-cols-1 gap-3.5 px-3 py-8 sm:grid-cols-3 sm:px-6">
      {FEATURES.map((item) => {
        const Icon = item.icon;
        return (
          <SpotlightCard
            key={item.title}
            spotlightColor={item.tint}
            borderColor={item.border}
            className="flex flex-col justify-between gap-5"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-zinc-800/90 text-zinc-200">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="font-mono text-[11.5px] tabular-nums text-zinc-400">
                  {item.metric}
                </span>
              </div>
              <h3 className="mt-4 font-display text-[15.5px] font-semibold tracking-[-0.015em] text-white">
                {item.title}
              </h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-zinc-400">
                {item.body}
              </p>
            </div>
          </SpotlightCard>
        );
      })}
    </div>
  );
}
