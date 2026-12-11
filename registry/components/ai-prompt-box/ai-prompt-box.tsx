"use client";

import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUp, Check, ChevronDown, FileText, Globe, Paperclip, Square, Upload, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type PromptModel = {
  id: string;
  /** Name shown in the picker button and list. */
  label: string;
  /** One line under the name in the list. */
  description?: string;
  /** Small tag after the name, e.g. "New" or "Pro". */
  badge?: string;
};

export type PromptMessage = {
  text: string;
  model: string;
  files: File[];
  /** Whether the web search toggle was on. */
  webSearch: boolean;
};

export interface AiPromptBoxProps {
  /** Models for the picker. Leave empty to hide the picker. */
  models?: PromptModel[];
  /** Initially selected model id (uncontrolled). */
  defaultModel?: string;
  /** Selected model id (controlled). */
  model?: string;
  onModelChange?: (id: string) => void;
  /** Prompt ideas shown under the box while it is empty. */
  suggestions?: string[];
  placeholder?: string;
  /** Character limit. A counter appears near the limit. Default 4000. */
  maxLength?: number;
  /** Show the attach button and accept dropped or pasted files. Default true. */
  attachments?: boolean;
  /** Passed to the file input, e.g. "image/*,.pdf". */
  accept?: string;
  /** Maximum number of attached files. Default 5. */
  maxFiles?: number;
  /** Show the web search toggle. Default true. */
  webSearch?: boolean;
  /** Whether a reply is being generated. When omitted, the box is busy while onSubmit's promise is pending. */
  busy?: boolean;
  /** Called with the message when the user sends. Return a promise to keep the box busy until it settles. */
  onSubmit?: (message: PromptMessage) => void | Promise<void>;
  /** Called when the user presses Stop (or Escape) while busy. */
  onStop?: () => void;
  /** Content shown in the footer row under the box, e.g. a disclaimer. */
  footer?: ReactNode;
  /** Accent colour for focus, toggles and the busy ring. */
  accent?: string;
  className?: string;
}

