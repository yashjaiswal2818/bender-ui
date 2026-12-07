"use client";

import React, { useRef, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { FileCode2, FileText, Image as ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type FolderTone = "obsidian" | "cobalt" | "amber" | "emerald";

export interface FolderFileItem {
  /** Unique file identifier */
  id: string;
  /** Short file name */
  name: string;
  /** File size or metadata badge */
  meta?: string;
  /** Optional icon shown on the mini file sheet */
  icon?: ReactNode;
}

export interface FolderPreviewProps {
  /** Folder label shown below or on the pocket */
  title?: string;
  /** Secondary subtitle (e.g. item count or size) */
  subtitle?: string;
  /** Up to 3 file cards fanned out of the folder pocket */
  files?: FolderFileItem[];
  /** Folder color palette */
  tone?: FolderTone;
  /** Start with the folder fanned open */
  defaultOpen?: boolean;
  /** Called when an individual fanned file card is clicked */
  onFileSelect?: (file: FolderFileItem) => void;
  /** Enable synthesized Web Audio paper/folder rustle tick */
  sound?: boolean;
  /** Additional CSS classes */
  className?: string;
}

const DEFAULT_FILES: FolderFileItem[] = [
  {
    id: "tokens",
    name: "tokens.json",
    meta: "4 KB",
    icon: <FileCode2 className="h-3.5 w-3.5 text-sky-500" />,
  },
  {
    id: "cover",
    name: "cover.webp",
    meta: "180 KB",
    icon: <ImageIcon className="h-3.5 w-3.5 text-emerald-500" />,
  },
  {
    id: "readme",
    name: "notes.md",
    meta: "2 KB",
    icon: <FileText className="h-3.5 w-3.5 text-amber-500" />,
  },
];

const TONE_CLASSES: Record<
  FolderTone,
  { back: string; front: string; tab: string }
> = {
  obsidian: {
    back: "bg-zinc-800 border-white/10",
    tab: "bg-zinc-800 border-white/10",
    front:
      "bg-gradient-to-b from-zinc-700/95 to-zinc-800 border-t border-white/20 shadow-[0_12px_28px_rgba(0,0,0,0.45)]",
  },
  cobalt: {
    back: "bg-blue-700 border-blue-400/20",
    tab: "bg-blue-700 border-blue-400/20",
    front:
      "bg-gradient-to-b from-blue-500 to-blue-600 border-t border-white/35 shadow-[0_12px_28px_rgba(37,99,235,0.35)]",
  },
  amber: {
    back: "bg-amber-600 border-amber-300/25",
    tab: "bg-amber-600 border-amber-300/25",
    front:
      "bg-gradient-to-b from-amber-400 to-amber-500 border-t border-white/45 shadow-[0_12px_28px_rgba(245,158,11,0.3)]",
  },
  emerald: {
    back: "bg-emerald-700 border-emerald-400/20",
    tab: "bg-emerald-700 border-emerald-400/20",
    front:
      "bg-gradient-to-b from-emerald-500 to-emerald-600 border-t border-white/35 shadow-[0_12px_28px_rgba(16,185,129,0.3)]",
  },
};

const FAN_POSE = [
  { x: -34, y: -40, rotate: -11 },
  { x: 0, y: -50, rotate: 0 },
  { x: 34, y: -40, rotate: 11 },
] as const;

const REST_POSE = [
  { x: -8, y: -8, rotate: -2 },
  { x: 0, y: -12, rotate: 0 },
  { x: 8, y: -8, rotate: 2 },
] as const;

function playFolderSound(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  open: boolean
) {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!ctxRef.current) ctxRef.current = new AudioCtx();
    const ctx = ctxRef.current;
    if (ctx.state === "suspended") void ctx.resume();

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    const f = open ? 460 : 340;
    osc.frequency.setValueAtTime(f, now);
    osc.frequency.exponentialRampToValueAtTime(f * 0.78, now + 0.032);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.04);
  } catch {
    // AudioContext unavailable
  }
}

