"use client";

import React from "react";
import { Database, GitBranch, Globe, Layers, Webhook } from "lucide-react";
import { BeamFlow } from "./beam-flow";

export default function BeamFlowDemo() {
  return (
    <div className="dark flex w-full items-center justify-center px-3 py-6 sm:px-6">
      <BeamFlow
        sources={[
          {
            id: "git",
            label: "Git",
            color: "#38bdf8",
            icon: <GitBranch className="h-3.5 w-3.5 text-sky-400" />,
          },
          {
            id: "db",
            label: "Postgres",
            color: "#a78bfa",
            icon: <Database className="h-3.5 w-3.5 text-violet-400" />,
          },
          {
            id: "hook",
            label: "Webhooks",
            color: "#fbbf24",
            icon: <Webhook className="h-3.5 w-3.5 text-amber-400" />,
          },
        ]}
        hub={{
          id: "router",
          label: "Edge Router",
          icon: <Layers className="h-5 w-5" />,
        }}
        target={{
          id: "users",
          label: "Edge",
          icon: <Globe className="h-4 w-4" />,
        }}
      />
    </div>
  );
}
