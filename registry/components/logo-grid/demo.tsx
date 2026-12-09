"use client";

import React from "react";
import { Aperture, Atom, Boxes, Cloudy, Command, Feather, Flame, Gem, Hexagon, Infinity as InfinityIcon, Leaf, Orbit, Triangle, Waves } from "lucide-react";
import { LogoGrid, type GridLogo } from "./logo-grid";

// Made-up companies for the demo. Swap in your customers' marks.
const mark = (Icon: React.ElementType, name: string, cls = "") => ({
  name,
  logo: (
    <span className={`flex items-center gap-2 text-[17px] font-semibold tracking-[-0.03em] ${cls}`}>
      <Icon className="h-5 w-5" strokeWidth={2.2} />
      {name}
    </span>
  ),
});

const LOGOS: GridLogo[] = [
  mark(Hexagon, "Hexwell"),
  mark(Orbit, "Orbital", "font-mono text-[15px] uppercase tracking-[0.08em]"),
  mark(Leaf, "Fernway", "font-serif italic text-[19px]"),
  mark(Triangle, "Northbeam"),
  mark(Waves, "Tidal", "tracking-[0.02em]"),
  mark(Gem, "Facet", "font-display text-[19px]"),
  mark(Flame, "Kiln", "uppercase tracking-[0.18em] text-[14px]"),
  mark(Feather, "Quill", "font-serif text-[19px]"),
  mark(Atom, "Particle"),
  mark(Boxes, "Stackyard", "font-mono text-[15px]"),
  mark(Aperture, "Lumen", "font-display"),
  mark(Cloudy, "Nimbus", "italic"),
  mark(Command, "Keystone", "uppercase tracking-[0.14em] text-[14px]"),
  mark(InfinityIcon, "Loop", "font-display text-[20px]"),
];

export default function LogoGridDemo() {
  return (
    <div className="dark w-full px-6 py-12 sm:px-10">
      <div className="mx-auto max-w-[860px]">
        <p className="text-center text-[13px] text-zinc-500">
          Trusted by <span className="font-semibold text-zinc-200">4,000+</span> teams, from seed-stage to public
        </p>
        <LogoGrid className="mt-6" logos={LOGOS} />
      </div>
    </div>
  );
}
