"use client";

import React, { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  MessageCircle,
  Share2,
  SlidersHorizontal,
} from "lucide-react";
import {
  ExpandableToolbar,
  type ExpandableToolbarItem,
} from "./expandable-toolbar";

export default function ExpandableToolbarDemo() {
  const [copied, setCopied] = useState(false);
  const [comment, setComment] = useState("");
  const [publicLink, setPublicLink] = useState(true);
  const [density, setDensity] = useState<"compact" | "comfortable">("compact");

  const items = useMemo<ExpandableToolbarItem[]>(
    () => [
      {
        id: "comment",
        label: "Comment",
        icon: <MessageCircle className="h-4 w-4" />,
        panel: ({ close, announce }) => (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!comment.trim()) return;
              setComment("");
              announce("Comment posted");
              close();
            }}
            className="flex flex-col gap-2.5"
          >
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Pin a note to this section…"
              aria-label="Comment text"
              className="h-9 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-[13px] text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:border-white/10 dark:bg-zinc-800/80 dark:text-zinc-100"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="h-7 cursor-pointer rounded-lg bg-zinc-950 px-3 text-[12px] font-medium text-white dark:bg-white dark:text-zinc-950"
              >
                Post
              </button>
            </div>
          </form>
        ),
      },
      {
        id: "share",
        label: "Share",
        icon: <Share2 className="h-4 w-4" />,
        panel: ({ announce }) => (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-zinc-700 dark:text-zinc-200">
                Anyone with link can view
              </span>
              <button
                type="button"
                aria-pressed={publicLink}
                onClick={() => setPublicLink((v) => !v)}
                className={`h-5 w-9 cursor-pointer rounded-full p-0.5 transition-colors ${
                  publicLink ? "bg-emerald-500" : "bg-zinc-300 dark:bg-zinc-700"
                }`}
              >
                <span
                  className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                    publicLink ? "translate-x-4" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setCopied(true);
                announce("Share link copied");
                window.setTimeout(() => setCopied(false), 1400);
              }}
              className="inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-zinc-200 bg-zinc-100 text-[12.5px] font-medium text-zinc-900 transition-colors hover:bg-zinc-200/70 dark:border-white/10 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Link copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy preview URL
                </>
              )}
            </button>
          </div>
        ),
      },
      {
        id: "display",
        label: "Display",
        icon: <SlidersHorizontal className="h-4 w-4" />,
        panel: () => (
          <div className="grid grid-cols-2 gap-1.5">
            {(["compact", "comfortable"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={density === mode}
                onClick={() => setDensity(mode)}
                className={`h-8 cursor-pointer rounded-xl border text-[12.5px] font-medium capitalize transition-colors ${
                  density === mode
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-950"
                    : "border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-300"
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        ),
      },
      {
        id: "export",
        label: "Export",
        icon: <Download className="h-4 w-4" />,
        onAction: ({ announce }) => announce("Exported PNG snapshot"),
      },
    ],
    [comment, copied, density, publicLink]
  );

  return (
    <div className="dark flex min-h-[250px] w-full flex-col items-center justify-end px-4 py-6">
      <ExpandableToolbar items={items} defaultActiveId="share" />
    </div>
  );
}