type Attached = { id: string; file: File; url?: string };

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function ModelPicker({
  models,
  value,
  onChange,
}: {
  models: PromptModel[];
  value: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const uid = useId();
  const reduce = useReducedMotion();
  const current = models.find((m) => m.id === value) ?? models[0];

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("pointerdown", close);
    return () => window.removeEventListener("pointerdown", close);
  }, [open]);

  useEffect(() => {
    if (open) {
      setActive(Math.max(0, models.findIndex((m) => m.id === value)));
      requestAnimationFrame(() => list.current?.focus());
    }
  }, [open, models, value]);

  const pick = (i: number) => {
    onChange(models[i].id);
    setOpen(false);
  };

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${uid}-list`}
        onClick={() => setOpen((o) => !o)}
        className="flex h-8 cursor-pointer items-center gap-1 rounded-full px-2.5 text-[12.5px] font-medium text-stone-600 transition-colors hover:bg-stone-900/[0.05] hover:text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50 dark:text-stone-300 dark:hover:bg-white/[0.07] dark:hover:text-stone-50"
      >
        {current?.label}
        <ChevronDown className={cn("h-3.5 w-3.5 opacity-60 transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            ref={list}
            id={`${uid}-list`}
            role="listbox"
            tabIndex={-1}
            aria-label="Model"
            aria-activedescendant={`${uid}-opt-${active}`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.97, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.98, filter: "blur(4px)" }}
            transition={{ type: "spring", bounce: 0.15, visualDuration: 0.22 }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((a) => (a + 1) % models.length);
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((a) => (a - 1 + models.length) % models.length);
              } else if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                pick(active);
              } else if (e.key === "Escape" || e.key === "Tab") {
                e.stopPropagation();
                setOpen(false);
              }
            }}
            className="absolute bottom-[calc(100%+8px)] left-0 z-30 w-[260px] origin-bottom-left rounded-2xl bg-white p-1.5 shadow-[0_0_0_1px_rgba(28,25,23,0.08),0_16px_40px_-12px_rgba(28,25,23,0.3)] outline-none dark:bg-stone-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.09),0_16px_40px_-12px_rgba(0,0,0,0.8)]"
          >
            {models.map((m, i) => {
              const selected = m.id === current?.id;
              return (
                <li
                  key={m.id}
                  id={`${uid}-opt-${i}`}
                  role="option"
                  aria-selected={selected}
                  onPointerEnter={() => setActive(i)}
                  onClick={() => pick(i)}
                  className={cn(
                    "flex cursor-pointer items-start gap-2.5 rounded-xl px-2.5 py-2",
                    i === active && "bg-stone-900/[0.045] dark:bg-white/[0.06]",
                  )}
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-[13px] font-medium text-stone-900 dark:text-stone-100">
                      {m.label}
                      {m.badge && (
                        <span className="rounded-full bg-[color-mix(in_oklab,var(--accent)_14%,transparent)] px-1.5 py-px text-[10px] font-semibold text-[var(--accent)]">
                          {m.badge}
                        </span>
                      )}
                    </span>
                    {m.description && <span className="mt-0.5 block text-[11.5px] leading-snug text-stone-500 dark:text-stone-400">{m.description}</span>}
                  </span>
                  <Check className={cn("mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-900 dark:text-stone-100", !selected && "invisible")} />
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * A chat composer for AI products: an input that grows as you type, file attachments by
 * button, drag-and-drop or paste, a model picker, a web search toggle, prompt suggestions,
 * and a Send button that turns into Stop while a reply is being written.
 * Enter sends, Shift+Enter adds a line, Escape stops.
 */
export function AiPromptBox({
  models = [],
  defaultModel,
  model: modelProp,
  onModelChange,
  suggestions = [],
  placeholder = "Ask anything…",
  maxLength = 4000,
  attachments = true,
  accept,
  maxFiles = 5,
  webSearch: showWeb = true,
  busy: busyProp,
  onSubmit,
  onStop,
  footer,
  accent = "#c2410c",
  className,
}: AiPromptBoxProps) {
  const reduce = useReducedMotion();
  const [text, setText] = useState("");
  const [files, setFiles] = useState<Attached[]>([]);
  const [web, setWeb] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [pending, setPending] = useState(false);
  const [innerModel, setInnerModel] = useState(defaultModel ?? models[0]?.id ?? "");
  const model = modelProp ?? innerModel;
  const busy = busyProp ?? pending;
  const area = useRef<HTMLTextAreaElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const filesRef = useRef(files);
  filesRef.current = files;

  const resize = useCallback(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, []);
  useLayoutEffect(resize, [text, resize]);

  useEffect(() => () => filesRef.current.forEach((f) => f.url && URL.revokeObjectURL(f.url)), []);

  const addFiles = (list: FileList | File[]) => {
    if (!attachments) return;
    const incoming = Array.from(list).slice(0, Math.max(0, maxFiles - filesRef.current.length));
    if (!incoming.length) return;
    setFiles((prev) => [
      ...prev,
      ...incoming.map((file) => ({
        id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        url: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
      })),
    ]);
  };

  const removeFile = (id: string) =>
    setFiles((prev) => {
      const f = prev.find((x) => x.id === id);
      if (f?.url) URL.revokeObjectURL(f.url);
      return prev.filter((x) => x.id !== id);
    });

  const setModel = (id: string) => {
    if (modelProp === undefined) setInnerModel(id);
    onModelChange?.(id);
  };

  const canSend = !busy && (text.trim().length > 0 || files.length > 0) && text.length <= maxLength;

  const send = async () => {
    if (!canSend) return;
    const message: PromptMessage = { text: text.trim(), model, files: files.map((f) => f.file), webSearch: web };
    setText("");
    files.forEach((f) => f.url && URL.revokeObjectURL(f.url));
    setFiles([]);
    const result = onSubmit?.(message);
    if (result && typeof (result as Promise<void>).then === "function") {
      setPending(true);
      try {
        await result;
      } finally {
        setPending(false);
      }
    }
    area.current?.focus();
  };

  const stop = () => {
    onStop?.();
    area.current?.focus();
  };

  const near = text.length > maxLength * 0.8;
  const over = text.length > maxLength;

  return (
    <div style={{ "--accent": accent } as React.CSSProperties} className={cn("w-full", className)}>
      <div
        onDragEnter={(e) => {
          if (!attachments || !e.dataTransfer.types.includes("Files")) return;
          e.preventDefault();
          dragDepth.current += 1;
          setDragging(true);
        }}
        onDragOver={(e) => attachments && e.dataTransfer.types.includes("Files") && e.preventDefault()}
        onDragLeave={() => {
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setDragging(false);
        }}
        onDrop={(e) => {
          if (!attachments) return;
          e.preventDefault();
          dragDepth.current = 0;
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        className={cn(
          "relative rounded-[22px] bg-white p-2 shadow-[0_0_0_1px_rgba(28,25,23,0.09),0_1px_2px_rgba(28,25,23,0.04),0_12px_32px_-16px_rgba(28,25,23,0.2)] transition-shadow duration-200 dark:bg-stone-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.09),0_12px_32px_-16px_rgba(0,0,0,0.8)]",
          "focus-within:shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent)_55%,transparent),0_0_0_5px_color-mix(in_oklab,var(--accent)_12%,transparent),0_12px_32px_-16px_rgba(28,25,23,0.2)]",
          "dark:focus-within:shadow-[0_0_0_1px_color-mix(in_oklab,var(--accent)_60%,transparent),0_0_0_5px_color-mix(in_oklab,var(--accent)_18%,transparent),0_12px_32px_-16px_rgba(0,0,0,0.8)]",
        )}
      >
        <AnimatePresence initial={false}>
          {files.length > 0 && (
            <motion.ul
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ type: "spring", bounce: 0, visualDuration: 0.25 }}
              className="flex flex-wrap gap-1.5 overflow-hidden px-1.5 pt-1"
              aria-label="Attached files"
            >
              <AnimatePresence initial={false} mode="popLayout">
                {files.map((f) => (
                  <motion.li
                    key={f.id}
                    layout={!reduce}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ type: "spring", bounce: 0.2, visualDuration: 0.25 }}
                    className="group flex h-11 max-w-[220px] items-center gap-2 rounded-xl bg-stone-900/[0.04] py-1 pl-1 pr-2 ring-1 ring-stone-900/[0.06] dark:bg-white/[0.05] dark:ring-white/[0.08]"
                  >
                    {f.url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={f.url} alt="" className="h-9 w-9 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-white text-stone-500 shadow-[0_0_0_1px_rgba(28,25,23,0.06)] dark:bg-white/[0.06] dark:text-stone-300 dark:shadow-none">
                        <FileText className="h-4 w-4" />
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate text-[12px] font-medium text-stone-800 dark:text-stone-200">{f.file.name}</span>
                      <span className="block text-[10.5px] uppercase tracking-wide text-stone-400">
                        {(f.file.name.split(".").pop() ?? "file").slice(0, 4)} · {formatSize(f.file.size)}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => removeFile(f.id)}
                      aria-label={`Remove ${f.file.name}`}
                      className="ml-0.5 grid h-5 w-5 shrink-0 cursor-pointer place-items-center rounded-full text-stone-400 transition-colors hover:bg-stone-900/10 hover:text-stone-800 dark:hover:bg-white/10 dark:hover:text-stone-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </motion.ul>
          )}
        </AnimatePresence>

        <textarea
          ref={area}
          rows={1}
          value={text}
          placeholder={placeholder}
          aria-label="Message"
          onChange={(e) => setText(e.target.value)}
          onPaste={(e) => {
            if (e.clipboardData.files.length) {
              e.preventDefault();
              addFiles(e.clipboardData.files);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void send();
            } else if (e.key === "Escape" && busy) {
              e.preventDefault();
              stop();
            }
          }}
          className="block max-h-[220px] min-h-[52px] w-full resize-none bg-transparent px-3 pb-1 pt-2.5 text-[15px] leading-[1.55] text-stone-900 outline-none placeholder:text-stone-400 dark:text-stone-100 dark:placeholder:text-stone-500 [scrollbar-width:thin]"
        />

        <div className="flex items-center gap-1 pt-1">
          {attachments && (
            <>
              <input
                ref={input}
                type="file"
                multiple
                accept={accept}
                className="hidden"
                onChange={(e) => {
                  if (e.target.files) addFiles(e.target.files);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => input.current?.click()}
                disabled={files.length >= maxFiles}
                aria-label="Attach files"
                title={files.length >= maxFiles ? `Up to ${maxFiles} files` : "Attach files"}
                className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-stone-500 transition-colors hover:bg-stone-900/[0.05] hover:text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50 disabled:cursor-not-allowed disabled:opacity-40 dark:text-stone-400 dark:hover:bg-white/[0.07] dark:hover:text-stone-50"
              >
                <Paperclip className="h-4 w-4" />
              </button>
            </>
          )}
          {showWeb && (
            <button
              type="button"
              aria-pressed={web}
              onClick={() => setWeb((w) => !w)}
              className={cn(
                "flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-[12.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50",
                web
                  ? "bg-[color-mix(in_oklab,var(--accent)_12%,transparent)] text-[var(--accent)] ring-1 ring-[color-mix(in_oklab,var(--accent)_30%,transparent)]"
                  : "text-stone-500 hover:bg-stone-900/[0.05] hover:text-stone-900 dark:text-stone-400 dark:hover:bg-white/[0.07] dark:hover:text-stone-50",
              )}
            >
              <Globe className="h-3.5 w-3.5" />
              Search
            </button>
          )}
          {models.length > 0 && <ModelPicker models={models} value={model} onChange={setModel} />}

          <div className="ml-auto flex items-center gap-2">
            <AnimatePresence>
              {near && (
                <motion.span
                  initial={{ opacity: 0, x: 4 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 4 }}
                  className={cn("text-[11.5px] tabular-nums", over ? "font-medium text-[#b4412c]" : "text-stone-400")}
                >
                  {text.length.toLocaleString()} / {maxLength.toLocaleString()}
                </motion.span>
              )}
            </AnimatePresence>
            <button
              type="button"
              onClick={busy ? stop : () => void send()}
              disabled={!busy && !canSend}
              aria-label={busy ? "Stop generating" : "Send message"}
              className={cn(
                "relative grid h-9 w-9 cursor-pointer place-items-center rounded-full transition-[background-color,color,transform] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-white active:scale-[0.94] dark:focus-visible:ring-offset-stone-900",
                busy || canSend
                  ? "bg-stone-900 text-white hover:bg-stone-800 dark:bg-stone-50 dark:text-stone-900 dark:hover:bg-white"
                  : "cursor-not-allowed bg-stone-900/[0.07] text-stone-400 dark:bg-white/[0.08] dark:text-stone-500",
              )}
            >
              {busy && (
                <svg aria-hidden viewBox="0 0 40 40" className={cn("absolute -inset-[3px] h-[calc(100%+6px)] w-[calc(100%+6px)]", !reduce && "animate-spin [animation-duration:1.1s]")}>
                  <circle cx="20" cy="20" r="18.5" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeDasharray="30 90" />
                </svg>
              )}
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={busy ? "stop" : "send"}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5, filter: "blur(4px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.5, filter: "blur(4px)" }}
                  transition={{ type: "spring", bounce: 0.3, visualDuration: 0.2 }}
                  className="grid place-items-center"
                >
                  {busy ? <Square className="h-3 w-3 fill-current" /> : <ArrowUp className="h-4 w-4" strokeWidth={2.4} />}
                </motion.span>
              </AnimatePresence>
            </button>
          </div>
        </div>

        <AnimatePresence>
          {dragging && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="pointer-events-none absolute inset-0 z-20 grid place-items-center rounded-[22px] bg-white/85 border-2 border-dashed border-[var(--accent)] backdrop-blur-sm dark:bg-stone-900/85"
            >
              <span className="flex items-center gap-2 text-[13px] font-medium text-[var(--accent)]">
                <Upload className="h-4 w-4" /> Drop files to attach
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {(suggestions.length > 0 || footer) && (
        <div className="mt-3 min-h-[30px] px-1">
          <AnimatePresence mode="wait" initial={false}>
            {suggestions.length > 0 && !text && !busy && files.length === 0 ? (
              <motion.div key="s" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-wrap gap-1.5">
                {suggestions.map((s, i) => (
                  <motion.button
                    key={s}
                    type="button"
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: reduce ? 0 : i * 0.04, type: "spring", bounce: 0.2, visualDuration: 0.3 }}
                    onClick={() => {
                      setText(s);
                      requestAnimationFrame(() => {
                        const el = area.current;
                        if (!el) return;
                        el.focus();
                        el.setSelectionRange(s.length, s.length);
                      });
                    }}
                    className="cursor-pointer rounded-full bg-white px-3 py-1.5 text-[12.5px] text-stone-600 shadow-[0_0_0_1px_rgba(28,25,23,0.08)] transition-colors hover:bg-stone-50 hover:text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]/50 dark:bg-white/[0.04] dark:text-stone-300 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)] dark:hover:bg-white/[0.07] dark:hover:text-stone-50"
                  >
                    {s}
                  </motion.button>
                ))}
              </motion.div>
            ) : footer ? (
              <motion.div key="f" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center text-[11.5px] text-stone-400 dark:text-stone-500">
                {footer}
              </motion.div>
            ) : null}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
