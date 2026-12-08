"use client";

import React, { useState } from "react";
import { ConfirmDialog } from "./confirm-dialog";

export default function ConfirmDialogDemo() {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <div className="dark flex flex-col items-center justify-center gap-4 px-4 py-4 sm:px-8">
      <ConfirmDialog
        mode="inline"
        title="Delete workspace"
        confirmPhrase="acme-prod"
        confirmLabel="Delete workspace"
      />

      <button
        type="button"
        onClick={() => setModalOpen(true)}
        className="inline-flex cursor-pointer items-center rounded-xl border border-line bg-tile px-3 py-1.5 text-[12.5px] font-medium text-ink-2 transition-colors hover:text-ink"
      >
        Open as modal overlay
      </button>

      <ConfirmDialog
        mode="modal"
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Delete workspace"
        confirmPhrase="acme-prod"
        confirmLabel="Delete workspace"
      />
    </div>
  );
}
