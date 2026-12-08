"use client";

import React from "react";
import { SignaturePad } from "./signature-pad";

export default function SignaturePadDemo() {
  return (
    <div className="dark flex w-full items-center justify-center px-3 py-5 sm:px-6">
      <SignaturePad
        signerLabel="Elena Vance · CTO"
        documentRef="MSA-2026-041"
      />
    </div>
  );
}
