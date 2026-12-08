"use client";

import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, FileCode2, FileText, Image as ImageIcon, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DropzoneFileItem {
  /** Unique file entry identifier */
  id: string;
  /** File name */
  name: string;
  /** Size in bytes */
  size: number;
  /** Upload progress from 0 to 100 */
  progress: number;
  /** Current upload state */
  status: "uploading" | "complete";
}

export interface FileDropzoneProps {
  /** Initial queued files */
  defaultFiles?: DropzoneFileItem[];
  /** Accepted MIME types or extensions (e.g. "image/*,.pdf") */
  accept?: string;
  /** Maximum number of files allowed in queue */
  maxFiles?: number;
  /** Maximum single file size in MB */
  maxSizeMB?: number;
  /** Called whenever files are added */
  onFilesAdded?: (files: File[]) => void;
  /** Called when a file entry is removed */
  onFileRemove?: (id: string) => void;
  /** Enable synthesized Web Audio tactile drop/complete chimes */
  sound?: boolean;
  /** Additional CSS classes */
  className?: string;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb < 10 ? 1 : 0)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

function iconForName(name: string) {
  const lower = name.toLowerCase();
  if (/\.(png|jpe?g|webp|gif|svg|avif)$/.test(lower)) {
    return <ImageIcon className="h-4 w-4 text-sky-500" />;
  }
  if (/\.(json|ts|tsx|js|css|html|yml)$/.test(lower)) {
    return <FileCode2 className="h-4 w-4 text-amber-500" />;
  }
  return <FileText className="h-4 w-4 text-zinc-400" />;
}

function playDropTone(
  ctxRef: React.MutableRefObject<AudioContext | null>,
  freq = 500,
  gainPeak = 0.13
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
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.76, now + 0.03);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.003);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.038);
  } catch {
    // AudioContext unavailable
  }
}

