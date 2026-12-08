"use client";

import React from "react";
import { Database, GitBranch, Globe, Layers, Webhook } from "lucide-react";
import { BeamFlow } from "./beam-flow";

export default function BeamFlowDemo() {
  return (
    <div className="dark flex w-full items-center justify-center px-3 py-8 sm:px-6">
      <BeamFlow
        sources={[
          { id: "git", label: "GitHub", meta: "push · main", color: "#38bdf8", icon: <GitBranch className="h-3.5 w-3.5" /> },
          { id: "db", label: "Postgres", meta: "wal · 42 ms", color: "#a78bfa", icon: <Database className="h-3.5 w-3.5" /> },
          { id: "hook", label: "Webhooks", meta: "stripe · 3/s", color: "#fbbf24", icon: <Webhook className="h-3.5 w-3.5" /> },
        ]}
        hub={{ id: "router", label: "Edge router", icon: <Layers className="h-6 w-6" strokeWidth={1.8} /> }}
        target={{ id: "edge", label: "38 regions", meta: "1.2k req/s", color: "#34d399", icon: <Globe className="h-3.5 w-3.5" /> }}
      />
    </div>
  );
}
