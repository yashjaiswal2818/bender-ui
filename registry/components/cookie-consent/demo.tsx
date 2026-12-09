"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { CookieConsent, openCookieSettings, type CookiePreferences } from "./cookie-consent";

export default function CookieConsentDemo() {
  const [prefs, setPrefs] = useState<CookiePreferences | null>(null);
  const [run, setRun] = useState(0);

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-8">
      <div className="w-full max-w-[860px] overflow-hidden rounded-[18px] bg-[#0b0b0d] shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_30px_80px_-24px_rgba(0,0,0,0.85)]">
        {/* Browser chrome */}
        <div className="flex items-center gap-3 border-b border-white/[0.06] bg-[#111114] px-4 py-2.5">
          <span className="flex gap-1.5">
            {["#f87171", "#fbbf24", "#34d399"].map((c) => (
              <span key={c} className="h-2.5 w-2.5 rounded-full opacity-60" style={{ background: c }} />
            ))}
          </span>
          <span className="mx-auto rounded-md bg-white/[0.04] px-16 py-1 text-[11px] text-zinc-500">northbeam.app</span>
          <button
            type="button"
            onClick={() => {
              setPrefs(null);
              setRun((r) => r + 1);
            }}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] text-zinc-500 transition-colors hover:bg-white/[0.05] hover:text-zinc-200"
          >
            <RotateCcw className="h-3 w-3" />
            Replay
          </button>
        </div>

        {/* Page */}
        <div className="relative h-[500px] overflow-hidden">
          <div className="absolute inset-0 bg-[radial-gradient(70%_60%_at_50%_0%,rgba(251,191,36,0.10),transparent_70%)]" />
          <nav className="relative flex items-center justify-between px-8 py-5 text-[12.5px] text-zinc-400">
            <span className="font-display text-[15px] font-semibold tracking-[-0.02em] text-zinc-100">Northbeam</span>
            <span className="hidden gap-6 sm:flex">
              <span>Product</span>
              <span>Pricing</span>
              <span>Customers</span>
            </span>
            <span className="rounded-full bg-zinc-100 px-3 py-1.5 text-[12px] font-semibold text-zinc-900">Get started</span>
          </nav>
          <div className="relative mx-auto mt-12 max-w-[520px] px-6 text-center">
            <h3 className="font-display text-[34px] font-semibold leading-[1.05] tracking-[-0.04em] text-zinc-50">Plan, build and ship in one place.</h3>
            <p className="mx-auto mt-4 max-w-[400px] text-[14px] leading-relaxed text-zinc-400">
              The workspace for product teams that would rather be shipping than updating status docs.
            </p>
            <div className="mt-6 flex justify-center gap-2">
              <span className="rounded-full bg-zinc-100 px-4 py-2 text-[12.5px] font-semibold text-zinc-900">Start free</span>
              <span className="rounded-full px-4 py-2 text-[12.5px] font-semibold text-zinc-300 ring-1 ring-white/10">Book a demo</span>
            </div>
          </div>

          {/* Footer with the settings link every site needs */}
          <footer className="absolute inset-x-0 bottom-0 flex items-center justify-between border-t border-white/[0.06] px-8 py-4 text-[11.5px] text-zinc-500">
            <span>© 2026 Northbeam</span>
            <span className="flex items-center gap-4">
              <AnimatePresence mode="popLayout">
                {prefs && (
                  <motion.span
                    key={JSON.stringify(prefs)}
                    initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -6, filter: "blur(4px)" }}
                    className="hidden items-center gap-1.5 sm:flex"
                  >
                    {Object.entries(prefs).map(([k, v]) => (
                      <span key={k} className={cn("rounded-full px-2 py-0.5 text-[10.5px] font-medium capitalize", v ? "bg-emerald-400/10 text-emerald-300" : "bg-white/[0.05] text-zinc-500")}>
                        {k}
                      </span>
                    ))}
                  </motion.span>
                )}
              </AnimatePresence>
              <span>Privacy</span>
              <button type="button" onClick={openCookieSettings} className="cursor-pointer underline decoration-zinc-700 underline-offset-2 transition-colors hover:text-zinc-200">
                Cookie settings
              </button>
            </span>
          </footer>

          <CookieConsent key={run} contained storageKey={null} policyHref="#" onChange={setPrefs} className="sm:bottom-16" />
        </div>
      </div>
    </div>
  );
}
