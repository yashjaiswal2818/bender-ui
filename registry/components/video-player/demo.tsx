"use client";

import React, { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { VideoPlayer, chapterAt, formatTime, type VideoChapter, type VideoPlayerHandle } from "./video-player";

// The scene times of the reel: each of the eight components gets a beat.
const CHAPTERS: VideoChapter[] = [
  { time: 0, title: "Intro" },
  { time: 2.2, title: "Lift Pricing" },
  { time: 4.95, title: "Command Palette" },
  { time: 7.7, title: "Number Ticker" },
  { time: 10.45, title: "Daylight Toggle" },
  { time: 13.2, title: "Dynamic Island" },
  { time: 15.95, title: "Toast Stack" },
  { time: 18.7, title: "Magnetic Dock" },
  { time: 21.45, title: "Slide Confirm" },
  { time: 24.5, title: "All together" },
];

export default function VideoPlayerDemo() {
  const player = useRef<VideoPlayerHandle>(null);
  const [time, setTime] = useState(0);
  const now = chapterAt(CHAPTERS, time);

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-[860px] flex-col gap-4 rounded-[26px] bg-[#0d0d10] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:p-4">
        <VideoPlayer
          ref={player}
          src="/media/bender-reel.mp4"
          type="video/mp4"
          poster="/media/bender-reel-poster.jpg"
          title="Bender UI reel"
          captions={[{ src: "/media/bender-reel.en.vtt", label: "Scene notes", srcLang: "en" }]}
          chapters={CHAPTERS}
          onTimeUpdate={setTime}
        />

        <div className="flex flex-wrap gap-1.5 px-1">
          {CHAPTERS.slice(1).map((c) => (
            <button
              key={c.time}
              type="button"
              onClick={() => {
                player.current?.seek(c.time);
                player.current?.play();
              }}
              aria-current={now?.time === c.time ? "true" : undefined}
              className={cn(
                "rounded-full px-3 py-1.5 text-[12.5px] font-medium tabular-nums outline-none ring-1 transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/80",
                now?.time === c.time
                  ? "bg-zinc-100 text-zinc-950 ring-zinc-100"
                  : "text-zinc-400 ring-white/[0.1] hover:bg-white/[0.05] hover:text-zinc-100",
              )}
            >
              <span className="mr-1.5 text-[11.5px] opacity-60">{formatTime(c.time)}</span>
              {c.title}
            </button>
          ))}
        </div>

        <p className="px-1 pb-1 text-[12px] leading-relaxed text-zinc-500">
          Space plays, ← → skip five seconds, J L ten, ↑ ↓ volume, M mutes, C turns the notes on, F goes fullscreen, and 0 to 9 jump through the reel.
        </p>
      </div>
    </div>
  );
}
