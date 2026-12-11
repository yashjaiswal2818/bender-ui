"use client";

import React, { useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type MentionUser = {
  id: string;
  name: string;
  /** Shown after the name in the list, e.g. a role or handle. */
  detail?: string;
  avatar?: ReactNode;
};

export interface MentionInputProps {
  users: MentionUser[];
  /** Text (controlled). Mentions are stored as "@Name". */
  value?: string;
  /** Initial text (uncontrolled). */
  defaultValue?: string;
  onChange?: (text: string, mentioned: MentionUser[]) => void;
  /** Called on Cmd/Ctrl+Enter. */
  onSubmit?: (text: string, mentioned: MentionUser[]) => void;
  placeholder?: string;
  /** Number of visible rows before the box scrolls. Default 3 to 8 as it grows. */
  minRows?: number;
  maxRows?: number;
  /** Accent colour for mentions and the active row. */
  accent?: string;
  className?: string;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Every mention of a known user in the text, longest names first so "Ana Lima" wins over "Ana". */
function findMentions(text: string, users: MentionUser[]) {
  if (!users.length) return [] as { start: number; end: number; user: MentionUser }[];
  const sorted = [...users].sort((a, b) => b.name.length - a.name.length);
  const re = new RegExp(`@(${sorted.map((u) => esc(u.name)).join("|")})(?![\\w])`, "g");
  const out: { start: number; end: number; user: MentionUser }[] = [];
  for (const m of text.matchAll(re)) {
    const user = sorted.find((u) => u.name === m[1])!;
    out.push({ start: m.index!, end: m.index! + m[0].length, user });
  }
  return out;
}

/**
 * A comment box that understands @mentions. Type @ and a list of people opens at the caret,
 * filtering as you type; arrow keys move, Enter or Tab inserts, Escape closes. Inserted
 * mentions are tinted inside the text and behave as one piece: Backspace at the end of a
 * mention removes the whole name. Cmd/Ctrl+Enter submits. It is a real textarea, so
 * undo, selection, spellcheck and screen readers work as normal.
 */
export function MentionInput({
  users,
  value,
  defaultValue = "",
  onChange,
  onSubmit,
  placeholder = "Write a comment… use @ to mention someone",
  minRows = 3,
  maxRows = 8,
  accent = "#2f5fd0",
  className,
}: MentionInputProps) {
  const reduce = useReducedMotion();
  const [inner, setInner] = useState(defaultValue);
  const text = value ?? inner;
  const area = useRef<HTMLTextAreaElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const caretProbe = useRef<HTMLSpanElement>(null);
  const [query, setQuery] = useState<{ start: number; q: string } | null>(null);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [caret, setCaret] = useState(0);
  const pendingCaret = useRef<number | null>(null);
  const uid = useId();

  const mentions = useMemo(() => findMentions(text, users), [text, users]);
  const mentioned = useMemo(() => {
    const seen = new Map<string, MentionUser>();
    mentions.forEach((m) => seen.set(m.user.id, m.user));
    return [...seen.values()];
  }, [mentions]);

  const matches = useMemo(() => {
    if (!query) return [];
    const q = query.q.toLowerCase();
    return users.filter((u) => u.name.toLowerCase().split(/\s+/).some((p) => p.startsWith(q)) || u.name.toLowerCase().startsWith(q)).slice(0, 6);
  }, [query, users]);

  const update = (next: string, cursor: number) => {
    if (value === undefined) setInner(next);
    onChange?.(next, findMentions(next, users).map((m) => m.user).filter((u, i, a) => a.indexOf(u) === i));
    pendingCaret.current = cursor;
    detect(next, cursor);
  };

  const detect = (t: string, cursor: number) => {
    setCaret(cursor);
    const before = t.slice(0, cursor);
    const m = /(^|\s)@([\p{L}'-]*)$/u.exec(before);
    if (m && m[2].length <= 24) {
      setQuery({ start: cursor - m[2].length - 1, q: m[2] });
      setActive(0);
    } else setQuery(null);
  };

  // Keep the caret where an edit left it, keep the highlight layer scrolled with the box,
  // and grow the box with its content.
  useLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    if (pendingCaret.current !== null) {
      el.setSelectionRange(pendingCaret.current, pendingCaret.current);
      pendingCaret.current = null;
    }
    const line = parseFloat(getComputedStyle(el).lineHeight) || 22;
    const pad = 20;
    el.style.height = "auto";
    el.style.height = `${Math.min(Math.max(el.scrollHeight, line * minRows + pad), line * maxRows + pad)}px`;
    if (mirror.current) mirror.current.scrollTop = el.scrollTop;
  }, [text, minRows, maxRows]);

  // Place the list just under the caret.
  useLayoutEffect(() => {
    if (!query || !caretProbe.current || !area.current) return;
    const p = caretProbe.current;
    setPos({ x: Math.min(p.offsetLeft, area.current.clientWidth - 240), y: p.offsetTop - area.current.scrollTop + 24 });
  }, [query, caret, text]);

  const insert = (u: MentionUser) => {
    if (!query) return;
    const after = text.slice(caret);
    const piece = `@${u.name}${after.startsWith(" ") ? "" : " "}`;
    const next = text.slice(0, query.start) + piece + after;
    setQuery(null);
    update(next, query.start + piece.length);
    requestAnimationFrame(() => setQuery(null));
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (query && matches.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setActive((a) => (a + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length);
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        insert(matches[active]);
        return;
      }
    }
    if (e.key === "Escape" && query) {
      e.preventDefault();
      setQuery(null);
      return;
    }
    if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      onSubmit?.(text, mentioned);
      return;
    }
    // Backspace right after a mention removes the whole name.
    const el = e.currentTarget;
    if (e.key === "Backspace" && el.selectionStart === el.selectionEnd) {
      const at = el.selectionStart;
      const hit = mentions.find((m) => m.end === at);
      if (hit) {
        e.preventDefault();
        update(text.slice(0, hit.start) + text.slice(hit.end), hit.start);
      }
    }
  };

  // The highlight layer: the same text, with mentions tinted. The textarea above it has transparent text.
  const layer: ReactNode[] = [];
  let last = 0;
  mentions.forEach((m, i) => {
    if (m.start > last) layer.push(text.slice(last, m.start));
    layer.push(
      <mark key={i} className="rounded-[4px] bg-[color-mix(in_oklab,var(--accent)_13%,transparent)] text-[var(--accent)] [box-shadow:0_0_0_1px_color-mix(in_oklab,var(--accent)_13%,transparent)]">
        {text.slice(m.start, m.end)}
      </mark>,
    );
    last = m.end;
  });
  layer.push(text.slice(last));

  const shared = "px-3.5 py-2.5 text-[14px] leading-[22px] whitespace-pre-wrap break-words [overflow-wrap:anywhere]";
  const open = !!query && matches.length > 0;

  return (
    <div style={{ "--accent": accent } as React.CSSProperties} className={cn("relative", className)}>
      <div className="relative rounded-xl bg-white ring-1 ring-stone-900/10 transition-shadow focus-within:ring-2 focus-within:ring-[color-mix(in_oklab,var(--accent)_60%,transparent)] dark:bg-stone-900 dark:ring-white/10">
        <div ref={mirror} aria-hidden className={cn(shared, "pointer-events-none absolute inset-0 overflow-hidden text-stone-900 dark:text-stone-100")}>
          {layer}
        </div>
        {/* An invisible copy of the text up to the caret; the span at its end marks where the list opens. */}
        <div aria-hidden className={cn(shared, "pointer-events-none invisible absolute inset-0 overflow-hidden")}>
          {text.slice(0, caret)}
          <span ref={caretProbe}>{"\u200b"}</span>
        </div>
        <textarea
          ref={area}
          value={text}
          rows={minRows}
          placeholder={placeholder}
          spellCheck
          role="combobox"
          aria-expanded={open}
          aria-controls={`${uid}-list`}
          aria-activedescendant={open ? `${uid}-${active}` : undefined}
          aria-autocomplete="list"
          onChange={(e) => update(e.target.value, e.target.selectionStart)}
          onKeyDown={onKeyDown}
          onKeyUp={(e) => {
            if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) detect(text, e.currentTarget.selectionStart);
          }}
          onClick={(e) => detect(text, e.currentTarget.selectionStart)}
          onScroll={(e) => mirror.current && (mirror.current.scrollTop = e.currentTarget.scrollTop)}
          onBlur={() => setTimeout(() => setQuery(null), 120)}
          className={cn(
            shared,
            "relative block w-full resize-none bg-transparent text-transparent caret-stone-900 outline-none placeholder:text-stone-400 selection:bg-[color-mix(in_oklab,var(--accent)_25%,transparent)] selection:text-transparent dark:caret-stone-100",
          )}
        />
      </div>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={`${uid}-list`}
            role="listbox"
            aria-label="Mention someone"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.97, transition: { duration: 0.1 } }}
            transition={{ type: "spring", bounce: 0.12, visualDuration: 0.2 }}
            style={{ left: pos.x, top: pos.y }}
            className="absolute z-30 w-[240px] origin-top-left rounded-xl bg-white p-1 shadow-[0_0_0_1px_rgba(28,25,23,0.08),0_16px_40px_-14px_rgba(28,25,23,0.3)] dark:bg-stone-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.09),0_16px_40px_-14px_rgba(0,0,0,0.8)]"
          >
            {matches.map((u, i) => (
              <li
                key={u.id}
                id={`${uid}-${i}`}
                role="option"
                aria-selected={i === active}
                onPointerDown={(e) => e.preventDefault()}
                onPointerEnter={() => setActive(i)}
                onClick={() => insert(u)}
                className={cn(
                  "flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5",
                  i === active && "bg-stone-900/[0.045] dark:bg-white/[0.07]",
                )}
              >
                {u.avatar}
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-medium text-stone-900 dark:text-stone-100">{u.name}</span>
                  {u.detail && <span className="block truncate text-[11.5px] text-stone-500 dark:text-stone-400">{u.detail}</span>}
                </span>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Splits text into plain strings and mention pieces, for rendering posted comments. */
export function renderMentions(text: string, users: MentionUser[], render: (user: MentionUser, label: string, key: number) => ReactNode) {
  const out: ReactNode[] = [];
  let last = 0;
  findMentions(text, users).forEach((m, i) => {
    if (m.start > last) out.push(text.slice(last, m.start));
    out.push(render(m.user, text.slice(m.start, m.end), i));
    last = m.end;
  });
  out.push(text.slice(last));
  return out;
}
