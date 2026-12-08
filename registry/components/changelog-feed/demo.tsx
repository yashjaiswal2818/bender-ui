"use client";

import React from "react";
import { ChangelogFeed, type ChangelogEntry } from "./changelog-feed";

const ENTRIES: ChangelogEntry[] = [
  {
    id: "v2.4",
    version: "v2.4",
    date: "Dec 4",
    tag: "Feature",
    title: "Regional edge caching",
    summary: "Static assets now replicate automatically across 38 edge POPs.",
    details: [
      "Zero-config stale-while-revalidate headers on all build outputs.",
      "Per-route cache purge available from CLI and dashboard.",
    ],
  },
  {
    id: "v2.3",
    version: "v2.3",
    date: "Nov 19",
    tag: "Improvement",
    title: "Faster cold-start bundles",
    summary: "Trimmed server runtime overhead by 34% across Node and Edge targets.",
    details: [
      "Tree-shook unused locale tables from default middleware.",
      "Reduced median TTFB from 42 ms down to 26 ms.",
    ],
  },
  {
    id: "v2.2",
    version: "v2.2",
    date: "Nov 6",
    tag: "Fix",
    title: "Webhook retry backoff",
    summary: "Resolved duplicate delivery when endpoints returned HTTP 429.",
    details: [
      "Added jittered exponential backoff with idempotency keys.",
    ],
  },
];

export default function ChangelogFeedDemo() {
  return (
    <div className="dark flex w-full items-center justify-center px-3 py-4 sm:px-6">
      <ChangelogFeed entries={ENTRIES} />
    </div>
  );
}
