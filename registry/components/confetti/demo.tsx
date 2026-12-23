"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Check, CloudRain, Flame, Sparkles, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { Confetti, type ConfettiHandle, type ConfettiPreset, type ConfettiShape } from "./confetti";

type Phase = "idle" | "paying" | "paid";

const PRESETS: { id: ConfettiPreset; label: string; icon: React.ReactNode }[] = [
  { id: "burst", label: "Burst", icon: <Sparkles className="size-3.5" aria-hidden /> },
  { id: "cannons", label: "Cannons", icon: <Zap className="size-3.5" aria-hidden /> },
  { id: "fireworks", label: "Fireworks", icon: <Flame className="size-3.5" aria-hidden /> },
  { id: "rain", label: "Rain", icon: <CloudRain className="size-3.5" aria-hidden /> },
];

const SHAPES: { id: ConfettiShape; label: string }[] = [
  { id: "square", label: "Squares" },
  { id: "strip", label: "Ribbons" },
  { id: "circle", label: "Dots" },
  { id: "star", label: "Stars" },
];

const ITEMS = [
  { name: "Studio plan, 12 months", price: "$42.00" },
  { name: "Extra seat", price: "$6.00" },
];

export default function ConfettiDemo() {
  const confetti = useRef<ConfettiHandle>(null);
  const payRef = useRef<HTMLButtonElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [phase, setPhase] = useState<Phase>("idle");
  const [shapes, setShapes] = useState<ConfettiShape[]>(["square", "strip", "circle"]);
  const [count, setCount] = useState(120);

  useEffect(() => () => clearTimeout(timer.current), []);

  const pay = () => {
    if (phase !== "idle") return;
    setPhase("paying");
    timer.current = setTimeout(() => {
      setPhase("paid");
      confetti.current?.fire({ from: payRef.current, preset: "burst", particleCount: count, shapes, spread: 80 });
    }, 900);
  };

  const toggleShape = (id: ConfettiShape) =>
    setShapes((cur) => (cur.includes(id) ? (cur.length > 1 ? cur.filter((s) => s !== id) : cur) : [...cur, id]));

  return (
    <MotionConfig reducedMotion="user">
      <div className="dark flex w-full items-center justify-center px-4 py-10">
        <div
          className="relative isolate flex min-h-[480px] w-full max-w-[820px] flex-col overflow-hidden rounded-[26px] bg-[#0d0d10] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:p-7"
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("button,input,label,a")) return;
            confetti.current?.fire({ from: { left: e.clientX, top: e.clientY, width: 0, height: 0 }, particleCount: Math.round(count * 0.6), shapes, spread: 360, startVelocity: 640, gravity: 700 });
          }}
        >
          <div aria-hidden className="pointer-events-none absolute -top-32 left-1/2 h-72 w-[520px] -translate-x-1/2 rounded-full bg-indigo-500/[0.14] blur-3xl" />
          <Confetti ref={confetti} fill="parent" className="z-20" />

          <div className="relative z-10 flex items-center justify-between">
            <p className="text-[12px] font-medium text-zinc-500">Confetti</p>
            <p className="text-[12px] text-zinc-600">Click anywhere on this card</p>
          </div>

          <div className="relative z-10 mx-auto mt-5 w-full max-w-[380px] rounded-2xl bg-white/[0.03] p-5 ring-1 ring-white/[0.07]">
            <div className="flex items-center justify-between">
              <p className="font-display text-[19px] font-semibold tracking-[-0.03em] text-zinc-50">Order #4821</p>
              <span
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-medium ring-1 transition-colors",
                  phase === "paid" ? "bg-emerald-400/10 text-emerald-300 ring-emerald-400/25" : "bg-white/[0.04] text-zinc-400 ring-white/[0.08]",
                )}
              >
                {phase === "paid" ? "Paid" : "Awaiting payment"}
              </span>
            </div>

            <ul className="mt-4 divide-y divide-white/[0.06] text-[13px]">
              {ITEMS.map((it) => (
                <li key={it.name} className="flex items-center justify-between py-2.5">
                  <span className="text-zinc-300">{it.name}</span>
                  <span className="tabular-nums text-zinc-400">{it.price}</span>
                </li>
              ))}
              <li className="flex items-center justify-between pt-3">
                <span className="font-medium text-zinc-100">Total</span>
                <span className="font-display text-[18px] font-semibold tabular-nums tracking-[-0.02em] text-zinc-50">$48.00</span>
              </li>
            </ul>

            <button
              ref={payRef}
              type="button"
              onClick={phase === "paid" ? () => setPhase("idle") : pay}
              disabled={phase === "paying"}
              className={cn(
                "relative mt-5 flex h-11 w-full items-center justify-center overflow-hidden rounded-xl text-[14px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-300/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0d10]",
                phase === "paid" ? "bg-emerald-400 text-emerald-950 hover:bg-emerald-300" : "bg-indigo-500 text-white hover:bg-indigo-400 disabled:opacity-90",
              )}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={phase}
                  initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -12, filter: "blur(4px)" }}
                  transition={{ type: "spring", stiffness: 520, damping: 34 }}
                  className="flex items-center gap-2"
                >
                  {phase === "paying" ? (
                    <>
                      <motion.span
                        aria-hidden
                        className="size-4 rounded-full border-2 border-white/30 border-t-white"
                        animate={{ rotate: 360 }}
                        transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }}
                      />
                      Processing
                    </>
                  ) : phase === "paid" ? (
                    <>
                      <Check className="size-4" strokeWidth={3} aria-hidden />
                      Paid, start over
                    </>
                  ) : (
                    "Pay $48.00"
                  )}
                </motion.span>
              </AnimatePresence>
            </button>
            <p role="status" className="mt-3 min-h-[18px] text-center text-[12px] text-zinc-500">
              {phase === "paid" ? "Payment received. A receipt is on its way." : phase === "paying" ? "Contacting your bank" : "You will not be charged in this demo."}
            </p>
          </div>

          <div className="relative z-10 mt-auto flex flex-col gap-4 pt-6">
            <div className="flex flex-wrap items-center justify-center gap-2" role="group" aria-label="Patterns">
              {PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={(e) => confetti.current?.fire({ preset: p.id, particleCount: count, shapes, from: p.id === "burst" ? e.currentTarget : undefined })}
                  className="flex items-center gap-1.5 rounded-xl bg-white/[0.05] px-3.5 py-2 text-[12.5px] font-medium text-zinc-200 outline-none ring-1 ring-white/[0.08] transition-colors hover:bg-white/[0.09] focus-visible:ring-2 focus-visible:ring-indigo-400/80"
                >
                  {p.icon}
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-white/[0.06] pt-4">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Piece shapes">
                {SHAPES.map((s) => {
                  const on = shapes.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggleShape(s.id)}
                      className={cn(
                        "rounded-lg px-2.5 py-1.5 text-[12px] font-medium outline-none ring-1 transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/80",
                        on ? "bg-indigo-500/15 text-indigo-200 ring-indigo-400/30" : "bg-transparent text-zinc-500 ring-white/[0.08] hover:text-zinc-300",
                      )}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
              <label className="flex items-center gap-3 text-[12px] text-zinc-400">
                Pieces
                <input
                  type="range"
                  min={20}
                  max={300}
                  step={10}
                  value={count}
                  onChange={(e) => setCount(Number(e.target.value))}
                  className="h-1.5 w-32 cursor-pointer accent-indigo-400"
                />
                <span className="w-8 tabular-nums text-zinc-300">{count}</span>
              </label>
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
