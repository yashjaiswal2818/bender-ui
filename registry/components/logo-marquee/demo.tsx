"use client";

import React from "react";
import {
  Box,
  Compass,
  Cpu,
  Globe,
  Hexagon,
  Layers,
  Shield,
  Triangle,
} from "lucide-react";
import { LogoMarquee, type LogoMarqueeItem } from "./logo-marquee";

const BRANDS: LogoMarqueeItem[] = [
  { id: "northstar", name: "Northstar", icon: <Compass className="h-4 w-4" /> },
  { id: "kestrel", name: "Kestrel", icon: <Triangle className="h-4 w-4" /> },
  { id: "monolith", name: "Monolith", icon: <Box className="h-4 w-4" /> },
  { id: "lattice", name: "Lattice", icon: <Hexagon className="h-4 w-4" /> },
  { id: "strata", name: "Strata", icon: <Layers className="h-4 w-4" /> },
  { id: "veridian", name: "Veridian", icon: <Globe className="h-4 w-4" /> },
  { id: "bastion", name: "Bastion", icon: <Shield className="h-4 w-4" /> },
  { id: "foundry", name: "Foundry", icon: <Cpu className="h-4 w-4" /> },
];

export default function LogoMarqueeDemo() {
  return (
    <div className="dark flex w-full flex-col items-center justify-center gap-3 px-4 py-6 sm:px-8">
      <LogoMarquee
        heading="Used by product teams shipping daily"
        items={BRANDS}
        durationSeconds={24}
      />
    </div>
  );
}
