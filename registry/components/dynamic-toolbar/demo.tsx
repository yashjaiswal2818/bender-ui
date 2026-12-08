"use client";

import React from "react";
import { DynamicToolbar } from "./dynamic-toolbar";

export default function DynamicToolbarDemo() {
  return (
    <div className="dark flex min-h-[340px] w-full items-start justify-center px-4 pt-16 pb-10">
      <DynamicToolbar />
    </div>
  );
}
