"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Coffee, Footprints, Navigation, Search, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { DetentSheet } from "./detent-sheet";

const PLACES = [
  { id: "a", name: "Kaffebrenneriet", area: "Grünerløkka", walk: 4, rating: 4.8, open: "Open until 18:00", x: 34, y: 30, tone: "from-amber-200 to-orange-300" },
  { id: "b", name: "Tim Wendelboe", area: "Grüners gate", walk: 7, rating: 4.9, open: "Open until 17:00", x: 66, y: 22, tone: "from-stone-200 to-stone-400" },
  { id: "c", name: "Supreme Roastworks", area: "Thorvald Meyers", walk: 11, rating: 4.7, open: "Closes soon", x: 72, y: 46, tone: "from-rose-200 to-rose-300" },
  { id: "d", name: "Hendrix Ibsen", area: "Vulkan", walk: 14, rating: 4.6, open: "Open until 22:00", x: 22, y: 52, tone: "from-emerald-200 to-teal-300" },
  { id: "e", name: "Fuglen", area: "Universitetsgata", walk: 19, rating: 4.7, open: "Open until 23:00", x: 52, y: 60, tone: "from-sky-200 to-indigo-300" },
];

function MapBehind({ selected, onPin }: { selected: string; onPin: (id: string) => void }) {
  return (
    <div className="absolute inset-0 bg-[#e8e4da]">
      <svg viewBox="0 0 100 180" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        {/* water */}
        <path d="M-5 120 C 20 110, 30 135, 55 128 S 90 140, 110 125 L 110 190 L -5 190 Z" fill="#b9d3e0" />
        {/* park */}
        <path d="M8 62 L 30 58 L 36 76 L 14 84 Z" fill="#c8dbb4" />
        <path d="M60 78 L 84 72 L 90 92 L 64 96 Z" fill="#c8dbb4" />
        {/* blocks */}
        {Array.from({ length: 9 }).map((_, r) =>
          Array.from({ length: 6 }).map((__, c) => (
            <rect key={`${r}-${c}`} x={c * 17 + 2} y={r * 13 + 2} width={13} height={9.5} rx={1.2} fill="#ddd8cc" opacity={(r * 7 + c * 3) % 5 === 0 ? 0 : 1} />
          ))
        )}
        {/* main roads */}
        <path d="M-5 40 L 105 28" stroke="#fff" strokeWidth="3.2" />
        <path d="M40 -5 L 52 190" stroke="#fff" strokeWidth="3.2" />
        <path d="M-5 100 C 30 92, 60 104, 105 90" stroke="#f6e3a8" strokeWidth="3.6" />
        <path d="M-5 40 L 105 28" stroke="#e5e0d4" strokeWidth="0.4" strokeDasharray="2 2" />
      </svg>

      {/* You */}
      <div className="absolute left-[46%] top-[40%]">
        <span className="absolute -inset-4 animate-ping rounded-full bg-blue-500/20 [animation-duration:2.4s] motion-reduce:hidden" />
        <span className="relative block h-3.5 w-3.5 rounded-full border-[2.5px] border-white bg-blue-500 shadow-[0_2px_6px_rgba(0,0,0,0.35)]" />
      </div>

      {PLACES.map((p, i) => {
        const active = p.id === selected;
        return (
          <motion.button
            key={p.id}
            type="button"
            aria-label={p.name}
            onClick={() => onPin(p.id)}
            initial={{ y: -14, opacity: 0 }}
            animate={{ y: 0, opacity: 1, scale: active ? 1.18 : 1 }}
            transition={{ type: "spring", bounce: 0.5, visualDuration: 0.45, delay: 0.15 + i * 0.06 }}
            className="absolute -translate-x-1/2 -translate-y-full cursor-pointer"
            style={{ left: `${p.x}%`, top: `${p.y}%`, zIndex: active ? 2 : 1 }}
          >
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full rounded-br-none rotate-45 shadow-[0_4px_10px_rgba(0,0,0,0.25)] transition-colors",
                active ? "bg-zinc-900" : "bg-white"
              )}
            >
              <Coffee className={cn("h-3.5 w-3.5 -rotate-45", active ? "text-amber-300" : "text-zinc-700")} />
            </span>
          </motion.button>
        );
      })}
    </div>
  );
}

