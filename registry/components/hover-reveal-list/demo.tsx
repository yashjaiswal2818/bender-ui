"use client";

import React, { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { HoverRevealList, type RevealItem } from "./hover-reveal-list";

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&h=675&q=75`;

const WORK: RevealItem[] = [
  { id: "w1", title: "Reine Harbour Cabins", meta: "Hospitality · 2026", image: photo("1569690262769-16c7bc5dbc65"), imageAlt: "Red fishing cabins in Reine under steep mountains" },
  { id: "w2", title: "Bryggen Wharf Studio", meta: "Workplace · 2025", image: photo("1723390601001-9bd8d5a29e4f"), imageAlt: "Painted wooden houses along the Bergen wharf" },
  { id: "w3", title: "Mykines Lookout", meta: "Public space · 2025", image: photo("1753252488398-2c6c5815e32b"), imageAlt: "Green cliffs of Mykines under cloud" },
  { id: "w4", title: "Tromsø Ferry Terminal", meta: "Civic · 2024", image: photo("1742458500183-7c5dd1ecd9eb"), imageAlt: "Tromsø harbour at dusk" },
  { id: "w5", title: "Vágar Lake House", meta: "Residential · 2024", image: photo("1724582980082-6753d3c54ede"), imageAlt: "Lake above the ocean on Vágar" },
  { id: "w6", title: "Lofoten Sauna", meta: "Residential · 2023", image: photo("1527004013197-933c4bb611b3"), imageAlt: "Red cabins by the water in Lofoten" },
];

export default function HoverRevealListDemo() {
  const [dark, setDark] = useState(false);
  return (
    <div className="flex w-full justify-center px-4 py-10">
      <div
        className={cn(
          "relative w-full max-w-[920px] rounded-[22px] px-7 pb-10 pt-8 transition-colors duration-500 sm:px-12",
          dark ? "bg-[#151412] text-stone-100 shadow-[0_0_0_1px_rgba(255,255,255,0.07)]" : "bg-[#f3f0ea] text-stone-900 shadow-[0_0_0_1px_rgba(28,25,23,0.07)]",
        )}
      >
        <div className="mb-8 flex items-end justify-between">
          <div>
            <p className="text-[12.5px] opacity-50">Halden &amp; Ro Architects</p>
            <h2 className="mt-1 text-[22px] font-semibold tracking-[-0.02em]">Selected work</h2>
          </div>
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            aria-label={dark ? "Light mode" : "Dark mode"}
            className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg opacity-60 transition hover:bg-current/[0.06] hover:opacity-100"
          >
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
        <HoverRevealList items={WORK} />
      </div>
    </div>
  );
}
