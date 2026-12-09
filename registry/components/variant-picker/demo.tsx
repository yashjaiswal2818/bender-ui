"use client";

import React from "react";
import { VariantPicker, type ProductVariant } from "./variant-picker";

const VARIANTS: ProductVariant[] = [
  { id: "tomato", name: "Tomato", color: "#e5492f" },
  { id: "marigold", name: "Marigold", color: "#f2b632" },
  { id: "sage", name: "Sage", color: "#7fa37a" },
  { id: "lagoon", name: "Lagoon", color: "#1f7a8c" },
  { id: "plum", name: "Plum", color: "#6b2d5c", price: "$148" },
  { id: "chalk", name: "Chalk", color: "#e9e4da", soldOut: true },
];

/** A pair of over-ear headphones drawn in SVG and tinted per variant. */
function Headphones({ color }: { color: string }) {
  const id = color.slice(1);
  return (
    <svg viewBox="0 0 240 240" className="h-full max-h-[260px] w-auto drop-shadow-[0_30px_30px_rgba(0,0,0,0.28)]" aria-hidden="true">
      <defs>
        <linearGradient id={`band-${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#000" stopOpacity="0.25" />
        </linearGradient>
        <radialGradient id={`cup-${id}`} cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.3" />
        </radialGradient>
      </defs>
      {/* headband */}
      <path d="M48 132 C 48 52, 192 52, 192 132" fill="none" stroke={color} strokeWidth="18" strokeLinecap="round" />
      <path d="M48 132 C 48 52, 192 52, 192 132" fill="none" stroke={`url(#band-${id})`} strokeWidth="18" strokeLinecap="round" />
      <path d="M62 120 C 66 72, 174 72, 178 120" fill="none" stroke="#1c1917" strokeOpacity="0.55" strokeWidth="8" strokeLinecap="round" />
      {/* sliders */}
      <rect x="40" y="118" width="16" height="30" rx="5" fill="#d6d3d1" />
      <rect x="184" y="118" width="16" height="30" rx="5" fill="#d6d3d1" />
      {/* cups */}
      {[48, 192].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy="170" rx="32" ry="42" fill={color} />
          <ellipse cx={cx} cy="170" rx="32" ry="42" fill={`url(#cup-${id})`} />
          <ellipse cx={cx + (cx < 120 ? 10 : -10)} cy="170" rx="14" ry="26" fill="#1c1917" fillOpacity="0.5" />
        </g>
      ))}
    </svg>
  );
}

export default function VariantPickerDemo() {
  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="w-full max-w-[380px]">
        <VariantPicker
          title="Field Cans 2"
          subtitle="Wireless over-ear · 40h battery"
          price="$129"
          variants={VARIANTS}
          defaultValue="tomato"
          renderProduct={(v) => <Headphones color={v.color} />}
        />
      </div>
    </div>
  );
}