export function FileDropzone({
  defaultFiles = [],
  accept,
  maxFiles = 5,
  maxSizeMB = 25,
  onFilesAdded,
  onFileRemove,
  sound = true,
  className,
}: FileDropzoneProps) {
  const reduce = Boolean(useReducedMotion());
  const inputRef = useRef<HTMLInputElement>(null);
  const audioRef = useRef<AudioContext | null>(null);
  const timersRef = useRef<number[]>([]);

  const [files, setFiles] = useState<DropzoneFileItem[]>(defaultFiles);
  const [dragging, setDragging] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const activeTimers = timersRef.current;
    return () => {
      for (const id of activeTimers) window.clearInterval(id);
    };
  }, []);

  const simulateProgress = useCallback(
    (entryId: string, fileName: string) => {
      const interval = window.setInterval(() => {
        setFiles((prev) =>
          prev.map((item) => {
            if (item.id !== entryId) return item;
            const next = Math.min(100, item.progress + 24 + Math.round(Math.random() * 18));
            if (next >= 100) {
              window.clearInterval(interval);
              if (sound) playDropTone(audioRef, 760, 0.14);
              setAnnouncement(`${fileName} upload complete`);
              return { ...item, progress: 100, status: "complete" };
            }
            return { ...item, progress: next };
          })
        );
      }, 160);
      timersRef.current.push(interval);
    },
    [sound]
  );

  const enqueueFiles = useCallback(
    (incoming: File[]) => {
      setErrorMsg(null);
      if (!incoming.length) return;

      const maxBytes = maxSizeMB * 1024 * 1024;
      const valid: File[] = [];
      for (const f of incoming) {
        if (f.size > maxBytes) {
          setErrorMsg(`${f.name} exceeds ${maxSizeMB} MB limit`);
        } else {
          valid.push(f);
        }
      }

      if (!valid.length) return;

      setFiles((prev) => {
        const room = Math.max(0, maxFiles - prev.length);
        const accepted = valid.slice(0, room);
        if (!accepted.length) {
          setErrorMsg(`Maximum of ${maxFiles} files reached`);
          return prev;
        }

        if (sound) playDropTone(audioRef, 520, 0.14);
        onFilesAdded?.(accepted);

        const created: DropzoneFileItem[] = accepted.map((f, idx) => {
          const id = `file-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
          simulateProgress(id, f.name);
          return {
            id,
            name: f.name,
            size: f.size,
            progress: 16,
            status: "uploading",
          };
        });

        return [...created, ...prev];
      });
    },
    [maxFiles, maxSizeMB, onFilesAdded, simulateProgress, sound]
  );

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const list = Array.from(e.dataTransfer.files ?? []);
    enqueueFiles(list);
  };

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(e.target.files ?? []);
    enqueueFiles(list);
    e.target.value = "";
  };

  const removeFile = (id: string, name: string) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
    onFileRemove?.(id);
    setAnnouncement(`Removed ${name}`);
    if (sound) playDropTone(audioRef, 340, 0.11);
  };

  return (
    <div className={cn("w-full max-w-[400px]", className)}>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={accept}
        onChange={handleInputChange}
        className="sr-only"
        tabIndex={-1}
      />

      <motion.div
        onDragOver={(e) => {
          e.preventDefault();
          if (!dragging) setDragging(true);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setDragging(false);
          }
        }}
        onDrop={handleDrop}
        animate={{
          scale: !reduce && dragging ? 1.015 : 1,
        }}
        transition={{ type: "spring", stiffness: 420, damping: 28 }}
        className={cn(
          "rounded-2xl border border-dashed p-5 text-center transition-colors",
          dragging
            ? "border-sky-500 bg-sky-500/[0.08] dark:border-sky-400 dark:bg-sky-400/[0.08]"
            : "border-zinc-300/90 bg-zinc-50/70 hover:border-zinc-400 dark:border-white/15 dark:bg-zinc-900/90 dark:hover:border-white/25"
        )}
      >
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="group flex w-full cursor-pointer flex-col items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 focus-visible:ring-offset-4 dark:focus-visible:ring-offset-zinc-900"
        >
          <motion.span
            animate={{ y: !reduce && dragging ? -4 : 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 24 }}
            className="grid h-10 w-10 place-items-center rounded-xl border border-zinc-200/90 bg-white text-zinc-700 shadow-2xs transition-transform group-hover:-translate-y-0.5 dark:border-white/12 dark:bg-zinc-800 dark:text-zinc-200"
          >
            <Upload className="h-4 w-4" />
          </motion.span>
          <div>
            <span className="text-[13.5px] font-medium text-zinc-900 dark:text-zinc-100">
              Drop files here or{" "}
              <span className="underline decoration-zinc-400 underline-offset-3 dark:decoration-zinc-500">
                browse
              </span>
            </span>
            <p className="mt-0.5 text-[12px] text-zinc-500 dark:text-zinc-400">
              Up to {maxFiles} files · {maxSizeMB} MB max
            </p>
          </div>
        </button>
      </motion.div>

      {errorMsg && (
        <p role="alert" className="mt-2 text-[12px] font-medium text-rose-500">
          {errorMsg}
        </p>
      )}

      {files.length > 0 && (
        <ul aria-label="Uploaded files" className="mt-3 flex flex-col gap-2">
          <AnimatePresence initial={false}>
            {files.map((item) => (
              <motion.li
                key={item.id}
                layout
                initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0, scale: 0.96 }}
                transition={{ type: "spring", stiffness: 440, damping: 32 }}
                className="overflow-hidden rounded-xl border border-zinc-200/90 bg-white px-3 py-2.5 dark:border-white/10 dark:bg-zinc-900"
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-zinc-200/80 bg-zinc-50 dark:border-white/10 dark:bg-zinc-800/90">
                      {iconForName(item.name)}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-medium text-zinc-900 dark:text-zinc-100">
                        {item.name}
                      </div>
                      <div className="flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-zinc-400">
                        <span>{formatBytes(item.size)}</span>
                        <span>·</span>
                        <span>
                          {item.status === "complete"
                            ? "Ready"
                            : `${item.progress}%`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {item.status === "complete" && (
                      <span
                        aria-hidden="true"
                        className="grid h-5 w-5 place-items-center rounded-full bg-emerald-500/15 text-emerald-500"
                      >
                        <Check className="h-3 w-3 stroke-[2.5]" />
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label={`Remove ${item.name}`}
                      onClick={() => removeFile(item.id, item.name)}
                      className="grid h-6 w-6 cursor-pointer place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-white/10 dark:hover:text-zinc-200"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {item.status === "uploading" && (
                  <progress
                    value={item.progress}
                    max={100}
                    aria-label={`Uploading ${item.name}`}
                    className="mt-2 block h-1 w-full overflow-clip rounded-full appearance-none border-0 bg-zinc-200 [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-sky-500 [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-sky-500 [&::-webkit-progress-value]:transition-[inline-size] [&::-webkit-progress-value]:duration-200 dark:bg-zinc-800"
                  />
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      <p role="status" className="sr-only">
        {announcement}
      </p>
    </div>
  );
}
