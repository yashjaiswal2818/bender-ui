"use client";

import React, { useState } from "react";
import { Heart, Moon, Star, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { SnapCarousel } from "./snap-carousel";

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=800&h=900&q=72`;

const STAYS = [
  { title: "Rorbu by the harbour", place: "Reine, Norway", price: 182, rating: 4.94, img: photo("1569690262769-16c7bc5dbc65") },
  { title: "Wharf loft", place: "Bergen, Norway", price: 146, rating: 4.88, img: photo("1723390601001-9bd8d5a29e4f") },
  { title: "Cliffside cabin", place: "Mykines, Faroe Islands", price: 214, rating: 4.97, img: photo("1753252488398-2c6c5815e32b") },
  { title: "Harbour flat", place: "Tromsø, Norway", price: 128, rating: 4.81, img: photo("1742458500183-7c5dd1ecd9eb") },
  { title: "Lake house", place: "Vágar, Faroe Islands", price: 239, rating: 4.92, img: photo("1724582980082-6753d3c54ede") },
  { title: "Fisherman's sauna", place: "Lofoten, Norway", price: 167, rating: 4.9, img: photo("1527004013197-933c4bb611b3") },
];

export default function SnapCarouselDemo() {
  const [dark, setDark] = useState(false);
  const [saved, setSaved] = useState<number[]>([2]);

  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div className="relative w-full max-w-[860px] rounded-[24px] bg-[#f6f5f2] py-6 shadow-[0_0_0_1px_rgba(28,25,23,0.07)] dark:bg-[#0f0f0e] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.07)]">
        <SnapCarousel
          label="Stays in the north"
          items={STAYS}
          itemWidth="min(72%, 240px)"
          className="[&>div:first-child]:px-6"
          header={
            <div className="flex items-center gap-3">
              <div>
                <h3 className="text-[17px] font-semibold tracking-[-0.015em] text-stone-900 dark:text-stone-50">Stays in the north</h3>
                <p className="text-[12.5px] text-stone-500 dark:text-stone-400">Quiet places with a view of the water</p>
              </div>
              <button
                type="button"
                onClick={() => setDark((d) => !d)}
                aria-label={dark ? "Light mode" : "Dark mode"}
                className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-stone-500 transition-colors hover:bg-black/5 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100"
              >
                {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          }
          renderItem={(s, i) => (
            <article className="overflow-hidden rounded-2xl bg-white shadow-[0_0_0_1px_rgba(28,25,23,0.06),0_14px_30px_-18px_rgba(28,25,23,0.4)] dark:bg-stone-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]">
              <div className="relative aspect-[4/4.2] overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.img} alt={`${s.title} in ${s.place}`} draggable={false} className="h-full w-full object-cover" />
                <button
                  type="button"
                  aria-pressed={saved.includes(i)}
                  aria-label={saved.includes(i) ? "Remove from saved" : "Save"}
                  onClick={() => setSaved((v) => (v.includes(i) ? v.filter((x) => x !== i) : [...v, i]))}
                  className="absolute right-3 top-3 grid h-8 w-8 cursor-pointer place-items-center rounded-full bg-white/85 backdrop-blur transition-transform active:scale-90"
                >
                  <Heart className={cn("h-4 w-4", saved.includes(i) ? "fill-[#b4412c] text-[#b4412c]" : "text-stone-700")} />
                </button>
              </div>
              <div className="p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-[14px] font-semibold text-stone-900 dark:text-stone-100">{s.title}</p>
                  <span className="flex shrink-0 items-center gap-1 text-[12.5px] text-stone-600 dark:text-stone-300">
                    <Star className="h-3 w-3 fill-current" /> {s.rating.toFixed(2)}
                  </span>
                </div>
                <p className="mt-0.5 text-[12.5px] text-stone-500 dark:text-stone-400">{s.place}</p>
                <p className="mt-2 text-[13px] text-stone-900 dark:text-stone-100">
                  <span className="font-semibold">${s.price}</span> <span className="text-stone-500 dark:text-stone-400">night</span>
                </p>
              </div>
            </article>
          )}
        />
      </div>
    </div>
  );
}
