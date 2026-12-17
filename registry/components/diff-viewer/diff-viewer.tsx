"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, ChevronUp, ChevronsUpDown, Columns2, Copy, Rows3 } from "lucide-react";
import { cn } from "@/lib/utils";

export type DiffOp = "equal" | "add" | "del";

export interface DiffPart {
  text: string;
  /** This stretch of the line is what changed */
  changed: boolean;
}

export interface DiffLine {
  op: DiffOp;
  /** The line without its line break */
  text: string;
  /** Line number in the old text, or null for an added line */
  oldNo: number | null;
  /** Line number in the new text, or null for a removed line */
  newNo: number | null;
  /** Word-level pieces, present on a changed line that has a close partner on the other side */
  parts?: DiffPart[];
}

export interface DiffViewerProps {
  /** The text before the change */
  oldText: string;
  /** The text after the change */
  newText: string;
  /** Name shown for the old side, such as a file name or a commit */
  oldLabel?: string;
  /** Name shown for the new side */
  newLabel?: string;
  /** Controlled layout. `auto` is split when there is room and unified when there is not. */
  view?: "split" | "unified" | "auto";
  /** Layout to start with when you do not control it */
  defaultView?: "split" | "unified" | "auto";
  /** Called when the layout is switched from the header */
  onViewChange?: (view: "split" | "unified") => void;
  /** Unchanged lines kept around every change. Longer stretches fold away. Use Infinity to show everything. */
  context?: number;
  /** Treat lines that differ only in spacing as the same */
  ignoreWhitespace?: boolean;
  /** Highlight the words that changed inside a changed line */
  wordDiff?: boolean;
  /** Show line numbers */
  lineNumbers?: boolean;
  /** Draw a line's text yourself, for syntax highlighting. It is used for lines without word-level pieces. */
  renderLine?: (text: string, line: DiffLine) => React.ReactNode;
  /** Height at which the diff scrolls inside itself. Without it the diff takes the space it needs. */
  maxHeight?: number | string;
  /** Accessible name for the diff */
  label?: string;
  /** Additional classes */
  className?: string;
}

// <core>
interface RawLine {
  body: string;
  eol: string;
}

/** Lines with their line breaks kept, so a missing final newline counts as a difference like it does in git */
export function splitLines(text: string): RawLine[] {
  const out: RawLine[] = [];
  const re = /([^\r\n]*)(\r\n|\n|\r|$)/g;
  while (re.lastIndex < text.length) {
    const m = re.exec(text)!;
    out.push({ body: m[1], eol: m[2] });
  }
  return out;
}

/** Edit script between two sequences of ids: which of `a` are removed and which of `b` are added (Myers' O(ND) algorithm) */
export function diffSeq(a: ArrayLike<number>, b: ArrayLike<number>, maxD = 2000) {
  const n = a.length;
  const m = b.length;
  const del = new Uint8Array(n);
  const add = new Uint8Array(m);
  let s = 0;
  while (s < n && s < m && a[s] === b[s]) s++;
  let e = 0;
  while (e < n - s && e < m - s && a[n - 1 - e] === b[m - 1 - e]) e++;
  const N = n - s - e;
  const M = m - s - e;
  const replaceAll = () => {
    for (let i = 0; i < N; i++) del[s + i] = 1;
    for (let j = 0; j < M; j++) add[s + j] = 1;
    return { del, add };
  };
  if (N === 0 || M === 0) return replaceAll();
  const max = Math.min(N + M, maxD);
  const off = max + 1;
  const V = new Int32Array(2 * max + 3);
  const trace: Int32Array[] = [];
  let found = -1;
  search: for (let d = 0; d <= max; d++) {
    trace.push(V.slice(off - d - 1, off + d + 2));
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && V[off + k - 1] < V[off + k + 1]) ? V[off + k + 1] : V[off + k - 1] + 1;
      let y = x - k;
      while (x < N && y < M && a[s + x] === b[s + y]) {
        x++;
        y++;
      }
      V[off + k] = x;
      if (x >= N && y >= M) {
        found = d;
        break search;
      }
    }
  }
  if (found < 0) return replaceAll();
  let x = N;
  let y = M;
  for (let d = found; d > 0; d--) {
    const v = trace[d];
    const k = x - y;
    const down = k === -d || (k !== d && v[k - 1 + d + 1] < v[k + 1 + d + 1]);
    const prevK = down ? k + 1 : k - 1;
    const px = v[prevK + d + 1];
    const py = px - prevK;
    if (down) add[s + py] = 1;
    else del[s + px] = 1;
    x = px;
    y = py;
  }
  return { del, add };
}

