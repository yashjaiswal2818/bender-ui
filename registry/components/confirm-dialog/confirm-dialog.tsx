"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertTriangle, Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ConfirmDialogProps {
  /** Controlled open state (used in modal mode) */
  open?: boolean;
  /** Called when open state changes */
  onOpenChange?: (open: boolean) => void;
  /** Render as a floating modal overlay or inline preview card */
  mode?: "modal" | "inline";
  /** Dialog heading */
  title?: string;
  /** Supporting warning copy */
  description?: string;
  /** Optional phrase the user must type to unlock confirmation */
  confirmPhrase?: string;
  /** Primary confirm button label */
  confirmLabel?: string;
  /** Cancel button label */
  cancelLabel?: string;
  /** Destructive red styling vs. neutral default */
  destructive?: boolean;
  /** Called when the user confirms */
  onConfirm?: () => void;
  /** Additional CSS classes */
  className?: string;
}

export function ConfirmDialog({
  open: controlledOpen,
  onOpenChange,
  mode = "modal",
  title = "Delete workspace",
  description = "This permanently removes all deployments, environment variables, and logs. This action cannot be undone.",
  confirmPhrase,
  confirmLabel = "Delete workspace",
  cancelLabel = "Cancel",
  destructive = true,
  onConfirm,
  className,
}: ConfirmDialogProps) {
  const reduce = Boolean(useReducedMotion());
  const inputRef = useRef<HTMLInputElement>(null);

  const [internalOpen, setInternalOpen] = useState(mode === "inline");
  const [typed, setTyped] = useState("");
  const [confirmed, setConfirmed] = useState(false);

  const isOpen = mode === "inline" ? true : (controlledOpen ?? internalOpen);
  const canConfirm = !confirmPhrase || typed.trim() === confirmPhrase;

  const close = () => {
    setInternalOpen(false);
    onOpenChange?.(false);
    setTyped("");
    setConfirmed(false);
  };

  useEffect(() => {
    if (mode !== "modal" || !isOpen) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, mode]);

  const handleConfirm = () => {
    if (!canConfirm) return;
    setConfirmed(true);
    onConfirm?.();
    if (mode === "modal") {
      window.setTimeout(close, 750);
    } else {
      window.setTimeout(() => {
        setConfirmed(false);
        setTyped("");
      }, 1300);
    }
  };

  const card = (
    <div
      role="alertdialog"
      aria-modal={mode === "modal" || undefined}
      aria-label={title}
      className={cn(
        "w-full max-w-[420px] overflow-hidden rounded-2xl border border-zinc-200/90 bg-white text-zinc-900 shadow-[0_20px_50px_rgba(0,0,0,0.16)] dark:border-white/12 dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_24px_60px_rgba(0,0,0,0.65)]",
        className
      )}
    >
      <div className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "grid h-9 w-9 shrink-0 place-items-center rounded-xl",
                destructive
                  ? "bg-rose-500/12 text-rose-600 dark:text-rose-400"
                  : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
              )}
            >
              <AlertTriangle className="h-4 w-4" />
            </span>
            <h3 className="font-display text-[16px] font-semibold tracking-[-0.015em] text-zinc-950 dark:text-white">
              {title}
            </h3>
          </div>

          {mode === "modal" && (
            <button
              type="button"
              aria-label="Close dialog"
              onClick={close}
              className="grid h-7 w-7 cursor-pointer place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <p className="mt-3 text-[13.5px] leading-relaxed text-zinc-500 dark:text-zinc-400">
          {description}
        </p>

        {confirmPhrase && (
          <div className="mt-4">
            <label className="block text-[12px] text-zinc-500 dark:text-zinc-400">
              Type{" "}
              <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[11.5px] font-semibold text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">
                {confirmPhrase}
              </code>{" "}
              to confirm
            </label>
            <input
              ref={inputRef}
              type="text"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && canConfirm) handleConfirm();
              }}
              placeholder={confirmPhrase}
              autoComplete="off"
              spellCheck={false}
              className="mt-2 h-9.5 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-[13px] text-zinc-950 placeholder:text-zinc-400 focus:border-zinc-400 focus:outline-none dark:border-white/12 dark:bg-zinc-950/60 dark:text-white dark:placeholder:text-zinc-600 dark:focus:border-white/30"
            />
          </div>
        )}
      </div>

      <div className="flex items-center justify-end gap-2 border-t border-zinc-200/80 bg-zinc-50/70 px-5 py-3 dark:border-white/10 dark:bg-white/[0.02]">
        <button
          type="button"
          onClick={close}
          className="h-8.5 cursor-pointer rounded-xl border border-zinc-200 bg-white px-3.5 text-[13px] font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-white/10 dark:bg-zinc-800/80 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
        >
          {cancelLabel}
        </button>

        <button
          type="button"
          disabled={!canConfirm || confirmed}
          onClick={handleConfirm}
          className={cn(
            "inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 text-[13px] font-medium transition-all disabled:cursor-not-allowed disabled:opacity-40",
            confirmed
              ? "bg-emerald-600 text-white"
              : destructive
                ? "bg-rose-600 text-white hover:bg-rose-500"
                : "bg-zinc-950 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950"
          )}
        >
          {confirmed ? (
            <>
              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
              Deleted
            </>
          ) : (
            confirmLabel
          )}
        </button>
      </div>
    </div>
  );

  if (mode === "inline") return card;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={close}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-[2px]"
        >
          <motion.div
            initial={
              reduce ? { opacity: 1 } : { opacity: 0, scale: 0.95, y: 8 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6 }
            }
            transition={{ type: "spring", stiffness: 460, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px]"
          >
            {card}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
