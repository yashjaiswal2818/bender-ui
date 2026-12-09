"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Coffee, Footprints, Navigation, Search, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { DetentSheet } from "./detent-sheet";

// Map coordinates live in a 100 × 180 viewBox that is twice the phone's width and 1.8× its height,
// so the map can pan to any café without showing an edge.
const PLACES = [
  { id: "a", name: "Kaffebrenneriet", area: "Grünerløkka", walk: 4, rating: 4.8, open: "Open until 18:00", vx: 40, vy: 66, tone: "from-amber-200 to-orange-300" },
  { id: "b", name: "Tim Wendelboe", area: "Grüners gate", walk: 7, rating: 4.9, open: "Open until 17:00", vx: 62, vy: 60, tone: "from-stone-200 to-stone-400" },
  { id: "c", name: "Supreme Roastworks", area: "Thorvald Meyers", walk: 11, rating: 4.7, open: "Closes soon", vx: 64, vy: 93, tone: "from-rose-200 to-rose-300" },
  { id: "d", name: "Hendrix Ibsen", area: "Vulkan", walk: 14, rating: 4.6, open: "Open until 22:00", vx: 33, vy: 96, tone: "from-emerald-200 to-teal-300" },
  { id: "e", name: "Fuglen", area: "Universitetsgata", walk: 19, rating: 4.7, open: "Open until 23:00", vx: 53, vy: 106, tone: "from-sky-200 to-indigo-300" },
];
const YOU = { vx: 48, vy: 81 };
const pct = (vx: number, vy: number) => ({ left: `${vx}%`, top: `${vy / 1.8}%` });