const TOKEN = /\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu;

/** Which words changed between two versions of a line, and how alike the lines are (0 to 1) */
export function wordParts(a: string, b: string) {
  const ta = a.match(TOKEN) ?? [];
  const tb = b.match(TOKEN) ?? [];
  if (ta.length > 500 || tb.length > 500) return { a: [{ text: a, changed: true }], b: [{ text: b, changed: true }], similarity: 0 };
  const ids = new Map<string, number>();
  const id = (t: string) => {
    let v = ids.get(t);
    if (v === undefined) ids.set(t, (v = ids.size));
    return v;
  };
  const { del, add } = diffSeq(ta.map(id), tb.map(id), 500);
  const build = (tokens: string[], flags: Uint8Array) => {
    const parts: DiffPart[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const changed = flags[i] === 1;
      const last = parts[parts.length - 1];
      if (last && last.changed === changed) last.text += tokens[i];
      else parts.push({ text: tokens[i], changed });
    }
    // a lone space between two changed stretches reads better as part of the change
    for (let i = 1; i < parts.length - 1; i++) {
      if (!parts[i].changed && parts[i].text.trim() === "" && parts[i - 1].changed && parts[i + 1].changed) {
        parts[i - 1].text += parts[i].text + parts[i + 1].text;
        parts.splice(i, 2);
        i--;
      }
    }
    return parts;
  };
  let common = 0;
  for (let i = 0; i < ta.length; i++) if (!del[i]) common += ta[i].length;
  return { a: build(ta, del), b: build(tb, add), similarity: a.length + b.length === 0 ? 1 : (2 * common) / (a.length + b.length) };
}

interface Op {
  op: DiffOp;
  a?: RawLine;
  b?: RawLine;
  ai: number;
  bi: number;
}

function keyOf(l: RawLine, ignoreWhitespace: boolean) {
  return ignoreWhitespace ? l.body.replace(/\s+/g, " ").trim() : l.body + "\u0000" + (l.eol === "" ? "\u0001" : l.eol);
}

function diffOps(oldText: string, newText: string, ignoreWhitespace: boolean): Op[] {
  const A = splitLines(oldText);
  const B = splitLines(newText);
  const ids = new Map<string, number>();
  const id = (s: string) => {
    let v = ids.get(s);
    if (v === undefined) ids.set(s, (v = ids.size));
    return v;
  };
  const { del, add } = diffSeq(
    A.map((l) => id(keyOf(l, ignoreWhitespace))),
    B.map((l) => id(keyOf(l, ignoreWhitespace))),
  );
  const ops: Op[] = [];
  let i = 0;
  let j = 0;
  while (i < A.length || j < B.length) {
    if ((i < A.length && del[i]) || (j < B.length && add[j])) {
      const dels: number[] = [];
      const adds: number[] = [];
      while ((i < A.length && del[i]) || (j < B.length && add[j])) {
        while (i < A.length && del[i]) dels.push(i++);
        while (j < B.length && add[j]) adds.push(j++);
      }
      for (const x of dels) ops.push({ op: "del", a: A[x], ai: x, bi: -1 });
      for (const y of adds) ops.push({ op: "add", b: B[y], ai: -1, bi: y });
    } else {
      ops.push({ op: "equal", a: A[i], b: B[j], ai: i, bi: j });
      i++;
      j++;
    }
  }
  return ops;
}

