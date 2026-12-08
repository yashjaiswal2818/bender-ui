"use client";
/* eslint-disable @next/next/no-img-element -- plain <img> so the demo runs in any React app */

import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, Play, Plus } from "lucide-react";
import { SpringCursor, type SpringCursorTarget } from "./spring-cursor";

const photo = (id: string, w: number, h: number) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&h=${h}&q=72`;

const PROJECTS = [
  { id: "1527004013197-933c4bb611b3", title: "Nordlys", meta: "Identity · 2026", cursor: "view", span: "col-span-2 row-span-2" },
  { id: "1764503852723-34f9f5fbfb3d", title: "Tidal Field", meta: "Film · 02:14", cursor: "play", span: "" },
  { id: "1723390601001-9bd8d5a29e4f", title: "Bryggen", meta: "Editorial", cursor: "view", span: "" },
];

function CursorPill({ kind, label }: SpringCursorTarget) {
  const content =
    kind === "play"
      ? { key: "play", icon: <Play className="h-3 w-3 fill-current" />, text: label ?? "Play reel" }
      : kind === "view"
        ? { key: `view-${label}`, icon: <ArrowUpRight className="h-3.5 w-3.5" />, text: label ?? "View" }
        : kind === "add"
          ? { key: "add", icon: <Plus className="h-3.5 w-3.5" />, text: "Start a project" }
          : null;

  return (
    <motion.div
      layout
      transition={{ type: "spring", bounce: 0.25, visualDuration: 0.3 }}
      style={{ borderRadius: 999 }}
      className={
        content
          ? "flex items-center overflow-hidden bg-white px-3.5 py-2 text-zinc-950 shadow-[0_1px_0_rgba(255,255,255,0.6)_inset,0_10px_30px_-6px_rgba(0,0,0,0.6),0_2px_6px_rgba(0,0,0,0.3)]"
          : "h-3 w-3 bg-white shadow-[0_0_0_4px_rgba(255,255,255,0.12),0_4px_14px_rgba(0,0,0,0.5)]"
      }
    >
      <AnimatePresence mode="popLayout" initial={false}>
        {content && (
          <motion.span
            key={content.key}
            initial={{ opacity: 0, y: 6, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -6, filter: "blur(4px)", transition: { duration: 0.12 } }}
            transition={{ type: "spring", bounce: 0.2, visualDuration: 0.28 }}
            className="flex items-center gap-1.5 whitespace-nowrap text-[12px] font-semibold tracking-[-0.01em]"
          >
            {content.icon}
            {content.text}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export default function SpringCursorDemo() {
  return (
    <div className="dark flex w-full items-center justify-center px-4 py-8">
      <section className="relative w-full max-w-[560px] overflow-hidden rounded-[22px] border border-white/[0.08] bg-zinc-950 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_1px_2px_rgba(0,0,0,0.4),0_30px_80px_-20px_rgba(0,0,0,0.7)]">
        <SpringCursor attachToParent>{(target) => <CursorPill {...target} />}</SpringCursor>

        <header className="flex items-end justify-between px-2 pb-3 pt-1.5">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-zinc-500">
              Selected work
            </p>
            <h3 className="mt-1 font-display text-[19px] font-semibold tracking-[-0.025em] text-zinc-50">
              Studio Halvø
            </h3>
          </div>
          <span className="font-mono text-[11px] tabular-nums text-zinc-500">03 / 18</span>
        </header>

        <div className="grid h-[300px] grid-cols-3 grid-rows-2 gap-2">
          {PROJECTS.map((p) => (
            <article
              key={p.id}
              data-cursor={p.cursor}
              data-cursor-label={p.cursor === "view" ? `View ${p.title}` : undefined}
              className={`group relative overflow-hidden rounded-[14px] bg-zinc-900 ${p.span}`}
            >
              <img
                src={photo(p.id, 720, 720)}
                alt=""
                draggable={false}
                className="absolute inset-0 size-full object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
              <div className="absolute inset-0 rounded-[14px] ring-1 ring-inset ring-white/10" />
              <div className="absolute inset-x-3 bottom-2.5 flex flex-col gap-0.5">
                <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-white/55">
                  {p.meta}
                </span>
                <span className="font-display text-[14px] font-semibold tracking-[-0.02em] text-white">
                  {p.title}
                </span>
              </div>
            </article>
          ))}
        </div>

        <footer className="flex items-center justify-between px-2 pb-0.5 pt-3">
          <span className="text-[12px] text-zinc-500">Oslo · Tórshavn</span>
          <span
            data-cursor="add"
            className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11.5px] font-medium text-zinc-300"
          >
            Available Q1
          </span>
        </footer>
      </section>
    </div>
  );
}