function MapBehind({ selected, onPin }: { selected: string; onPin: (id: string) => void }) {
  const sel = PLACES.find((p) => p.id === selected)!;
  // Walk along the streets: across, then up or down.
  const route = `M ${YOU.vx} ${YOU.vy} L ${sel.vx} ${YOU.vy} L ${sel.vx} ${sel.vy}`;
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#ece7df]">
      <motion.div
        className="absolute left-[-50%] top-[-40%] h-[180%] w-[200%]"
        initial={false}
        animate={{ x: `${50 - sel.vx}%`, y: `${38.9 - sel.vy / 1.8}%` }}
        transition={{ type: "spring", stiffness: 120, damping: 22 }}
      >
        <svg viewBox="0 0 100 180" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <rect width="100" height="180" fill="#ece7df" />
          {/* side streets */}
          <g stroke="#fbf9f5" strokeWidth="0.9">
            {Array.from({ length: 17 }).map((_, i) => (
              <path key={`h${i}`} d={`M -5 ${i * 11 + 3} L 105 ${i * 11 + 1}`} />
            ))}
            {Array.from({ length: 10 }).map((_, i) => (
              <path key={`v${i}`} d={`M ${i * 11 + 4} -5 L ${i * 11 + 6} 185`} />
            ))}
          </g>
          {/* parks */}
          <path d="M 14 50 L 30 47 L 33 62 L 17 66 Z" fill="#cfe3bd" />
          <path d="M 72 100 L 90 97 L 93 116 L 75 119 Z" fill="#cfe3bd" />
          <circle cx="24" cy="57" r="1.4" fill="#b9d6a3" />
          <circle cx="82" cy="108" r="1.6" fill="#b9d6a3" />
          {/* river */}
          <path d="M -5 136 C 20 124, 40 148, 62 136 S 92 142, 105 130 L 105 146 C 90 156, 70 150, 60 152 S 20 140, -5 152 Z" fill="#a9d0e0" />
          {/* main roads */}
          <g strokeLinecap="round" fill="none">
            <path d="M -5 44 L 105 38" stroke="#e2dccf" strokeWidth="3.4" />
            <path d="M -5 44 L 105 38" stroke="#fff" strokeWidth="2.6" />
            <path d="M 45 -5 L 51 185" stroke="#e2dccf" strokeWidth="3.4" />
            <path d="M 45 -5 L 51 185" stroke="#fff" strokeWidth="2.6" />
            <path d="M -5 116 L 105 122" stroke="#e2dccf" strokeWidth="3.4" />
            <path d="M -5 116 L 105 122" stroke="#fff" strokeWidth="2.6" />
            <path d="M -5 78 C 30 70, 62 88, 105 74" stroke="#e8cf7a" strokeWidth="3.8" />
            <path d="M -5 78 C 30 70, 62 88, 105 74" stroke="#fbe6a0" strokeWidth="3" />
          </g>
          {/* labels */}
          <g fontFamily="ui-sans-serif, system-ui" fontWeight="600" fill="#9b9488" fontSize="1.9" letterSpacing="0.05">
            <text x="49.6" y="92" transform="rotate(88 49.6 92)">MARKVEIEN</text>
            <text x="58" y="40.2" transform="rotate(-3 58 40.2)">THORVALD MEYERS GATE</text>
            <text x="70" y="119.8" transform="rotate(3 70 119.8)">STORGATA</text>
            <text x="18" y="58.5" fill="#7fa36a" fontSize="1.7">BIRKELUNDEN</text>
          </g>
          <text x="26" y="143" fontFamily="ui-serif, Georgia" fontStyle="italic" fontSize="2.4" fill="#5f93aa">Akerselva</text>
          {/* route */}
          <motion.path
            key={sel.id}
            d={route}
            fill="none"
            stroke="#fff"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.25 }}
          />
          <motion.path
            key={`${sel.id}-line`}
            d={route}
            fill="none"
            stroke="#3b82f6"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1], delay: 0.25 }}
          />
        </svg>

        {/* You */}
        <div className="absolute" style={pct(YOU.vx, YOU.vy)}>
          <span className="absolute -left-5 -top-5 h-10 w-10 animate-ping rounded-full bg-blue-500/20 [animation-duration:2.4s] motion-reduce:hidden" />
          <span className="absolute -left-[7px] -top-[7px] block h-3.5 w-3.5 rounded-full border-[2.5px] border-white bg-blue-500 shadow-[0_2px_6px_rgba(0,0,0,0.35)]" />
        </div>

        {PLACES.map((p, i) => {
          const active = p.id === selected;
          return (
            <motion.button
              key={p.id}
              type="button"
              aria-label={p.name}
              aria-pressed={active}
              onClick={() => onPin(p.id)}
              initial={{ y: -14, opacity: 0 }}
              animate={{ y: 0, opacity: 1, scale: active ? 1.15 : 1 }}
              transition={{ type: "spring", bounce: 0.5, visualDuration: 0.45, delay: 0.15 + i * 0.06 }}
              className="absolute -ml-4 -mt-[38px] cursor-pointer origin-bottom"
              style={{ ...pct(p.vx, p.vy), zIndex: active ? 2 : 1 }}
            >
              <span
                className={cn(
                  "flex h-8 w-8 rotate-45 items-center justify-center rounded-full rounded-br-none shadow-[0_4px_10px_rgba(0,0,0,0.25)] transition-colors duration-300",
                  active ? "bg-zinc-900" : "bg-white"
                )}
              >
                <Coffee className={cn("h-3.5 w-3.5 -rotate-45 transition-colors duration-300", active ? "text-amber-300" : "text-zinc-700")} />
              </span>
            </motion.button>
          );
        })}
      </motion.div>

      {/* Status bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex h-12 items-center justify-between bg-gradient-to-b from-[#ece7df] via-[#ece7df]/70 to-transparent px-7 pb-1 text-[12px] font-semibold tracking-tight text-zinc-900">
        <span>9:41</span>
        <span className="flex items-center gap-1">
          <span className="flex items-end gap-[1.5px]">
            {[4, 6, 8, 10].map((h) => (
              <span key={h} className="w-[2.5px] rounded-[1px] bg-zinc-900" style={{ height: h }} />
            ))}
          </span>
          <span className="ml-1 h-[10px] w-[20px] rounded-[3px] border border-zinc-900/50 p-px">
            <span className="block h-full w-[72%] rounded-[1.5px] bg-zinc-900" />
          </span>
        </span>
      </div>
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
          <div className="pointer-events-none absolute bottom-2 left-1/2 z-30 h-[5px] w-[110px] -translate-x-1/2 rounded-full bg-white/80" />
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