/** The lines of a diff in reading order: removed lines first, then added lines, for each stretch of change */
export function diffLines(oldText: string, newText: string, opts: { ignoreWhitespace?: boolean; wordDiff?: boolean } = {}): DiffLine[] {
  const ops = diffOps(oldText, newText, !!opts.ignoreWhitespace);
  const lines: DiffLine[] = ops.map((o) =>
    o.op === "equal"
      ? { op: "equal", text: o.b!.body, oldNo: o.ai + 1, newNo: o.bi + 1 }
      : o.op === "del"
        ? { op: "del", text: o.a!.body, oldNo: o.ai + 1, newNo: null }
        : { op: "add", text: o.b!.body, oldNo: null, newNo: o.bi + 1 },
  );
  if (opts.wordDiff !== false) {
    for (let s = 0; s < lines.length; ) {
      if (lines[s].op === "equal") {
        s++;
        continue;
      }
      let e = s;
      while (e < lines.length && lines[e].op !== "equal") e++;
      const dels = lines.slice(s, e).filter((l) => l.op === "del");
      const adds = lines.slice(s, e).filter((l) => l.op === "add");
      for (let k = 0; k < Math.min(dels.length, adds.length); k++) {
        const w = wordParts(dels[k].text, adds[k].text);
        if (w.similarity >= 0.4) {
          dels[k].parts = w.a;
          adds[k].parts = w.b;
        }
      }
      s = e;
    }
  }
  return lines;
}

/** Number each stretch of change in order. `of[i]` is -1 for an unchanged line. */
export function changeIndexes(lines: DiffLine[]) {
  const of = new Int32Array(lines.length).fill(-1);
  let count = 0;
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].op === "equal") continue;
    if (i === 0 || lines[i - 1].op === "equal") count++;
    of[i] = count - 1;
  }
  return { of, count };
}

type DiffSegment = { kind: "lines"; lines: DiffLine[] } | { kind: "fold"; key: string; lines: DiffLine[] };

/** Fold unchanged stretches that are longer than `context` lines on each side of a change */
export function foldContext(lines: DiffLine[], context: number): DiffSegment[] {
  if (!Number.isFinite(context) || context < 0 || !lines.length) return [{ kind: "lines", lines }];
  const n = lines.length;
  const keep = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (lines[i].op === "equal") continue;
    for (let j = Math.max(0, i - context); j <= Math.min(n - 1, i + context); j++) keep[j] = 1;
  }
  const out: DiffSegment[] = [];
  let i = 0;
  while (i < n) {
    let j = i;
    if (keep[i]) {
      while (j < n && keep[j]) j++;
      out.push({ kind: "lines", lines: lines.slice(i, j) });
    } else {
      while (j < n && !keep[j]) j++;
      const run = lines.slice(i, j);
      // a fold that hides a single line is not worth a row
      if (run.length < 2) out.push({ kind: "lines", lines: run });
      else out.push({ kind: "fold", key: `f${run[0].oldNo ?? run[0].newNo}`, lines: run });
    }
    i = j;
  }
  return out;
}

interface SplitRow {
  left: DiffLine | null;
  right: DiffLine | null;
}

/** Put removed lines beside the added lines that replace them */
export function pairRows(lines: DiffLine[]): SplitRow[] {
  const rows: SplitRow[] = [];
  for (let i = 0; i < lines.length; ) {
    if (lines[i].op === "equal") {
      rows.push({ left: lines[i], right: lines[i] });
      i++;
      continue;
    }
    let e = i;
    while (e < lines.length && lines[e].op !== "equal") e++;
    const dels = lines.slice(i, e).filter((l) => l.op === "del");
    const adds = lines.slice(i, e).filter((l) => l.op === "add");
    for (let k = 0; k < Math.max(dels.length, adds.length); k++) rows.push({ left: dels[k] ?? null, right: adds[k] ?? null });
    i = e;
  }
  return rows;
}