export function FolderPreview({
  title = "Brand Kit v2",
  subtitle = "3 files · 186 KB",
  files = DEFAULT_FILES,
  tone = "cobalt",
  defaultOpen = false,
  onFileSelect,
  sound = true,
  className,
}: FolderPreviewProps) {
  const reduce = Boolean(useReducedMotion());
  const audioRef = useRef<AudioContext | null>(null);

  const [hovered, setHovered] = useState(false);
  const [pinned, setPinned] = useState(defaultOpen);
  const [hoveredSheet, setHoveredSheet] = useState<number | null>(null);

  const isOpen = hovered || pinned;
  const palette = TONE_CLASSES[tone];
  const visibleFiles = files.slice(0, 3);

  const spring = reduce
    ? { duration: 0.1 }
    : ({ type: "spring", stiffness: 360, damping: 26, mass: 0.75 } as const);

  return (
    <div
      onPointerEnter={() => {
        if (!isOpen && sound) playFolderSound(audioRef, true);
        setHovered(true);
      }}
      onPointerLeave={() => {
        setHovered(false);
        setHoveredSheet(null);
      }}
      className={cn(
        "inline-flex flex-col items-center select-none pt-11",
        className
      )}
    >
      <div
        style={{ perspective: 700 }}
        className="relative h-[116px] w-[164px]"
      >
        {/* Back folder plate + top-left tab */}
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 rounded-[18px] border",
            palette.back
          )}
        >
          <div
            className={cn(
              "absolute -top-2.5 left-3 h-4 w-14 rounded-t-[10px] border-x border-t",
              palette.tab
            )}
          />
        </div>

        {/* Fanned inner document sheets */}
        <div className="absolute inset-x-3 top-2 bottom-3 flex items-center justify-center">
          {visibleFiles.map((file, idx) => {
            const pose = isOpen
              ? (FAN_POSE[idx] ?? FAN_POSE[1])
              : (REST_POSE[idx] ?? REST_POSE[1]);
            const liftExtra = hoveredSheet === idx ? -8 : 0;

            return (
              <motion.button
                key={file.id}
                type="button"
                tabIndex={isOpen ? 0 : -1}
                aria-label={`${file.name}${file.meta ? ` (${file.meta})` : ""}`}
                onPointerEnter={() => setHoveredSheet(idx)}
                onPointerLeave={() => setHoveredSheet(null)}
                onFocus={() => {
                  setPinned(true);
                  setHoveredSheet(idx);
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (sound) playFolderSound(audioRef, true);
                  onFileSelect?.(file);
                }}
                animate={{
                  x: reduce ? (isOpen ? (idx - 1) * 28 : 0) : pose.x,
                  y: (reduce ? (isOpen ? -34 : -8) : pose.y) + liftExtra,
                  rotate: reduce ? 0 : pose.rotate,
                }}
                transition={spring}
                style={{ zIndex: hoveredSheet === idx ? 25 : 10 + idx }}
                className="absolute flex h-[86px] w-[108px] cursor-pointer flex-col justify-between rounded-xl border border-zinc-200/95 bg-white p-2.5 text-left shadow-[0_6px_16px_rgba(0,0,0,0.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-zinc-700 dark:bg-zinc-900"
              >
                <div className="flex items-center justify-between">
                  <span>{file.icon ?? <FileText className="h-3.5 w-3.5 text-zinc-400" />}</span>
                  {file.meta && (
                    <span className="font-mono text-[9.5px] text-zinc-400">
                      {file.meta}
                    </span>
                  )}
                </div>
                <div>
                  <div className="h-1 w-10 rounded-full bg-zinc-200 dark:bg-zinc-700" />
                  <div className="mt-1.5 truncate font-mono text-[10px] font-medium text-zinc-800 dark:text-zinc-200">
                    {file.name}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>

        {/* Front folder pocket flap */}
        <motion.button
          type="button"
          aria-expanded={isOpen}
          aria-label={`${title} folder, ${subtitle}`}
          onClick={() => {
            const next = !pinned;
            setPinned(next);
            if (sound) playFolderSound(audioRef, next);
          }}
          animate={{
            rotateX: reduce ? 0 : isOpen ? -22 : 0,
            scaleY: reduce ? 1 : isOpen ? 0.96 : 1,
          }}
          transition={spring}
          style={{ transformOrigin: "bottom center", zIndex: 30 }}
          className={cn(
            "absolute inset-x-0 bottom-0 h-[92px] w-full cursor-pointer rounded-[18px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60",
            palette.front
          )}
        >
          <span className="sr-only">{title}</span>
        </motion.button>
      </div>

      {/* Folder caption */}
      <div className="mt-3.5 text-center">
        <div className="text-[13.5px] font-semibold tracking-[-0.01em] text-zinc-900 dark:text-zinc-100">
          {title}
        </div>
        {subtitle && (
          <div className="mt-0.5 text-[11.5px] text-zinc-500 dark:text-zinc-400">
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
