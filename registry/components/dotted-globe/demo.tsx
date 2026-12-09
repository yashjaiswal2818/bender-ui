"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";
import { DottedGlobe, type GlobeArc, type GlobeMarker } from "./dotted-globe";

const REGIONS: (GlobeMarker & { id: string; ms: number })[] = [
  { id: "fra", label: "Frankfurt", lat: 50.1, lng: 8.7, ms: 12 },
  { id: "iad", label: "Virginia", lat: 38.9, lng: -77.4, ms: 18 },
  { id: "sfo", label: "San Francisco", lat: 37.8, lng: -122.4, ms: 21 },
  { id: "gru", label: "São Paulo", lat: -23.5, lng: -46.6, ms: 34 },
  { id: "bom", label: "Mumbai", lat: 19.1, lng: 72.9, ms: 27 },
  { id: "sin", label: "Singapore", lat: 1.35, lng: 103.8, ms: 24 },
  { id: "hnd", label: "Tokyo", lat: 35.7, lng: 139.7, ms: 19 },
  { id: "syd", label: "Sydney", lat: -33.9, lng: 151.2, ms: 31 },
];

const HUB = REGIONS[0];
const ARCS: GlobeArc[] = REGIONS.slice(1).map((r) => ({ from: [HUB.lat, HUB.lng], to: [r.lat, r.lng] }));

export default function DottedGlobeDemo() {
  const [active, setActive] = useState<string | null>(null);
  const focus = REGIONS.find((r) => r.id === active);

  return (
    <div className="dark w-full px-6 py-10 sm:px-10">
      <div className="mx-auto grid max-w-[960px] items-center gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div>
          <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-zinc-500">Edge network</p>
          <h2 className="mt-2 font-display text-[30px] font-semibold leading-[1.08] tracking-[-0.035em] text-zinc-50">
            Close to every user, wherever they are.
          </h2>
          <p className="mt-3 max-w-[360px] text-[14px] leading-relaxed text-zinc-400">
            Requests land in the nearest of 8 regions and replicate in under a second. Pick one to fly there.
          </p>
          <ul className="mt-6 grid grid-cols-2 gap-1">
            {REGIONS.map((r) => {
              const on = r.id === active;
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    onClick={() => setActive(on ? null : r.id)}
                    aria-pressed={on}
                    className={cn(
                      "relative flex w-full cursor-pointer items-center justify-between rounded-[10px] px-3 py-2 text-left text-[12.5px] transition-colors",
                      on ? "text-zinc-50" : "text-zinc-400 hover:bg-white/[0.03] hover:text-zinc-200"
                    )}
                  >
                    {on && (
                      <motion.span
                        layoutId="globe-region"
                        transition={{ type: "spring", bounce: 0.2, visualDuration: 0.35 }}
                        className="absolute inset-0 rounded-[10px] bg-white/[0.06] ring-1 ring-white/[0.08]"
                      />
                    )}
                    <span className="relative flex items-center gap-2">
                      <span className={cn("h-1.5 w-1.5 rounded-full", on ? "bg-amber-300 shadow-[0_0_8px_rgba(252,211,77,0.8)]" : "bg-zinc-600")} />
                      {r.label}
                    </span>
                    <span className="relative font-mono text-[11px] tabular-nums text-zinc-500">{r.ms}ms</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="mx-auto w-full max-w-[460px]">
          <DottedGlobe
            markers={REGIONS}
            arcs={ARCS}
            focus={focus ? [focus.lat, focus.lng] : null}
            label="Edge regions"
            className="text-zinc-400"
          />
        </div>
      </div>
    </div>
  );
}