export default function DetentSheetDemo() {
  const [detent, setDetent] = useState(1);
  const [selected, setSelected] = useState("a");
  const sel = PLACES.find((p) => p.id === selected)!;

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-8">
      {/* Phone */}
      <div className="rounded-[46px] bg-[linear-gradient(160deg,#3f3f46,#18181b)] p-[9px] shadow-[inset_0_1px_0_rgba(255,255,255,0.15),0_0_0_1px_rgba(0,0,0,0.8),0_40px_80px_-20px_rgba(0,0,0,0.9)]">
        <div className="relative overflow-hidden rounded-[38px]">
          <div className="pointer-events-none absolute left-1/2 top-2.5 z-30 h-[26px] w-[92px] -translate-x-1/2 rounded-full bg-black" />
          <DetentSheet
            className="h-[600px] w-[300px]"
            label="Nearby coffee"
            detent={detent}
            onDetentChange={setDetent}
            behind={<MapBehind selected={selected} onPin={(id) => { setSelected(id); setDetent(1); }} />}
            header={
              <div className="flex h-9 items-center gap-2 rounded-[11px] bg-zinc-800/80 px-3 text-[13px] text-zinc-500">
                <Search className="h-3.5 w-3.5" />
                Search coffee nearby
              </div>
            }
          >
            {/* Selected */}
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.div
                key={sel.id}
                initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -6, filter: "blur(4px)", transition: { duration: 0.12 } }}
                transition={{ type: "spring", bounce: 0.15, visualDuration: 0.35 }}
                className="pt-2"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-display text-[19px] font-semibold tracking-[-0.025em] text-zinc-50">{sel.name}</h3>
                    <p className="mt-0.5 text-[12px] text-zinc-400">
                      {sel.area} · <span className={sel.open === "Closes soon" ? "text-amber-400" : "text-emerald-400"}>{sel.open}</span>
                    </p>
                  </div>
                  <span className="flex items-center gap-1 rounded-full bg-white/[0.06] px-2 py-0.5 text-[11.5px] font-medium tabular-nums text-zinc-200">
                    <Star className="h-3 w-3 fill-amber-300 text-amber-300" />
                    {sel.rating}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] bg-blue-500 text-[13px] font-semibold text-white active:scale-[0.98]">
                    <Navigation className="h-3.5 w-3.5 fill-white" />
                    {sel.walk} min
                  </button>
                  <button type="button" className="flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[12px] bg-white/[0.07] text-[13px] font-semibold text-zinc-100 active:scale-[0.98]">
                    <Footprints className="h-3.5 w-3.5" />
                    Walk with
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>

            <div className="mb-2 mt-5 font-mono text-[9.5px] uppercase tracking-[0.18em] text-zinc-500">Nearby · {PLACES.length} places</div>
            <ul className="pb-8">
              {PLACES.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                   
                    onClick={() => setSelected(p.id)}
                    className={cn(
                      "flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-2 py-2 text-left transition-colors",
                      p.id === selected ? "bg-white/[0.06]" : "hover:bg-white/[0.03]"
                    )}
                  >
                    <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-gradient-to-br", p.tone)}>
                      <Coffee className="h-4 w-4 text-zinc-800/70" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-medium text-zinc-100">{p.name}</span>
                      <span className="block truncate text-[11.5px] text-zinc-500">
                        {p.walk} min walk · {p.area}
                      </span>
                    </span>
                    <span className="text-[11.5px] tabular-nums text-zinc-400">{p.rating}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="pb-10 text-center text-[11px] text-zinc-600">Pull down to see the map</p>
          </DetentSheet>
        </div>
      </div>
    </div>
  );
}
