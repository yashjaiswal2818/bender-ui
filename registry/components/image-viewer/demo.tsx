"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { ImageViewer, ZoomImage } from "./image-viewer";

// Photos from Unsplash (free under the Unsplash License), linked and not bundled: Lofoten, the Faroe Islands and western Norway.
// Thumbnails keep the shape of the full photo (no crop), so an opened photo lifts out of the page without a jump.
const url = (id: string, w: number, q = 78) => `https://images.unsplash.com/photo-${id}?auto=format&fit=max&w=${w}&q=${q}`;

const PHOTOS = [
  { id: "1527004013197-933c4bb611b3", name: "Red cabins", where: "Lofoten, Norway", w: 2400, h: 1800 },
  { id: "1569690262769-16c7bc5dbc65", name: "Reine", where: "Lofoten, Norway", w: 2400, h: 1600 },
  { id: "1753252488398-2c6c5815e32b", name: "Mykines", where: "Faroe Islands", w: 2400, h: 4265 },
  { id: "1723390601001-9bd8d5a29e4f", name: "Bergen", where: "Western Norway", w: 2400, h: 3600 },
] as const;

export default function ImageViewerDemo() {
  const [i, setI] = useState(0);
  const p = PHOTOS[i];

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-[860px] flex-col gap-4 rounded-[26px] bg-[#0d0d10] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[12px] font-medium text-zinc-500">Image viewer</p>
            <p className="mt-0.5 font-display text-[22px] font-semibold leading-tight tracking-[-0.03em] text-zinc-50">Look closely, then closer</p>
          </div>
          <div role="radiogroup" aria-label="Photo" className="flex gap-0.5 rounded-2xl bg-white/[0.04] p-1 ring-1 ring-white/[0.06]">
            {PHOTOS.slice(0, 3).map((ph, k) => (
              <button
                key={ph.id}
                type="button"
                role="radio"
                aria-checked={k === i}
                onClick={() => setI(k)}
                className={cn(
                  "rounded-xl px-3.5 py-1.5 text-[12.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/80",
                  k === i ? "bg-white/[0.1] text-zinc-50" : "text-zinc-400 hover:text-zinc-200",
                )}
              >
                {ph.name}
              </button>
            ))}
          </div>
        </div>

        <ImageViewer
          key={p.id}
          src={url(p.id, 2400, 80)}
          alt={`${p.name}, ${p.where}`}
          width={p.w}
          height={p.h}
          className="h-[400px] rounded-2xl bg-[#08080a] ring-1 ring-white/[0.06]"
        />
        <p className="text-[12px] leading-relaxed text-zinc-500">
          Hold <kbd className="rounded bg-white/[0.08] px-1 font-mono text-[11px] text-zinc-300">⌘</kbd> or{" "}
          <kbd className="rounded bg-white/[0.08] px-1 font-mono text-[11px] text-zinc-300">Ctrl</kbd> and scroll, or pinch, to zoom. Drag to move
          around and let go to glide. Double-click to jump in on a spot.{" "}
          <kbd className="rounded bg-white/[0.08] px-1 font-mono text-[11px] text-zinc-300">+</kbd>{" "}
          <kbd className="rounded bg-white/[0.08] px-1 font-mono text-[11px] text-zinc-300">-</kbd>{" "}
          <kbd className="rounded bg-white/[0.08] px-1 font-mono text-[11px] text-zinc-300">0</kbd> and the arrow keys work too.
        </p>

        <div className="border-t border-white/[0.06] pt-4">
          <p className="mb-2.5 text-[12px] font-medium text-zinc-500">Or click a photo to open it full screen</p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {PHOTOS.map((ph) => (
              <ZoomImage
                key={ph.id}
                src={url(ph.id, 640, 72)}
                fullSrc={url(ph.id, 2400, 80)}
                width={ph.w}
                height={ph.h}
                alt={`${ph.name}, ${ph.where}`}
                caption={
                  <span>
                    <span className="font-medium text-white">{ph.name}</span> <span className="text-white/60">· {ph.where}</span>
                  </span>
                }
                className="h-28 w-full"
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
