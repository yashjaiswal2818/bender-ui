"use client";

import React from "react";
import { ActivityHeatmap } from "./activity-heatmap";

export default function ActivityHeatmapDemo() {
  return (
    <div className="dark flex w-full items-center justify-center px-3 py-5 sm:px-6">
      <ActivityHeatmap title="Production Deploys" unit="deploys" />
    </div>
  );
}
