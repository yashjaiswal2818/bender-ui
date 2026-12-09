"use client";

import React, { useId, useState } from "react";
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Article {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  /** Display date, e.g. "Nov 28, 2026" */
  date: string;
  /** Minutes to read */
  minutes: number;
  author: { name: string; avatar?: string };
  /** Cover image URL */
  cover: string;
  /** Alt text for the cover */
  coverAlt?: string;
  href?: string;
}

export interface ArticleCardsProps {
  articles: Article[];
  /** Article shown large at the top; defaults to the first */
  featuredId?: string;
  /** Show category filter chips */
  filters?: boolean;
  /** Accent colour for category labels, any CSS colour */
  accent?: string;
  className?: string;
}

function Cover({ src, alt, className }: { src: string; alt: string; className?: string }) {
  const [loaded, setLoaded] = useState(false);
  return (
    <div className={cn("relative overflow-hidden bg-stone-200 dark:bg-stone-800", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading="lazy"
        onLoad={() => setLoaded(true)}
        ref={(el) => {
          if (el?.complete && el.naturalWidth) setLoaded(true);
        }}
        className={cn(
          "absolute inset-0 h-full w-full object-cover transition-[transform,opacity,filter] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]",
          loaded ? "opacity-100 blur-0" : "opacity-0 blur-md"
        )}
      />
    </div>
  );
}

function Avatar({ a }: { a: Article }) {
  return a.author.avatar ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={a.author.avatar} alt="" className="h-6 w-6 shrink-0 rounded-full object-cover" />
  ) : (
    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-stone-200 text-[9.5px] font-bold text-stone-600 dark:bg-stone-700 dark:text-stone-300">
      {a.author.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}
    </span>
  );
}

/** Author on the left, read time on the right: one line at any card width. */
function Byline({ a }: { a: Article }) {
  return (
    <div className="flex items-center justify-between gap-3 text-[12.5px]">
      <span className="flex min-w-0 items-center gap-2">
        <Avatar a={a} />
        <span className="truncate font-medium text-stone-700 dark:text-stone-300">{a.author.name}</span>
      </span>
      <span className="shrink-0 whitespace-nowrap tabular-nums text-stone-500">{a.minutes} min read</span>
    </div>
  );
}

/** Category in the accent, date beside it in a quieter tone. */
function Kicker({ a, featured }: { a: Article; featured?: boolean }) {
  return (
    <p className="flex items-center gap-2 whitespace-nowrap text-[11.5px] font-semibold uppercase tracking-[0.12em]">
      <span className="text-[var(--accent)]">{featured ? `Featured · ${a.category}` : a.category}</span>
      <span aria-hidden="true" className="h-[3px] w-[3px] rounded-full bg-stone-300 dark:bg-stone-600" />
      <time className="font-medium normal-case tracking-normal text-stone-500">{a.date}</time>
    </p>
  );
}

/** Underline that draws under every line of a wrapped title on hover. */
const titleLine =
  "bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1.5px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] [box-decoration-break:clone] group-hover:bg-[length:100%_1.5px]";

export function ArticleCards({ articles, featuredId, filters = true, accent = "#b4412c", className }: ArticleCardsProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const [cat, setCat] = useState("All");
  const cats = ["All", ...Array.from(new Set(articles.map((a) => a.category)))];
  const list = articles.filter((a) => cat === "All" || a.category === cat);
  const featured = cat === "All" ? (list.find((a) => a.id === featuredId) ?? list[0]) : undefined;
  const rest = list.filter((a) => a !== featured);
  const spring = reduce ? { duration: 0 } : { type: "spring" as const, bounce: 0.1, visualDuration: 0.45 };

  return (
    <div className={cn("w-full", className)} style={{ ["--accent" as string]: accent }}>
      {filters && (
        <div role="tablist" aria-label="Categories" className="mb-6 flex flex-wrap gap-1">
          {cats.map((c) => (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={cat === c}
              onClick={() => setCat(c)}
              className={cn("relative h-8 cursor-pointer rounded-full px-3.5 text-[12.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent)]", cat === c ? "text-stone-900 dark:text-stone-50" : "text-stone-500 hover:text-stone-900 dark:hover:text-stone-100")}
            >
              {cat === c && <motion.span layoutId={`${uid}-cat`} className="absolute inset-0 rounded-full bg-white shadow-[0_0_0_1px_rgba(28,25,23,0.08),0_1px_2px_rgba(28,25,23,0.06)] dark:bg-white/[0.08] dark:shadow-none" transition={{ type: "spring", bounce: 0.15, visualDuration: 0.3 }} />}
              <span className="relative">{c}</span>
            </button>
          ))}
        </div>
      )}

      <LayoutGroup>
        <AnimatePresence mode="popLayout" initial={false}>
          {featured && (
            <motion.a
              key={`f-${featured.id}`}
              href={featured.href ?? "#"}
              layout={!reduce}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={spring}
              className="group mb-8 grid items-center gap-6 rounded-[20px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"
            >
              <Cover src={featured.cover} alt={featured.coverAlt ?? ""} className="aspect-[16/10] rounded-[18px]" />
              <div>
                <Kicker a={featured} featured />
                <h3 className="mt-3 font-display text-[28px] font-semibold leading-[1.12] tracking-[-0.03em] text-stone-900 dark:text-stone-50">
                  <span className={titleLine}>{featured.title}</span>
                </h3>
                <p className="mt-3 text-[14.5px] leading-relaxed text-stone-600 dark:text-stone-400">{featured.excerpt}</p>
                <div className="mt-6 flex items-center justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <Byline a={featured} />
                  </div>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-stone-900 text-white transition-transform duration-300 group-hover:rotate-45 dark:bg-stone-100 dark:text-stone-900">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
              </div>
            </motion.a>
          )}
        </AnimatePresence>

        <motion.ul layout={!reduce} className="grid gap-x-6 gap-y-9 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {rest.map((a) => (
              <motion.li
                key={a.id}
                layout={!reduce}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, transition: { duration: 0.15 } }}
                transition={spring}
                className="flex"
              >
                <a href={a.href ?? "#"} className="group flex w-full flex-col rounded-[16px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-4">
                  <Cover src={a.cover} alt={a.coverAlt ?? ""} className="aspect-[4/3] rounded-[16px]" />
                  <div className="mt-4">
                    <Kicker a={a} />
                  </div>
                  <h4 className="mt-2 text-[17px] font-semibold leading-snug tracking-[-0.02em] text-stone-900 dark:text-stone-50">
                    <span className={titleLine}>{a.title}</span>
                  </h4>
                  <p className="mb-5 mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-stone-600 dark:text-stone-400">{a.excerpt}</p>
                  <div className="mt-auto border-t border-stone-200/80 pt-3.5 dark:border-white/[0.07]">
                    <Byline a={a} />
                  </div>
                </a>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      </LayoutGroup>
    </div>
  );
}