/** A standard unified diff that `patch` and `git apply` accept. Spacing is always compared exactly here. */
export function createPatch(oldText: string, newText: string, opts: { oldLabel?: string; newLabel?: string; context?: number } = {}) {
  const context = Number.isFinite(opts.context) ? Math.max(0, opts.context as number) : 3;
  const ops = diffOps(oldText, newText, false);
  let out = `--- ${opts.oldLabel ?? "a"}\n+++ ${opts.newLabel ?? "b"}\n`;
  const changed: number[] = [];
  ops.forEach((o, i) => o.op !== "equal" && changed.push(i));
  if (!changed.length) return out;
  const text = (l: RawLine) => l.body + (l.eol || "\n") + (l.eol === "" ? "\\ No newline at end of file\n" : "");
  let h = 0;
  while (h < changed.length) {
    let last = h;
    while (last + 1 < changed.length && changed[last + 1] - changed[last] <= context * 2 + 1) last++;
    const from = Math.max(0, changed[h] - context);
    const to = Math.min(ops.length - 1, changed[last] + context);
    let oldCount = 0;
    let newCount = 0;
    let body = "";
    let oldStart = 0;
    let newStart = 0;
    for (let i = from; i <= to; i++) {
      const o = ops[i];
      if (o.op !== "add") {
        if (!oldCount) oldStart = o.ai + 1;
        oldCount++;
      }
      if (o.op !== "del") {
        if (!newCount) newStart = o.bi + 1;
        newCount++;
      }
      body += (o.op === "equal" ? " " : o.op === "del" ? "-" : "+") + text((o.op === "add" ? o.b : o.a)!);
    }
    // an empty side points at the line before the change, as diff does
    if (!oldCount) oldStart = ops.slice(0, from).filter((o) => o.op !== "add").length || 0;
    if (!newCount) newStart = ops.slice(0, from).filter((o) => o.op !== "del").length || 0;
    out += `@@ -${oldStart},${oldCount} +${newStart},${newCount} @@\n${body}`;
    h = last + 1;
  }
  return out;
}
// </core>

const TONE = {
  add: {
    row: "bg-emerald-500/[0.09] dark:bg-emerald-400/[0.09]",
    no: "bg-emerald-500/[0.17] text-emerald-800/75 dark:bg-emerald-400/[0.14] dark:text-emerald-200/70",
    word: "bg-emerald-500/30 dark:bg-emerald-400/[0.34]",
    sign: "text-emerald-700 dark:text-emerald-300",
  },
  del: {
    row: "bg-rose-500/[0.09] dark:bg-rose-400/[0.09]",
    no: "bg-rose-500/[0.17] text-rose-800/75 dark:bg-rose-400/[0.14] dark:text-rose-200/70",
    word: "bg-rose-500/30 dark:bg-rose-400/[0.34]",
    sign: "text-rose-700 dark:text-rose-300",
  },
  equal: { row: "", no: "text-zinc-400 dark:text-zinc-600", word: "", sign: "text-zinc-400 dark:text-zinc-600" },
  empty: { row: "bg-zinc-500/[0.07]", no: "bg-zinc-500/[0.07]", word: "", sign: "" },
} as const;

const SIGN: Record<DiffOp, string> = { add: "+", del: "−", equal: "" };
const SR: Record<DiffOp, string> = { add: "Added: ", del: "Removed: ", equal: "" };
const NUM = "select-none px-2 text-right align-top font-mono text-[11.5px] leading-[20px] tabular-nums";
const TEXT = "whitespace-pre-wrap break-words px-1.5 align-top font-mono text-[12.5px] leading-[20px] text-zinc-800 dark:text-zinc-200";
const REVEAL = 60;

type Reveal = { top: number; bottom: number };

