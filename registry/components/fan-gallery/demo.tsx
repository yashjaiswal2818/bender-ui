"use client";

import React from "react";
import { FanGallery, type FanGalleryCard } from "./fan-gallery";

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=420&h=560&q=75`;

const CARDS: FanGalleryCard[] = [
  {
    id: "c1",
    title: "Nusfjord",
    category: "Coast",
    metric: "68.03° N · 13.35° E",
    surface: "bg-stone-900",
    dot: "bg-amber-400",
    image: photo("1780857774274-079152a315f8"),
  },
  {
    id: "c2",
    title: "Mykines",
    category: "Island",
    metric: "62.10° N · 7.64° W",
    surface: "bg-sky-950",
    dot: "bg-sky-400",
    image: photo("1753252488398-2c6c5815e32b"),
  },
  {
    id: "c3",
    title: "Reine",
    category: "Village",
    metric: "67.93° N · 13.09° E",
    surface: "bg-orange-950",
    dot: "bg-orange-400",
    image: photo("1569690262769-16c7bc5dbc65"),
  },
  {
    id: "c4",
    title: "Sea stacks",
    category: "Cliffs",
    metric: "62.06° N · 7.25° W",
    surface: "bg-teal-950",
    dot: "bg-teal-400",
    image: photo("1764503852723-34f9f5fbfb3d"),
  },
  {
    id: "c5",
    title: "Tromsø",
    category: "Arctic",
    metric: "69.65° N · 18.96° E",
    surface: "bg-cyan-950",
    dot: "bg-cyan-400",
    image: photo("1742458500183-7c5dd1ecd9eb"),
  },
];

export default function FanGalleryDemo() {
  return (
    <div className="dark flex w-full items-center justify-center px-3 py-6 sm:px-6">
      <FanGallery cards={CARDS} defaultIndex={2} />
    </div>
  );
}
