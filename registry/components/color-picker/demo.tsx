"use client";

import React, { useState } from "react";
import { motion } from "motion/react";
import { Check } from "lucide-react";
import { ColorPicker, contrastRatio, parseColor, type ColorValue } from "./color-picker";

export default function ColorPickerDemo() {
  const [color, setColor] = useState<ColorValue>(() => parseColor("#4f46e5") as ColorValue);
  const [on, setOn] = useState(true);

  // The text colour that reads best on the chosen brand colour.
  const solid = `#${[color.rgb.r, color.rgb.g, color.rgb.b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;
  const white = contrastRatio(solid, "#ffffff");
  const black = contrastRatio(solid, "#000000");
  const ink = white >= black ? "#ffffff" : "#09090b";
  const best = Math.max(white, black);

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-[720px] flex-col gap-6 rounded-[26px] bg-[#0d0d10] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:flex-row md:items-stretch md:p-6">
        <ColorPicker defaultValue="#4f46e5" onChange={setColor} className="md:shrink-0" />

        <div className="flex min-w-0 flex-1 flex-col justify-between gap-5">
          <div>
            <p className="text-[12px] font-medium text-zinc-500">Brand colour, live</p>
            <p className="mt-1 font-display text-[26px] font-semibold leading-none tracking-[-0.03em] text-zinc-50">Pay in one tap</p>
            <p className="mt-2 text-[13px] leading-relaxed text-zinc-400">
              Every swatch below follows the picker. The button text flips between white and black on its own, whichever reads better.
            </p>
          </div>

          <div className="flex flex-col gap-4 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/[0.06]">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                className="rounded-full px-5 py-2.5 text-[13.5px] font-semibold outline-none transition-transform active:scale-[0.97]"
                style={{ background: color.hex, color: ink }}
              >
                Pay $48.00
              </button>
              <button
                type="button"
                className="rounded-full px-5 py-2.5 text-[13.5px] font-semibold outline-none transition-transform active:scale-[0.97]"
                style={{ color: solid, boxShadow: `inset 0 0 0 1.5px ${color.hex}` }}
              >
                Save for later
              </button>
              <span
                className="rounded-full px-2.5 py-1 text-[11.5px] font-semibold"
                style={{ background: `rgb(${color.rgb.r} ${color.rgb.g} ${color.rgb.b} / 0.16)`, color: solid }}
              >
                New
              </span>
            </div>

            <div>
              <div className="mb-1.5 flex justify-between text-[11.5px] text-zinc-500">
                <span>Storage</span>
                <span className="tabular-nums">68%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/[0.08]">
                <motion.div className="h-full rounded-full" initial={false} animate={{ width: "68%" }} style={{ background: color.hex }} />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[13px] text-zinc-300">Email me receipts</span>
              <button
                type="button"
                role="switch"
                aria-checked={on}
                aria-label="Email me receipts"
                onClick={() => setOn(!on)}
                className="relative h-6 w-10 rounded-full outline-none transition-colors focus-visible:ring-2 focus-visible:ring-white/40"
                style={{ background: on ? color.hex : "rgba(255,255,255,0.14)" }}
              >
                <span
                  className="absolute left-0.5 top-0.5 grid h-5 w-5 place-items-center rounded-full bg-white shadow transition-transform"
                  style={{ transform: on ? "translateX(16px)" : "translateX(0)" }}
                >
                  {on ? <Check className="h-3 w-3" style={{ color: solid }} strokeWidth={3} /> : null}
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[12px] text-zinc-500">
            <span>
              <span className="text-zinc-600">--brand:</span> <span className="text-zinc-200">{color.hex}</span>
            </span>
            <span>
              text on brand: <span className="text-zinc-200">{white >= black ? "white" : "black"}</span>{" "}
              <span className="tabular-nums text-zinc-400">{best.toFixed(1)}:1</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
