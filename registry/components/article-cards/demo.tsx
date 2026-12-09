"use client";

import React, { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { ArticleCards, type Article } from "./article-cards";

// Photos are linked from Unsplash (Unsplash License), not bundled.
const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1200&h=800&q=72`;

const ARTICLES: Article[] = [
  { id: "a1", title: "What a fishing village taught us about calm software", excerpt: "Two weeks in Lofoten, no meetings, and a long look at why the tools we love feel quiet.", category: "Essays", date: "Nov 28, 2026", minutes: 9, author: { name: "Mira Lindqvist" }, cover: photo("1569690262769-16c7bc5dbc65"), coverAlt: "Red fishing cabins in Reine under steep mountains" },
  { id: "a2", title: "Designing for slow weather", excerpt: "How we tuned loading states for teams on patchy island connections.", category: "Design", date: "Nov 19, 2026", minutes: 6, author: { name: "Rin Sato" }, cover: photo("1753252488398-2c6c5815e32b"), coverAlt: "Green cliffs of Mykines under cloud" },
  { id: "a3", title: "Shipping 2.4: the release notes, annotated", excerpt: "Every change, why we made it, and the three we almost cut.", category: "Product", date: "Nov 12, 2026", minutes: 7, author: { name: "Dev Kapoor" }, cover: photo("1742458500183-7c5dd1ecd9eb"), coverAlt: "Tromsø harbour at dusk" },
  { id: "a4", title: "The case for fewer notifications", excerpt: "We turned off 70% of our alerts. Response times got faster.", category: "Essays", date: "Nov 3, 2026", minutes: 5, author: { name: "Theo Park" }, cover: photo("1702217172431-268c4f58e401"), coverAlt: "Waterfall running into the sea" },
  { id: "a5", title: "A colour system that survives dark mode", excerpt: "Tinted neutrals, one accent, and the contrast checks we run on every token.", category: "Design", date: "Oct 27, 2026", minutes: 11, author: { name: "Hana Ito" }, cover: photo("1723390601001-9bd8d5a29e4f"), coverAlt: "Painted wooden houses along the Bergen wharf" },
  { id: "a6", title: "How we price for small teams", excerpt: "Free up to ten people, forever. The maths behind the decision.", category: "Product", date: "Oct 18, 2026", minutes: 8, author: { name: "Ama Mensah" }, cover: photo("1724582980082-6753d3c54ede"), coverAlt: "Lake above the ocean on Vágar" },
  { id: "a7", title: "Notes from a remote design sprint", excerpt: "Five days, four time zones and one shared whiteboard.", category: "Design", date: "Oct 9, 2026", minutes: 6, author: { name: "Jonas Weber" }, cover: photo("1527004013197-933c4bb611b3"), coverAlt: "Red cabins by the water in Lofoten" },
];

export default function ArticleCardsDemo() {
  const [dark, setDark] = useState(false);
  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div className={cn("w-full max-w-[1000px] rounded-[26px] p-6 transition-colors sm:p-8", dark ? "bg-stone-900" : "bg-[#f6f4ef]")}>
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.14em] text-stone-500">The Journal</p>
            <h3 className="mt-1 font-display text-[30px] font-semibold tracking-[-0.035em] text-stone-900 dark:text-stone-50">Notes from the team</h3>
          </div>
          <button type="button" onClick={() => setDark((d) => !d)} aria-label={dark ? "Light mode" : "Dark mode"} className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-lg text-stone-500 transition-colors hover:bg-black/5 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100">
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
        <ArticleCards articles={ARTICLES} />
      </div>
    </div>
  );
}