export function DiffViewer({
  oldText,
  newText,
  oldLabel,
  newLabel,
  view,
  defaultView = "split",
  onViewChange,
  context = 3,
  ignoreWhitespace = false,
  wordDiff = true,
  lineNumbers = true,
  renderLine,
  maxHeight,
  label = "Changes",
  className,
}: DiffViewerProps) {
  const [innerView, setInnerView] = useState(defaultView);
  const mode = view ?? innerView;
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [wide, setWide] = useState(true);
  const [current, setCurrent] = useState(-1);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (mode !== "auto") return;
    const el = rootRef.current;
    if (!el) return;
    const update = () => setWide(el.clientWidth >= 720);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode]);
  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const layout = mode === "auto" ? (wide ? "split" : "unified") : mode;
  const lines = useMemo(() => diffLines(oldText, newText, { ignoreWhitespace, wordDiff }), [oldText, newText, ignoreWhitespace, wordDiff]);
  const { changeOf, changeCount } = useMemo(() => {
    const { of, count } = changeIndexes(lines);
    const map = new Map<DiffLine, number>();
    lines.forEach((l, i) => map.set(l, of[i]));
    return { changeOf: map, changeCount: count };
  }, [lines]);
  const segments = useMemo(() => foldContext(lines, context), [lines, context]);
  const stats = useMemo(() => {
    let add = 0;
    let del = 0;
    for (const l of lines) l.op === "add" ? add++ : l.op === "del" && del++;
    return { add, del };
  }, [lines]);

  // the fold rows you have opened belong to one diff: a new diff starts folded again
  const [opened, setOpened] = useState<{ lines: DiffLine[]; map: Record<string, Reveal> }>({ lines, map: {} });
  const reveal = opened.lines === lines ? opened.map : {};
  const setReveal = (key: string, r: Reveal) => setOpened((o) => ({ lines, map: { ...(o.lines === lines ? o.map : {}), [key]: r } }));

  useEffect(() => setCurrent(-1), [lines]);

  const go = (delta: number) => {
    if (!changeCount) return;
    setCurrent((c) => (c < 0 ? (delta > 0 ? 0 : changeCount - 1) : (c + delta + changeCount) % changeCount));
  };
  useEffect(() => {
    if (current < 0) return;
    const el = rootRef.current?.querySelector<HTMLElement>(`[data-change-first="${current}"]`);
    if (!el) return;
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    const sc = scrollRef.current;
    if (maxHeight !== undefined && sc) {
      const er = el.getBoundingClientRect();
      const cr = sc.getBoundingClientRect();
      sc.scrollTo({ top: sc.scrollTop + (er.top - cr.top) - sc.clientHeight / 2 + er.height / 2, behavior });
    } else el.scrollIntoView({ block: "center", behavior });
  }, [current, maxHeight]);

  const setView = (v: "split" | "unified") => {
    if (view === undefined) setInnerView(v);
    onViewChange?.(v);
  };

  const copyPatch = async () => {
    try {
      await navigator.clipboard.writeText(createPatch(oldText, newText, { oldLabel, newLabel, context }));
      setCopied(true);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 1700);
    } catch {
      /* clipboard not available */
    }
  };

  const split = layout === "split";
  const numCols = lineNumbers ? 2 : 0;
  const cols = split ? numCols + 4 : numCols + 2;
  const same = !oldLabel || !newLabel || oldLabel === newLabel;

  const text = (l: DiffLine) => {
    if (l.parts) {
      const tone = TONE[l.op];
      return l.parts.map((p, i) =>
        p.changed ? (
          l.op === "add" ? (
            <ins key={i} className={cn("rounded-[3px] no-underline", tone.word)}>
              {p.text}
            </ins>
          ) : (
            <del key={i} className={cn("rounded-[3px] no-underline", tone.word)}>
              {p.text}
            </del>
          )
        ) : (
          <React.Fragment key={i}>{p.text}</React.Fragment>
        ),
      );
    }
    if (renderLine) return renderLine(l.text, l);
    return l.text === "" ? " " : l.text;
  };

  const rowsOf = (seg: DiffLine[]) => {
    const nodes: React.ReactNode[] = [];
    const seen = new Set<number>();
    const firstOf = (l: DiffLine | null) => {
      if (!l) return undefined;
      const idx = changeOf.get(l) ?? -1;
      return idx >= 0 && !seen.has(idx) ? (seen.add(idx), idx) : undefined;
    };
    const mark = (l: DiffLine | null) => (l ? (changeOf.get(l) ?? -1) : -1);
    if (split) {
      pairRows(seg).forEach((r, i) => {
        const idx = mark(r.left ?? r.right);
        const first = firstOf(r.left ?? r.right);
        const isCurrent = idx >= 0 && idx === current;
        const side = (l: DiffLine | null, which: "old" | "new") => {
          const t = l ? TONE[l.op] : TONE.empty;
          const n = which === "old" ? l?.oldNo : l?.newNo;
          return (
            <>
              {lineNumbers ? <td className={cn(NUM, t.no, isCurrent && which === "old" && "shadow-[inset_3px_0_0_0_#818cf8]")}>{n ?? ""}</td> : null}
              <td aria-hidden className={cn("w-5 select-none px-0 text-center align-top font-mono text-[12.5px] leading-[20px]", t.row, l && t.sign)}>
                {l ? SIGN[l.op] : ""}
              </td>
              <td className={cn(TEXT, t.row)}>
                {l ? (
                  <>
                    <span className="sr-only">{SR[l.op]}</span>
                    {text(l)}
                  </>
                ) : null}
              </td>
            </>
          );
        };
        nodes.push(
          <tr key={`${i}-${r.left?.oldNo}-${r.right?.newNo}`} data-change={idx >= 0 ? idx : undefined} data-change-first={first}>
            {side(r.left && r.left.op !== "add" ? r.left : null, "old")}
            {side(r.right && r.right.op !== "del" ? r.right : null, "new")}
          </tr>,
        );
      });
    } else {
      seg.forEach((l, i) => {
        const idx = changeOf.get(l) ?? -1;
        const first = firstOf(l);
        const t = TONE[l.op];
        const isCurrent = idx >= 0 && idx === current;
        nodes.push(
          <tr key={`${i}-${l.oldNo}-${l.newNo}`} data-change={idx >= 0 ? idx : undefined} data-change-first={first}>
            {lineNumbers ? (
              <>
                <td className={cn(NUM, t.no, isCurrent && "shadow-[inset_3px_0_0_0_#818cf8]")}>{l.oldNo ?? ""}</td>
                <td className={cn(NUM, t.no)}>{l.newNo ?? ""}</td>
              </>
            ) : null}
            <td aria-hidden className={cn("w-5 select-none px-0 text-center align-top font-mono text-[12.5px] leading-[20px]", t.row, t.sign)}>
              {SIGN[l.op]}
            </td>
            <td className={cn(TEXT, t.row)}>
              <span className="sr-only">{SR[l.op]}</span>
              {text(l)}
            </td>
          </tr>,
        );
      });
    }
    return nodes;
  };

  const foldRow = (key: string, hiddenCount: number, onTop: (() => void) | null, onBottom: (() => void) | null, onAll: () => void, big: boolean) => (
    <tr key={key}>
      <td colSpan={cols} className="border-y border-zinc-200 bg-zinc-100/70 p-0 dark:border-white/[0.05] dark:bg-white/[0.035]">
        <div className="flex items-center gap-3 px-3 py-1">
          <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-zinc-400 dark:text-zinc-500" aria-hidden />
          <span className="text-[12px] text-zinc-500 dark:text-zinc-400">
            {hiddenCount.toLocaleString("en-US")} unchanged {hiddenCount === 1 ? "line" : "lines"}
          </span>
          <span className="ml-auto flex items-center gap-1">
            {onTop ? (
              <FoldButton onClick={onTop}>
                <ChevronUp className="h-3 w-3" aria-hidden />
                Show {REVEAL} above
              </FoldButton>
            ) : null}
            {onBottom ? (
              <FoldButton onClick={onBottom}>
                <ChevronDown className="h-3 w-3" aria-hidden />
                Show {REVEAL} below
              </FoldButton>
            ) : null}
            <FoldButton onClick={onAll}>{big ? `Show all ${hiddenCount.toLocaleString("en-US")}` : "Show"}</FoldButton>
          </span>
        </div>
      </td>
    </tr>
  );

  const body: React.ReactNode[] = [];
  segments.forEach((seg, si) => {
    if (seg.kind === "lines") {
      body.push(...rowsOf(seg.lines));
      return;
    }
    const r = reveal[seg.key] ?? { top: 0, bottom: 0 };
    const n = seg.lines.length;
    const hidden = n - r.top - r.bottom;
    if (hidden <= 0) {
      body.push(...rowsOf(seg.lines));
      return;
    }
    const first = si === 0;
    const lastSeg = si === segments.length - 1;
    if (r.top) body.push(...rowsOf(seg.lines.slice(0, r.top)));
    // a fold at the very start or end only has one neighbour, so only one side to open from
    const canTop = !first;
    const canBottom = !lastSeg;
    const big = hidden > REVEAL * 2;
    body.push(
      foldRow(
        seg.key,
        hidden,
        big && canTop ? () => setReveal(seg.key, { ...r, top: r.top + REVEAL }) : null,
        big && canBottom ? () => setReveal(seg.key, { ...r, bottom: r.bottom + REVEAL }) : null,
        () => setReveal(seg.key, { top: 0, bottom: n }),
        big,
      ),
    );
    if (r.bottom) body.push(...rowsOf(seg.lines.slice(n - r.bottom)));
  });

  const total = stats.add + stats.del;
  const greenBlocks = total ? Math.max(stats.add ? 1 : 0, Math.round((5 * stats.add) / total)) : 0;
  const redBlocks = total ? Math.max(stats.del ? 1 : 0, 5 - greenBlocks) : 0;

  return (
    <div
      ref={rootRef}
      onKeyDown={(e) => {
        if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest("input, textarea, select")) return;
        if (e.key === "n") go(1);
        else if (e.key === "p") go(-1);
      }}
      className={cn("overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-white/[0.08] dark:bg-[#0d0d10]", className)}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-zinc-200 bg-zinc-50 px-3 py-2 dark:border-white/[0.06] dark:bg-white/[0.03]">
        <div className="flex min-w-0 flex-1 items-center gap-2 font-mono text-[12.5px] text-zinc-600 dark:text-zinc-300">
          {same ? (
            <span className="truncate">{newLabel ?? oldLabel ?? label}</span>
          ) : (
            <>
              <span className="truncate text-rose-700 dark:text-rose-300">{oldLabel}</span>
              <span aria-hidden className="text-zinc-400">
                →
              </span>
              <span className="truncate text-emerald-700 dark:text-emerald-300">{newLabel}</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-2 font-mono text-[12px] tabular-nums" data-diff-stats>
          <span className="text-emerald-700 dark:text-emerald-300">+{stats.add}</span>
          <span className="text-rose-700 dark:text-rose-300">−{stats.del}</span>
          <span aria-hidden className="flex gap-[2px]">
            {Array.from({ length: 5 }, (_, i) => (
              <span
                key={i}
                className={cn(
                  "h-2.5 w-2.5 rounded-[2px]",
                  i < greenBlocks
                    ? "bg-emerald-500 dark:bg-emerald-400"
                    : i < greenBlocks + redBlocks
                      ? "bg-rose-500 dark:bg-rose-400"
                      : "bg-zinc-300 dark:bg-white/[0.12]",
                )}
              />
            ))}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="flex items-center rounded-lg bg-zinc-200/70 p-0.5 dark:bg-white/[0.06]">
            <IconButton label="Previous change (P)" onClick={() => go(-1)} disabled={!changeCount}>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden />
            </IconButton>
            <span
              className="min-w-[3.1rem] select-none text-center font-mono text-[11.5px] tabular-nums text-zinc-600 dark:text-zinc-400"
              aria-live="polite"
              data-diff-position
            >
              {changeCount ? `${current < 0 ? "–" : current + 1} / ${changeCount}` : "0 / 0"}
            </span>
            <IconButton label="Next change (N)" onClick={() => go(1)} disabled={!changeCount}>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden />
            </IconButton>
          </div>
          <div role="radiogroup" aria-label="Layout" className="flex rounded-lg bg-zinc-200/70 p-0.5 dark:bg-white/[0.06]">
            {(
              [
                { id: "split", label: "Split", icon: Columns2 },
                { id: "unified", label: "Unified", icon: Rows3 },
              ] as const
            ).map((o) => (
              <button
                key={o.id}
                type="button"
                role="radio"
                aria-checked={layout === o.id}
                aria-label={o.label}
                title={o.label}
                onClick={() => setView(o.id)}
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/80",
                  layout === o.id
                    ? "bg-white text-zinc-900 shadow-sm dark:bg-white/[0.14] dark:text-zinc-50 dark:shadow-none"
                    : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200",
                )}
              >
                <o.icon className="h-3.5 w-3.5" aria-hidden />
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={copyPatch}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-zinc-200/70 px-2.5 text-[12px] font-medium text-zinc-700 outline-none transition-colors hover:bg-zinc-200 focus-visible:ring-2 focus-visible:ring-indigo-400/80 dark:bg-white/[0.06] dark:text-zinc-300 dark:hover:bg-white/[0.1]"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-300" aria-hidden />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden />
            )}
            <span aria-live="polite">{copied ? "Copied" : "Copy patch"}</span>
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        role="region"
        aria-label={label}
        tabIndex={0}
        style={maxHeight !== undefined ? { maxHeight } : undefined}
        className={cn(
          "overflow-auto outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-400/70",
          maxHeight !== undefined && "overscroll-contain",
        )}
      >
        {changeCount === 0 ? (
          <p className="px-4 py-10 text-center text-[13px] text-zinc-500 dark:text-zinc-400">
            {lines.length ? "No differences" : "Both sides are empty"}
          </p>
        ) : (
          <table className="w-full table-fixed border-collapse">
            <caption className="sr-only">{`${label}: ${stats.add} added and ${stats.del} removed lines`}</caption>
            <colgroup>
              {split ? (
                <>
                  {lineNumbers ? <col style={{ width: "3.25rem" }} /> : null}
                  <col style={{ width: "1.25rem" }} />
                  <col />
                  {lineNumbers ? <col style={{ width: "3.25rem" }} /> : null}
                  <col style={{ width: "1.25rem" }} />
                  <col />
                </>
              ) : (
                <>
                  {lineNumbers ? (
                    <>
                      <col style={{ width: "3.25rem" }} />
                      <col style={{ width: "3.25rem" }} />
                    </>
                  ) : null}
                  <col style={{ width: "1.25rem" }} />
                  <col />
                </>
              )}
            </colgroup>
            <tbody>{body}</tbody>
          </table>
        )}
      </div>
    </div>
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
      className="flex h-7 w-7 items-center justify-center rounded-md text-zinc-600 outline-none transition-colors hover:bg-white hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-400/80 disabled:opacity-40 disabled:hover:bg-transparent dark:text-zinc-400 dark:hover:bg-white/[0.1] dark:hover:text-zinc-100"
    >
      {children}
    </button>
  );
}

function FoldButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11.5px] font-medium text-zinc-600 outline-none transition-colors hover:bg-zinc-200 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-400/80 dark:text-zinc-400 dark:hover:bg-white/[0.08] dark:hover:text-zinc-100"
    >
      {children}
    </button>
  );
}
