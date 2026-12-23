"use client";

import React, { useCallback, useDeferredValue, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, ChevronRight, ChevronUp, ChevronsDownUp, ChevronsUpDown, Copy, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/* ------------------------------------------------------------------ */
/*  Walking a value. Pure functions, no DOM, so they can be tested     */
/*  against big and awkward data on their own.                         */
/* ------------------------------------------------------------------ */
// ---- json core start ----

export type JsonKind = "object" | "array" | "string" | "number" | "boolean" | "null" | "bigint" | "undefined" | "function" | "symbol" | "date" | "other";
export type PathPart = string | number;

const MAX_DEPTH = 400;

export function kindOf(v: unknown): JsonKind {
  if (v === null) return "null";
  switch (typeof v) {
    case "string":
      return "string";
    case "number":
      return "number";
    case "boolean":
      return "boolean";
    case "bigint":
      return "bigint";
    case "undefined":
      return "undefined";
    case "function":
      return "function";
    case "symbol":
      return "symbol";
  }
  if (Array.isArray(v)) return "array";
  if (v instanceof Date) return "date";
  return Object.prototype.toString.call(v) === "[object Object]" ? "object" : "other";
}

export const isBranch = (k: JsonKind) => k === "object" || k === "array";

/** The children of an object or array, in order. */
export function entriesOf(v: unknown): [PathPart, unknown][] {
  const k = kindOf(v);
  if (k === "array") return (v as unknown[]).map((x, i) => [i, x] as [PathPart, unknown]);
  if (k === "object") return Object.keys(v as object).map((key) => [key, (v as Record<string, unknown>)[key]] as [PathPart, unknown]);
  return [];
}

export function countOf(v: unknown): number {
  const k = kindOf(v);
  return k === "array" ? (v as unknown[]).length : k === "object" ? Object.keys(v as object).length : 0;
}

/** A JSON Pointer for the child `key` of `parent` (RFC 6901), used as a stable id for a node. */
export const pointer = (parent: string, key: PathPart) => `${parent}/${String(key).replace(/~/g, "~0").replace(/\//g, "~1")}`;

/** The ids of every ancestor of a node, root first (the root's id is the empty string). */
export function ancestorIds(id: string): string[] {
  if (!id) return [];
  const parts = id.split("/").slice(1);
  const out = [""];
  let cur = "";
  for (let i = 0; i < parts.length - 1; i++) {
    cur += "/" + parts[i];
    out.push(cur);
  }
  return out;
}

const IDENT = /^[A-Za-z_$][\w$]*$/;
/** `$.customer.items[0]["first name"]` */
export function formatPath(path: readonly PathPart[]): string {
  let s = "$";
  for (const p of path) s += typeof p === "number" ? `[${p}]` : IDENT.test(p) ? `.${p}` : `[${JSON.stringify(p)}]`;
  return s;
}

/** Text for a value when it is a leaf. */
export function leafText(v: unknown): string {
  switch (kindOf(v)) {
    case "string":
      return JSON.stringify(v);
    case "number":
      return Object.is(v, -0) ? "-0" : String(v);
    case "boolean":
      return String(v);
    case "null":
      return "null";
    case "bigint":
      return `${String(v)}n`;
    case "undefined":
      return "undefined";
    case "function":
      return `ƒ ${(v as { name?: string }).name || "anonymous"}()`;
    case "symbol":
      return String(v as symbol);
    case "date":
      return Number.isNaN((v as Date).getTime()) ? "Invalid Date" : (v as Date).toISOString();
    case "object":
      return "{}";
    case "array":
      return "[]";
    default:
      return `${(v as object)?.constructor?.name ?? "Object"}`;
  }
}

export interface Row {
  /** The node's JSON Pointer. A closing bracket shares the id of its opening line. */
  id: string;
  line: "open" | "leaf" | "close";
  depth: number;
  /** The property name or array position, null for the root. */
  key: PathPart | null;
  kind: JsonKind;
  value: unknown;
  /** For a branch: how many children it has. */
  count: number;
  /** For an opening line: is it open. */
  open: boolean;
  /** Does a comma follow this line. */
  comma: boolean;
  /** Index of the opening row of the parent, -1 for the root. */
  parent: number;
  /** Position among its siblings, for screen readers. */
  pos: number;
  size: number;
  circular: boolean;
}

/**
 * The lines to draw: every node that is visible given which branches are open. Branches that are shut cost one line
 * however big they are, so a huge value is cheap until opened. After `limit` lines no more are added, except the
 * closing brackets of the branches already open, so the lines stay properly nested.
 */
export function flatten(root: unknown, open: ReadonlySet<string>, limit = 400000): { rows: Row[]; truncated: boolean } {
  const rows: Row[] = [];
  const stack: object[] = [];
  let truncated = false;
  const walk = (value: unknown, key: PathPart | null, id: string, depth: number, parent: number, comma: boolean, pos: number, size: number) => {
    if (rows.length >= limit) {
      truncated = true;
      return;
    }
    const kind = kindOf(value);
    const base = { id, depth, key, comma, parent, pos, size };
    if (isBranch(kind)) {
      if (stack.includes(value as object)) {
        rows.push({ ...base, line: "leaf", kind: "other", value: "[Circular]", count: 0, open: false, circular: true });
        return;
      }
      if (depth >= MAX_DEPTH) {
        rows.push({ ...base, line: "leaf", kind: "other", value: "[Too deep]", count: 0, open: false, circular: true });
        return;
      }
      const count = countOf(value);
      if (count === 0) {
        rows.push({ ...base, line: "leaf", kind, value, count: 0, open: false, circular: false });
        return;
      }
      const isOpen = open.has(id);
      const at = rows.length;
      rows.push({ ...base, line: "open", kind, value, count, open: isOpen, circular: false });
      if (!isOpen) return;
      stack.push(value as object);
      const kids = entriesOf(value);
      for (let i = 0; i < kids.length; i++) walk(kids[i][1], kids[i][0], pointer(id, kids[i][0]), depth + 1, at, i < kids.length - 1, i + 1, kids.length);
      stack.pop();
      rows.push({ ...base, line: "close", kind, value, count, open: true, circular: false });
      return;
    }
    rows.push({ ...base, line: "leaf", kind, value, count: 0, open: false, circular: false });
  };
  walk(root, null, "", 0, -1, false, 1, 1);
  return { rows, truncated };
}

/** The path from the root to the node that row `i` stands for. */
export function pathOf(rows: readonly Row[], i: number): PathPart[] {
  const out: PathPart[] = [];
  let at = i;
  while (at >= 0) {
    const r = rows[at];
    if (r.key !== null) out.push(r.key);
    at = r.parent;
  }
  return out.reverse();
}

/** The ids of every branch that has children, down to `depth` levels (the root is level 0). Pass Infinity for all. */
export function branchIds(root: unknown, depth: number, limit = 400000): string[] {
  const out: string[] = [];
  const stack: object[] = [];
  const walk = (value: unknown, id: string, level: number) => {
    if (out.length >= limit || level >= MAX_DEPTH) return;
    const kind = kindOf(value);
    if (!isBranch(kind) || stack.includes(value as object)) return;
    const kids = entriesOf(value);
    if (!kids.length) return;
    if (level < depth) out.push(id);
    else return;
    stack.push(value as object);
    for (const [k, v] of kids) walk(v, pointer(id, k), level + 1);
    stack.pop();
  };
  walk(root, "", 0);
  return out;
}

export interface Match {
  id: string;
  inKey: boolean;
  inValue: boolean;
}

/** Every node whose property name or value contains `query` (case-insensitive), in the order they appear. */
export function findMatches(root: unknown, query: string, limit = 2000, nodeLimit = 1500000): { matches: Match[]; truncated: boolean } {
  const q = query.trim().toLowerCase();
  const matches: Match[] = [];
  if (!q) return { matches, truncated: false };
  let seen = 0;
  let truncated = false;
  const stack: object[] = [];
  const walk = (value: unknown, key: PathPart | null, id: string, depth: number) => {
    if (truncated) return;
    if (++seen > nodeLimit || matches.length >= limit) {
      truncated = true;
      return;
    }
    const kind = kindOf(value);
    // array positions are not searched, or "1" would match every list
    const inKey = typeof key === "string" && key.toLowerCase().includes(q);
    if (isBranch(kind)) {
      if (inKey) matches.push({ id, inKey, inValue: false });
      if (stack.includes(value as object) || depth >= MAX_DEPTH) return;
      stack.push(value as object);
      for (const [k, v] of entriesOf(value)) walk(v, k, pointer(id, k), depth + 1);
      stack.pop();
      return;
    }
    const text = kind === "string" ? (value as string) : leafText(value);
    const inValue = text.toLowerCase().includes(q);
    if (inKey || inValue) matches.push({ id, inKey, inValue });
  };
  walk(root, null, "", 0);
  return { matches, truncated };
}

/** What to show on a shut branch: its first few keys, or its first few simple values. */
export function previewOf(value: unknown, max = 44): string {
  const kind = kindOf(value);
  if (kind === "object") {
    const keys = Object.keys(value as object);
    let s = "";
    let shown = 0;
    for (const k of keys) {
      const next = s ? `${s}, ${k}` : k;
      if (next.length > max && shown > 0) break;
      s = next;
      shown++;
    }
    return keys.length > shown ? `${s}, +${keys.length - shown}` : s;
  }
  if (kind === "array") {
    const items = value as unknown[];
    const simple = items.slice(0, 4).every((x) => !isBranch(kindOf(x)));
    if (!simple) return "";
    let s = "";
    let shown = 0;
    for (const x of items) {
      const t = kindOf(x) === "string" ? JSON.stringify((x as string).length > 12 ? `${(x as string).slice(0, 11)}…` : x) : leafText(x);
      const next = s ? `${s}, ${t}` : t;
      if (next.length > max && shown > 0) break;
      s = next;
      shown++;
    }
    return items.length > shown ? `${s}, +${items.length - shown}` : s;
  }
  return "";
}

/** JSON text for copying: pretty printed, with bigint, circular references and Dates handled. */
export function toJsonText(value: unknown): string {
  const seen: object[] = [];
  try {
    const out = JSON.stringify(
      value,
      function (this: unknown, _k, v) {
        if (typeof v === "bigint") return `${v}n`;
        if (typeof v === "object" && v !== null) {
          if (seen.includes(v)) return "[Circular]";
          seen.push(v);
        }
        return v;
      },
      2,
    );
    return out ?? String(value);
  } catch {
    return String(value);
  }
}

/** Splits `text` around every case-insensitive occurrence of `query`: [plain, hit, plain, hit ...]. */
export function splitMatches(text: string, query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [text];
  const out: string[] = [];
  const lower = text.toLowerCase();
  let at = 0;
  for (;;) {
    const i = lower.indexOf(q, at);
    if (i < 0) break;
    out.push(text.slice(at, i), text.slice(i, i + q.length));
    at = i + q.length;
  }
  out.push(text.slice(at));
  return out;
}

// ---- json core end ----

/* ------------------------------------------------------------------ */
/*  The viewer                                                         */
/* ------------------------------------------------------------------ */

export interface JsonViewerProps {
  /** What to show: anything `JSON.parse` can return. Dates, bigint and circular references are handled too. Keep the reference stable (define it outside the component or memoize it): a new object starts the viewer afresh. */
  data: unknown;
  /** A name for the root, shown in front of its opening bracket. */
  name?: string;
  /** How many levels start open. 0 shows only the root line. */
  defaultExpandDepth?: number;
  /** Height of the scrolling area, in px. */
  height?: number;
  /** Show the search box and the expand, collapse and copy buttons. */
  toolbar?: boolean;
  /** Make links clickable and draw a swatch beside colours. */
  rich?: boolean;
  /** Show the position in front of array items. */
  showIndices?: boolean;
  /** Called when a row is chosen, with its path (`$.a.b[0]`) and the value. */
  onSelect?: (info: { path: string; value: unknown }) => void;
  /** Accessible name for the tree. */
  label?: string;
  className?: string;
}

const ROW = 26;
const INDENT = 16;
const OVERSCAN = 8;
const URL_RE = /^https?:\/\/[^\s<>"]+$/i;
const COLOR_RE = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;

function copyText(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText)
    return navigator.clipboard.writeText(text).then(
      () => true,
      () => fallbackCopy(text),
    );
  return Promise.resolve(fallbackCopy(text));
}
function fallbackCopy(text: string): boolean {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

const KIND_CLASS: Record<string, string> = {
  string: "text-emerald-700 dark:text-emerald-300",
  number: "text-amber-700 dark:text-amber-300",
  bigint: "text-amber-700 dark:text-amber-300",
  boolean: "text-violet-700 dark:text-violet-300",
  null: "text-rose-600 dark:text-rose-300",
  undefined: "text-zinc-400 dark:text-zinc-500",
  date: "text-cyan-700 dark:text-cyan-300",
  function: "text-zinc-500 dark:text-zinc-400",
  symbol: "text-zinc-500 dark:text-zinc-400",
  other: "text-zinc-500 dark:text-zinc-400",
  object: "text-zinc-500 dark:text-zinc-400",
  array: "text-zinc-500 dark:text-zinc-400",
};

export function JsonViewer({
  data,
  name,
  defaultExpandDepth = 2,
  height = 380,
  toolbar = true,
  rich = true,
  showIndices = true,
  onSelect,
  label = "JSON",
  className,
}: JsonViewerProps) {
  const uid = useId();
  const treeRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [view, setView] = useState({ top: 0, h: height });
  const [state, setState] = useState(() => ({ data, open: new Set(branchIds(data, defaultExpandDepth)) as ReadonlySet<string> }));
  if (state.data !== data) setState({ data, open: new Set(branchIds(data, defaultExpandDepth)) });
  const open = state.data === data ? state.open : new Set(branchIds(data, defaultExpandDepth));
  const setOpen = (next: ReadonlySet<string>) => setState({ data, open: next });

  const [focusId, setFocusId] = useState<string | null>(null);
  const [selId, setSelId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const [cur, setCur] = useState(0);
  const [note, setNote] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const wantFocus = useRef<string | null>(null);
  const wantReveal = useRef<string | null>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(noteTimer.current), []);

  const { rows, truncated } = useMemo(() => flatten(data, open), [data, open]);
  const index = useMemo(() => {
    const m = new Map<string, number>();
    rows.forEach((r, i) => {
      if (r.line !== "close") m.set(r.id, i);
    });
    return m;
  }, [rows]);
  const { matches, truncated: matchTruncated } = useMemo(() => findMatches(data, deferred), [data, deferred]);
  const matchIds = useMemo(() => new Set(matches.map((m) => m.id)), [matches]);
  const current = matches.length ? matches[Math.min(cur, matches.length - 1)] : null;

  // measure the scrolling area
  useIsoLayoutEffect(() => {
    const el = treeRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setView((v) => (v.h === el.clientHeight ? v : { ...v, h: el.clientHeight })));
    ro.observe(el);
    setView((v) => ({ ...v, h: el.clientHeight }));
    return () => ro.disconnect();
  }, []);

  const scrollTo = useCallback((i: number) => {
    const el = treeRef.current;
    if (!el) return;
    const top = i * ROW;
    if (top < el.scrollTop) el.scrollTop = Math.max(0, top - ROW * 2);
    else if (top + ROW > el.scrollTop + el.clientHeight) el.scrollTop = top + ROW - el.clientHeight + ROW * 2;
  }, []);

  // reveal a node: open its ancestors, then scroll to it once the rows exist
  const reveal = useCallback(
    (id: string) => {
      const need = ancestorIds(id).filter((a) => !open.has(a));
      wantReveal.current = id;
      if (need.length) setOpen(new Set([...open, ...need]));
      else setView((v) => ({ ...v }));
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open, data],
  );

  useIsoLayoutEffect(() => {
    const id = wantReveal.current;
    if (id === null) return;
    const i = index.get(id);
    if (i === undefined) return;
    wantReveal.current = null;
    scrollTo(i);
    setView((v) => ({ ...v, top: treeRef.current?.scrollTop ?? v.top }));
    setFocusId(id);
  });

  // when the search changes, show the first hit
  const firstHit = matches[0]?.id;
  useEffect(() => {
    setCur(0);
    if (firstHit !== undefined) reveal(firstHit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deferred, data, firstHit]);

  const step = (n: number) => {
    if (!matches.length) return;
    const next = (cur + n + matches.length) % matches.length;
    setCur(next);
    reveal(matches[next].id);
  };

  // move DOM focus to the wanted row once it has been rendered
  useEffect(() => {
    const id = wantFocus.current;
    if (id === null) return;
    const i = index.get(id);
    if (i === undefined) return;
    const el = treeRef.current?.querySelector<HTMLElement>(`[data-i="${i}"]`);
    if (!el) return;
    el.focus({ preventScroll: true });
    if (document.activeElement === el) wantFocus.current = null;
  });

  const flash = (msg: string, id: string) => {
    setNote(msg);
    setCopied(id);
    clearTimeout(noteTimer.current);
    noteTimer.current = setTimeout(() => {
      setNote("");
      setCopied(null);
    }, 1400);
  };

  const rowAt = (id: string | null) => (id === null ? undefined : rows[index.get(id) ?? -1]);
  const selRow = rowAt(selId);
  const selIndex = selId === null ? -1 : (index.get(selId) ?? -1);
  const selPath = selIndex >= 0 ? pathOf(rows, selIndex) : null;

  const select = (i: number) => {
    const r = rows[i];
    setFocusId(r.id);
    setSelId(r.id);
    onSelect?.({ path: formatPath(pathOf(rows, i)), value: r.value });
  };

  const toggle = (id: string, to?: boolean) => {
    const next = new Set(open);
    const want = to ?? !next.has(id);
    if (want) next.add(id);
    else next.delete(id);
    setOpen(next);
  };

  const copyValue = (i: number) => {
    const r = rows[i];
    const text = r.kind === "string" ? (r.value as string) : isBranch(r.kind) ? toJsonText(r.value) : leafText(r.value);
    void copyText(text).then((ok) => flash(ok ? "Copied the value" : "Could not copy", `${r.id}\u0000v`));
  };
  const copyPath = (i: number) => {
    void copyText(formatPath(pathOf(rows, i))).then((ok) => flash(ok ? "Copied the path" : "Could not copy", `${rows[i].id}\u0000p`));
  };

  const neighbour = (from: number, dir: 1 | -1) => {
    for (let i = from + dir; i >= 0 && i < rows.length; i += dir) if (rows[i].line !== "close") return i;
    return -1;
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("a")) return;
    const fi = focusId !== null ? (index.get(focusId) ?? -1) : -1;
    const k = e.key;
    if (k === "/" && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      // a page may have its own "/" shortcut; inside the viewer this one is ours
      e.stopPropagation();
      searchRef.current?.focus();
      return;
    }
    if (fi < 0) return;
    const r = rows[fi];
    let go = -1;
    if (k === "ArrowDown") go = neighbour(fi, 1);
    else if (k === "ArrowUp") go = neighbour(fi, -1);
    else if (k === "Home") go = 0;
    else if (k === "End") go = neighbour(rows.length, -1);
    else if (k === "ArrowRight") {
      if (r.line === "open" && !r.open) {
        e.preventDefault();
        toggle(r.id, true);
        return;
      }
      if (r.line === "open" && r.open) go = neighbour(fi, 1);
      else return;
    } else if (k === "ArrowLeft") {
      if (r.line === "open" && r.open) {
        e.preventDefault();
        toggle(r.id, false);
        return;
      }
      go = r.parent;
    } else if (k === "Enter" || k === " ") {
      e.preventDefault();
      if (r.line === "open") toggle(r.id);
      select(fi);
      return;
    } else if (k === "c" && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      copyValue(fi);
      return;
    } else if (k === "p" && !e.metaKey && !e.ctrlKey) {
      e.preventDefault();
      copyPath(fi);
      return;
    } else return;
    e.preventDefault();
    if (go < 0 || go >= rows.length) return;
    setFocusId(rows[go].id);
    wantFocus.current = rows[go].id;
    scrollTo(go);
    setView((v) => ({ ...v, top: treeRef.current?.scrollTop ?? v.top }));
  };

  const first = Math.max(0, Math.floor(view.top / ROW) - OVERSCAN);
  const last = Math.min(rows.length, Math.ceil((view.top + view.h) / ROW) + OVERSCAN);
  const tabId = focusId !== null && index.has(focusId) ? focusId : (rows.find((r) => r.line !== "close")?.id ?? null);
  const q = deferred.trim();

  const hl = (text: string, active: boolean) =>
    q
      ? splitMatches(text, q).map((part, i) =>
          i % 2 === 1 ? (
            <mark
              key={i}
              className={cn("rounded-[3px] px-px text-inherit", active ? "bg-amber-400/70 text-zinc-950 dark:bg-amber-300/80" : "bg-amber-300/40 dark:bg-amber-300/25")}
            >
              {part}
            </mark>
          ) : (
            part
          ),
        )
      : text;

  return (
    <div
      className={cn(
        "flex w-full flex-col overflow-hidden rounded-2xl bg-white font-mono text-[12.5px] leading-none text-zinc-800 shadow-[0_0_0_1px_rgba(15,15,25,0.08)] dark:bg-[#0d0d10] dark:text-zinc-200 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]",
        className,
      )}
    >
      {toolbar ? (
        <div className="flex flex-wrap items-center gap-2 border-b border-zinc-100 p-2 font-sans dark:border-white/[0.07]">
          <label className="flex min-w-[170px] flex-1 items-center gap-2 rounded-lg bg-zinc-50 px-2.5 ring-1 ring-zinc-200 focus-within:ring-2 focus-within:ring-indigo-500/70 dark:bg-white/[0.04] dark:ring-white/10 dark:focus-within:ring-indigo-400/70">
            <Search className="size-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" aria-hidden />
            <input
              ref={searchRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  step(e.shiftKey ? -1 : 1);
                } else if (e.key === "Escape" && query) {
                  e.preventDefault();
                  setQuery("");
                }
              }}
              placeholder="Search keys and values"
              aria-label="Search keys and values"
              className="h-8 min-w-0 flex-1 bg-transparent text-[13px] text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-50 dark:placeholder:text-zinc-500 [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear the search"
                onClick={() => setQuery("")}
                className="grid size-5 place-items-center rounded text-zinc-400 outline-none hover:text-zinc-700 focus-visible:ring-2 focus-visible:ring-indigo-500/70 dark:hover:text-zinc-200"
              >
                <X className="size-3.5" aria-hidden />
              </button>
            ) : null}
          </label>
          {q ? (
            <div className="flex items-center gap-1" role="group" aria-label="Search results">
              <span aria-live="polite" data-match-count className="min-w-[56px] text-center text-[12px] tabular-nums text-zinc-500 dark:text-zinc-400">
                {matches.length ? `${Math.min(cur, matches.length - 1) + 1} of ${matches.length}${matchTruncated ? "+" : ""}` : "No matches"}
              </span>
              <IconButton label="Previous match" onClick={() => step(-1)} disabled={!matches.length}>
                <ChevronUp className="size-4" aria-hidden />
              </IconButton>
              <IconButton label="Next match" onClick={() => step(1)} disabled={!matches.length}>
                <ChevronDown className="size-4" aria-hidden />
              </IconButton>
            </div>
          ) : null}
          <div className="ml-auto flex items-center gap-0.5">
            <IconButton label="Expand all" onClick={() => setOpen(new Set(branchIds(data, Infinity)))}>
              <ChevronsUpDown className="size-4" aria-hidden />
            </IconButton>
            <IconButton label="Collapse all" onClick={() => setOpen(new Set())}>
              <ChevronsDownUp className="size-4" aria-hidden />
            </IconButton>
            <IconButton label="Copy all as JSON" onClick={() => void copyText(toJsonText(data)).then((ok) => flash(ok ? "Copied the JSON" : "Could not copy", "all"))}>
              {copied === "all" ? <Check className="size-4 text-emerald-500" aria-hidden /> : <Copy className="size-4" aria-hidden />}
            </IconButton>
          </div>
        </div>
      ) : null}

      <div
        ref={treeRef}
        role="tree"
        aria-label={label}
        aria-multiselectable={false}
        onKeyDown={onKeyDown}
        onScroll={(e) => {
          const t = (e.currentTarget as HTMLDivElement).scrollTop;
          setView((v) => (Math.abs(v.top - t) < 1 ? v : { ...v, top: t }));
        }}
        className="relative overflow-auto overscroll-contain [scrollbar-width:thin]"
        style={{ height }}
      >
        <div style={{ height: rows.length * ROW, minWidth: "100%", position: "relative" }}>
          {rows.slice(first, last).map((r, k) => {
            const i = first + k;
            if (r.line === "close") {
              return (
                <div
                  key={`${r.id}\u0001c`}
                  aria-hidden
                  style={{ position: "absolute", top: i * ROW, left: 0, right: 0, height: ROW, paddingLeft: 12 + r.depth * INDENT + 18 }}
                  className="flex items-center whitespace-pre text-zinc-400 dark:text-zinc-500"
                >
                  <Guides depth={r.depth} />
                  <span className="relative">
                    {r.kind === "array" ? "]" : "}"}
                    {r.comma ? "," : ""}
                  </span>
                </div>
              );
            }
            const branch = r.line === "open";
            const isFocus = r.id === tabId;
            const isSel = r.id === selId;
            const isHit = matchIds.has(r.id);
            const isCur = current?.id === r.id;
            const text = r.kind === "string" ? (r.value as string) : "";
            const isUrl = rich && r.kind === "string" && URL_RE.test(text);
            const isColor = rich && r.kind === "string" && COLOR_RE.test(text);
            const showKey = r.key === null ? Boolean(name) : typeof r.key === "string" || showIndices;
            const keyText = r.key === null ? (name ?? "") : typeof r.key === "string" ? JSON.stringify(r.key) : String(r.key);
            const rowOpen = r.open;
            return (
              <div
                key={r.id}
                role="treeitem"
                data-i={i}
                data-id={r.id}
                aria-level={r.depth + 1}
                aria-posinset={r.pos}
                aria-setsize={r.size}
                aria-expanded={branch ? rowOpen : undefined}
                aria-selected={isSel}
                tabIndex={isFocus ? 0 : -1}
                // focus can arrive by other routes than a click (Tab, a screen reader's cursor), so keep the roving row in step with it
                onFocus={() => setFocusId((cur) => (cur === r.id ? cur : r.id))}
                onClick={() => {
                  select(i);
                  if (branch) toggle(r.id);
                }}
                style={{ position: "absolute", top: i * ROW, left: 0, right: 0, height: ROW, paddingLeft: 12 + r.depth * INDENT }}
                className={cn(
                  "group flex cursor-default items-center gap-1 whitespace-pre pr-3 outline-none focus-visible:bg-indigo-500/[0.07] focus-visible:shadow-[inset_0_0_0_1.5px_rgba(99,102,241,0.7)]",
                  isSel ? "bg-indigo-500/[0.09] dark:bg-indigo-400/[0.12]" : "hover:bg-zinc-50 dark:hover:bg-white/[0.035]",
                  isHit && "shadow-[inset_2px_0_0_rgba(251,191,36,0.6)]",
                  isCur && "bg-amber-400/[0.12] dark:bg-amber-300/[0.1]",
                )}
              >
                <Guides depth={r.depth} />
                {branch ? (
                  <ChevronRight
                    className={cn(
                      "relative size-[14px] shrink-0 text-zinc-400 transition-transform duration-150 motion-reduce:transition-none dark:text-zinc-500",
                      rowOpen && "rotate-90",
                    )}
                    aria-hidden
                  />
                ) : (
                  <span className="relative inline-block w-[14px] shrink-0" aria-hidden />
                )}
                {showKey ? (
                  <>
                    <span className={cn("relative", typeof r.key === "number" ? "text-zinc-400 dark:text-zinc-500" : "text-sky-700 dark:text-sky-300")}>
                      {hl(keyText, isCur && !!current?.inKey)}
                    </span>
                    <span className="relative -ml-1 mr-1 text-zinc-400 dark:text-zinc-500">:</span>
                  </>
                ) : null}
                {branch ? (
                  <span className="relative flex min-w-0 items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                    <span>{r.kind === "array" ? "[" : "{"}</span>
                    {!rowOpen ? (
                      <>
                        <span className="min-w-0 truncate text-zinc-400 dark:text-zinc-500">{previewOf(r.value)}</span>
                        <span>
                          {r.kind === "array" ? "]" : "}"}
                          {r.comma ? "," : ""}
                        </span>
                      </>
                    ) : null}
                    <span className="shrink-0 rounded-md bg-zinc-100 px-1.5 py-[3px] font-sans text-[10.5px] text-zinc-500 dark:bg-white/[0.06] dark:text-zinc-400">
                      {r.count} {r.kind === "array" ? (r.count === 1 ? "item" : "items") : r.count === 1 ? "key" : "keys"}
                    </span>
                  </span>
                ) : (
                  <span
                    className={cn("relative flex min-w-0 items-center gap-1.5", r.circular ? "italic text-zinc-400 dark:text-zinc-500" : KIND_CLASS[r.kind])}
                    title={r.kind === "string" && text.length > 60 ? text : undefined}
                  >
                    {isColor ? <span aria-hidden className="size-3 shrink-0 rounded-[4px] ring-1 ring-black/20 dark:ring-white/25" style={{ background: text }} /> : null}
                    <span className="truncate">
                      {isUrl ? (
                        <>
                          <span>"</span>
                          <a
                            href={text}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="underline decoration-emerald-600/40 underline-offset-2 outline-none hover:decoration-current focus-visible:ring-2 focus-visible:ring-indigo-500/70 dark:decoration-emerald-300/40"
                          >
                            {hl(text, isCur && !!current?.inValue)}
                          </a>
                          <span>"</span>
                        </>
                      ) : (
                        hl(r.circular ? String(r.value) : leafText(r.value), isCur && !!current?.inValue)
                      )}
                      {r.comma ? <span className="text-zinc-400 dark:text-zinc-500">,</span> : null}
                    </span>
                  </span>
                )}
                <span
                  className="relative ml-auto flex shrink-0 items-center gap-0.5 pl-3 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                  aria-hidden
                >
                  <RowButton label="Copy the value" onClick={() => copyValue(i)} done={copied === `${r.id}\u0000v`} />
                  <RowButton label="Copy the path" onClick={() => copyPath(i)} done={copied === `${r.id}\u0000p`} path />
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex min-h-[38px] flex-wrap items-center gap-x-3 gap-y-1 border-t border-zinc-100 px-3 py-2 font-sans text-[12px] text-zinc-500 dark:border-white/[0.07] dark:text-zinc-400">
        {selRow && selPath ? (
          <>
            <code data-path className="min-w-0 max-w-full truncate font-mono text-[12px] text-zinc-800 dark:text-zinc-100">
              {formatPath(selPath)}
            </code>
            <span className="rounded-md bg-zinc-100 px-1.5 py-[3px] text-[10.5px] dark:bg-white/[0.06]">
              {selRow.kind === "array" ? `array · ${selRow.count}` : selRow.kind === "object" ? `object · ${selRow.count}` : selRow.kind}
            </span>
            <span className="ml-auto flex items-center gap-1">
              <button
                type="button"
                onClick={() => selIndex >= 0 && copyPath(selIndex)}
                className="rounded-md px-2 py-1 text-[12px] font-medium text-indigo-600 outline-none hover:bg-indigo-50 focus-visible:ring-2 focus-visible:ring-indigo-500/70 dark:text-indigo-300 dark:hover:bg-indigo-400/10"
              >
                Copy path
              </button>
              <button
                type="button"
                onClick={() => selIndex >= 0 && copyValue(selIndex)}
                className="rounded-md px-2 py-1 text-[12px] font-medium text-indigo-600 outline-none hover:bg-indigo-50 focus-visible:ring-2 focus-visible:ring-indigo-500/70 dark:text-indigo-300 dark:hover:bg-indigo-400/10"
              >
                Copy value
              </button>
            </span>
          </>
        ) : (
          <span>
            Choose a row to see its path. Keys: arrows move, <kbd className="rounded bg-zinc-100 px-1 font-mono dark:bg-white/[0.08]">c</kbd> copies the value,{" "}
            <kbd className="rounded bg-zinc-100 px-1 font-mono dark:bg-white/[0.08]">p</kbd> the path,{" "}
            <kbd className="rounded bg-zinc-100 px-1 font-mono dark:bg-white/[0.08]">/</kbd> searches.
          </span>
        )}
        {truncated ? <span className="text-amber-600 dark:text-amber-300">Showing the first {rows.length.toLocaleString("en-US")} lines</span> : null}
      </div>
      <p role="status" aria-live="polite" className="sr-only" id={`${uid}-note`}>
        {note}
      </p>
    </div>
  );
}

function Guides({ depth }: { depth: number }) {
  if (depth <= 0) return null;
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-y-0 text-zinc-200 dark:text-white/[0.07]"
      style={{ left: 12 + 6, width: depth * INDENT, backgroundImage: "linear-gradient(to right, currentColor 1px, transparent 1px)", backgroundSize: `${INDENT}px 100%` }}
    />
  );
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="grid size-8 place-items-center rounded-lg text-zinc-500 outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-500/70 disabled:opacity-40 disabled:hover:bg-transparent dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-50"
    >
      {children}
    </button>
  );
}

function RowButton({ label, onClick, done, path }: { label: string; onClick: () => void; done: boolean; path?: boolean }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="flex h-[20px] items-center gap-1 rounded-md px-1.5 font-sans text-[10.5px] text-zinc-500 outline-none hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/10 dark:hover:text-zinc-50"
    >
      {done ? <Check className="size-3 text-emerald-500" aria-hidden /> : <Copy className="size-3" aria-hidden />}
      {path ? "path" : "value"}
    </button>
  );
}
