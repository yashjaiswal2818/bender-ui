"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { ArrowDownToLine, ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { VirtualList, type VirtualListHandle, type VirtualListRange } from "./virtual-list";

/* ---------- a deterministic audit log, newest first ---------- */

type Level = "info" | "warn" | "error";
type Head = { kind: "day"; key: string; label: string; count: number };
type Ev = { kind: "event"; key: string; id: number; time: string; actor: string; verb: string; target: string; level: Level; detail: string[] };
type LogRow = Head | Ev;

const TOTAL = 100_000;
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ACTORS = ["maya.r", "dev.k", "ops-bot", "li.chen", "ana.s", "tomas", "priya", "ci-runner", "j.okafor", "sam"];
const REGIONS = ["eu-west-1", "us-east-1", "ap-south-1", "us-west-2"];
const ACTIONS: { verb: string; targets: string[]; level: Level; weight: number }[] = [
  { verb: "deployed", targets: ["api-gateway", "billing-worker", "web-app", "search-index", "auth-service"], level: "info", weight: 30 },
  { verb: "signed in to", targets: ["the admin console", "the billing portal", "the dashboard"], level: "info", weight: 22 },
  { verb: "created", targets: ["an API token", "a webhook", "a staging environment"], level: "info", weight: 12 },
  { verb: "exported", targets: ["the invoices CSV", "the audit trail", "user data"], level: "info", weight: 8 },
  { verb: "rotated the key for", targets: ["stripe-live", "s3-uploads", "sendgrid", "github-app"], level: "info", weight: 8 },
  { verb: "changed the role of", targets: ["j.okafor to admin", "priya to viewer", "sam to billing"], level: "warn", weight: 6 },
  { verb: "deleted", targets: ["a stale preview", "an unused token", "the old bucket"], level: "warn", weight: 6 },
  { verb: "paused", targets: ["the nightly backup", "the email queue"], level: "warn", weight: 4 },
  { verb: "rolled back", targets: ["billing-worker", "search-index", "web-app"], level: "warn", weight: 2 },
  { verb: "failed to sign in to", targets: ["the admin console", "the billing portal"], level: "error", weight: 2 },
];

function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pad = (n: number, w = 2) => String(n).padStart(w, "0");
const pick = <T,>(r: () => number, list: T[]) => list[Math.floor(r() * list.length)];
const fmt = (n: number) => n.toLocaleString("en-US");

function event(r: () => number, id: number, second: number): Ev {
  let roll = r() * ACTIONS.reduce((s, a) => s + a.weight, 0);
  const action = ACTIONS.find((a) => (roll -= a.weight) < 0) ?? ACTIONS[0];
  const ms = 8 + Math.floor(r() * 480);
  return {
    kind: "event",
    key: `e${id}`,
    id,
    time: `${pad(Math.floor(second / 3600))}:${pad(Math.floor((second % 3600) / 60))}:${pad(second % 60)}`,
    actor: pick(r, ACTORS),
    verb: action.verb,
    target: pick(r, action.targets),
    level: action.level,
    detail: [
      `request   ${Math.floor(r() * 0xffffffff)
        .toString(16)
        .padStart(8, "0")}`,
      `region    ${pick(r, REGIONS)}`,
      `ip        10.${Math.floor(r() * 255)}.${Math.floor(r() * 255)}.${Math.floor(r() * 255)}`,
      `took      ${ms} ms`,
    ],
  };
}

let cache: { rows: LogRow[]; heads: number[]; rowOf: Int32Array } | null = null;
function build() {
  if (cache) return cache;
  const r = rng(11);
  const rows: LogRow[] = [];
  const heads: number[] = [];
  const rowOf = new Int32Array(TOTAL + 1);
  const base = Date.UTC(2026, 11, 14);
  let id = TOTAL;
  for (let day = 0; id > 0; day++) {
    const count = Math.min(id, 70 + Math.floor(r() * 41));
    const d = new Date(base - day * 86_400_000);
    heads.push(rows.length);
    rows.push({
      kind: "day",
      key: `d${day}`,
      label: `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
      count,
    });
    const seconds = Array.from({ length: count }, () => Math.floor(r() * 86_400)).sort((a, b) => b - a);
    for (const s of seconds) {
      rowOf[id] = rows.length;
      rows.push(event(r, id--, s));
    }
  }
  cache = { rows, heads, rowOf };
  return cache;
}

/* ---------- a live log, newest at the bottom ---------- */

type Line = { key: number; time: string; level: Level; svc: string; text: string; stack?: string[] };
const SERVICES = ["api-gateway", "billing-worker", "search-index", "auth-service"];
const PATHS = ["/v1/orders", "/v1/invoices", "/v1/search", "/v1/session", "/v1/webhooks"];

function makeLine(r: () => number, key: number, clock: number): Line {
  const roll = r();
  const level: Level = roll < 0.06 ? "error" : roll < 0.2 ? "warn" : "info";
  const svc = pick(r, SERVICES);
  const path = pick(r, PATHS);
  const ms = 6 + Math.floor(r() * 380);
  const status = level === "error" ? 500 : level === "warn" ? 429 : 200;
  const s = clock % 86_400;
  return {
    key,
    time: `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}.${pad(Math.floor(r() * 1000), 3)}`,
    level,
    svc,
    text: `${pick(r, ["GET", "POST", "PUT"])} ${path} ${status} ${ms}ms`,
    stack:
      level === "error"
        ? [
            `at handle (${svc}/handler.ts:${40 + Math.floor(r() * 90)})`,
            `at run (${svc}/queue.ts:${10 + Math.floor(r() * 60)})`,
            "at process.processTicksAndRejections (node:internal)",
          ]
        : undefined,
  };
}
function seedLines(count: number) {
  const r = rng(5);
  return Array.from({ length: count }, (_, i) => makeLine(r, i, 41_000 + i));
}

const DOT: Record<Level, string> = { info: "bg-zinc-500", warn: "bg-amber-400", error: "bg-rose-400" };
const TAG: Record<Level, string> = { info: "text-zinc-500", warn: "text-amber-300", error: "text-rose-300" };

const MODES = [
  { id: "audit", label: "Audit log" },
  { id: "tail", label: "Live tail" },
] as const;

/* ---------- the two lists ---------- */

function AuditLog({ onRange }: { onRange: (r: VirtualListRange) => void }) {
  const { rows, heads, rowOf } = build();
  const [open, setOpen] = useState<Set<number>>(() => new Set());
  const [flash, setFlash] = useState<number | null>(null);
  const [goto, setGoto] = useState("");
  const handle = useRef<VirtualListHandle>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const toggle = useCallback((id: number) => {
    setOpen((s) => {
      const next = new Set(s);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  const jump = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Math.min(TOTAL, Math.max(1, Number(goto.replace(/[^\d]/g, "")) || 0));
    if (!n) return;
    setGoto(fmt(n));
    handle.current?.scrollToIndex(rowOf[n], { align: "center", behavior: "smooth" });
    setFlash(n);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFlash(null), 2200);
  };

  return (
    <>
      <form onSubmit={jump} className="flex items-center gap-2">
        <label htmlFor="vl-goto" className="text-[12px] text-zinc-500">
          Go to event
        </label>
        <input
          id="vl-goto"
          inputMode="numeric"
          aria-label="Go to event number"
          value={goto}
          onChange={(e) => setGoto(e.target.value)}
          placeholder="52,000"
          className="h-8 w-[104px] rounded-lg bg-white/[0.05] px-2.5 font-mono text-[12.5px] tabular-nums text-zinc-100 outline-none ring-1 ring-white/[0.06] placeholder:text-zinc-600 focus:ring-indigo-400/70"
        />
        <button
          type="submit"
          className="h-8 rounded-lg bg-white/[0.08] px-3 text-[12.5px] font-medium text-zinc-100 outline-none transition-colors hover:bg-white/[0.13] focus-visible:ring-2 focus-visible:ring-indigo-400/80"
        >
          Go
        </button>
      </form>
      <div className="overflow-hidden rounded-2xl bg-white/[0.025] ring-1 ring-white/[0.06]">
        <VirtualList
          ref={handle}
          label="Audit log"
          height={360}
          items={rows}
          stickyIndices={heads}
          getKey={(r) => r.key}
          estimateSize={(i) => (rows[i].kind === "day" ? 32 : 45)}
          onRangeChange={onRange}
          renderItem={(r) =>
            r.kind === "day" ? (
              <div className="flex h-8 items-center justify-between border-b border-white/[0.07] bg-[#15151a] px-4 text-[11px] font-medium uppercase tracking-[0.1em] text-zinc-400">
                <span>{r.label}</span>
                <span className="font-mono normal-case tracking-normal text-zinc-600">{r.count} events</span>
              </div>
            ) : (
              <div
                data-event={r.id}
                className={cn(
                  "border-b border-white/[0.04] transition-colors duration-500 motion-reduce:transition-none",
                  flash === r.id && "bg-indigo-400/[0.14]",
                )}
              >
                <button
                  type="button"
                  aria-expanded={open.has(r.id)}
                  onClick={() => toggle(r.id)}
                  className="flex h-11 w-full items-center gap-3 px-4 text-left outline-none transition-colors hover:bg-white/[0.03] focus-visible:bg-white/[0.05] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-400/70"
                >
                  <span className="w-[58px] shrink-0 font-mono text-[11.5px] tabular-nums text-zinc-500">{r.time}</span>
                  <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", DOT[r.level])} aria-hidden />
                  <span className="sr-only">{r.level}</span>
                  <span className="min-w-0 flex-1 truncate text-[13px] text-zinc-400">
                    <b className="font-medium text-zinc-100">{r.actor}</b> {r.verb}{" "}
                    <span className="font-mono text-[12px] text-zinc-300">{r.target}</span>
                  </span>
                  <span className="shrink-0 font-mono text-[11px] tabular-nums text-zinc-600">#{fmt(r.id)}</span>
                  <ChevronRight
                    className={cn(
                      "h-3.5 w-3.5 shrink-0 text-zinc-600 transition-transform motion-reduce:transition-none",
                      open.has(r.id) && "rotate-90",
                    )}
                    aria-hidden
                  />
                </button>
                {open.has(r.id) ? (
                  <pre className="mx-4 mb-3 overflow-x-auto rounded-lg bg-black/30 px-3 py-2.5 font-mono text-[11.5px] leading-[18px] text-zinc-400 ring-1 ring-white/[0.05]">
                    {r.detail.join("\n")}
                  </pre>
                ) : null}
              </div>
            )
          }
        />
      </div>
    </>
  );
}

function LiveTail({
  listRef,
  onRange,
  atEnd,
}: {
  listRef: React.RefObject<VirtualListHandle | null>;
  onRange: (r: VirtualListRange) => void;
  atEnd: boolean;
}) {
  const [lines, setLines] = useState<Line[]>(() => seedLines(4000));
  const [running, setRunning] = useState(true);
  const feed = useRef({ r: rng(99), key: 4000, clock: 41_000 + 4000 });

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      const f = feed.current;
      const batch = 1 + Math.floor(f.r() * 3);
      const add: Line[] = [];
      for (let i = 0; i < batch; i++) add.push(makeLine(f.r, f.key++, f.clock++));
      setLines((l) => [...l, ...add]);
    }, 450);
    return () => window.clearInterval(id);
  }, [running]);

  return (
    <>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setRunning((v) => !v)}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-white/[0.08] px-3 text-[12.5px] font-medium text-zinc-100 outline-none transition-colors hover:bg-white/[0.13] focus-visible:ring-2 focus-visible:ring-indigo-400/80"
        >
          {running ? <Pause className="h-3.5 w-3.5" aria-hidden /> : <Play className="h-3.5 w-3.5" aria-hidden />}
          {running ? "Pause feed" : "Resume feed"}
        </button>
        <span className="text-[12px] text-zinc-500" aria-live="polite">
          {atEnd ? "Following the newest line" : "Scrolled up, the feed keeps arriving below"}
        </span>
      </div>
      <div className="relative overflow-hidden rounded-2xl bg-[#08080a] ring-1 ring-white/[0.06]">
        <VirtualList
          ref={listRef}
          label="Live log"
          height={360}
          items={lines}
          getKey={(l) => l.key}
          estimateSize={24}
          followOutput
          initialIndex={lines.length - 1}
          onRangeChange={onRange}
          renderItem={(l) => (
            <div className="px-4 py-[3px] font-mono text-[12px] leading-[18px]">
              <div className="flex gap-3">
                <span className="shrink-0 tabular-nums text-zinc-600">{l.time}</span>
                <span className={cn("w-[38px] shrink-0 font-medium uppercase", TAG[l.level])}>{l.level}</span>
                <span className="w-[104px] shrink-0 truncate text-zinc-500">{l.svc}</span>
                <span className="min-w-0 truncate text-zinc-300">{l.text}</span>
              </div>
              {l.stack ? (
                <div className="mt-0.5 pl-[170px] text-rose-300/70">
                  {l.stack.map((s, i) => (
                    <div key={i} className="truncate">
                      {s}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          )}
        />
        {!atEnd ? (
          <button
            type="button"
            onClick={() => listRef.current?.scrollToEnd({ behavior: "smooth" })}
            className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-indigo-400 px-3.5 py-1.5 text-[12px] font-semibold text-zinc-950 shadow-lg shadow-black/40 outline-none transition-colors hover:bg-indigo-300 focus-visible:ring-2 focus-visible:ring-white"
          >
            <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden />
            Jump to latest
          </button>
        ) : null}
      </div>
    </>
  );
}

export default function VirtualListDemo() {
  const [mode, setMode] = useState<(typeof MODES)[number]["id"]>("audit");
  const [range, setRange] = useState<VirtualListRange>({ start: 0, end: 0, total: 0, rendered: 0 });
  const listRef = useRef<VirtualListHandle>(null);

  const onRange = useCallback((r: VirtualListRange) => {
    setRange((p) => (p.start === r.start && p.end === r.end && p.total === r.total && p.rendered === r.rendered ? p : r));
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div className="dark flex w-full items-center justify-center px-4 py-10">
        <div className="flex w-full max-w-[780px] flex-col gap-4 rounded-[26px] bg-[#0d0d10] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[12px] font-medium text-zinc-500">Virtual list</p>
              <p className="mt-0.5 font-display text-[22px] font-semibold leading-tight tracking-[-0.03em] text-zinc-50">
                {fmt(TOTAL)} events, only the visible ones on the page
              </p>
            </div>
            <div role="radiogroup" aria-label="Demo" className="flex gap-0.5 rounded-2xl bg-white/[0.04] p-1 ring-1 ring-white/[0.06]">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="radio"
                  aria-checked={m.id === mode}
                  onClick={() => setMode(m.id)}
                  className={cn(
                    "relative rounded-xl px-3.5 py-1.5 text-[12.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/80",
                    m.id === mode ? "text-zinc-50" : "text-zinc-400 hover:text-zinc-200",
                  )}
                >
                  {m.id === mode ? (
                    <motion.span
                      layoutId="vl-mode"
                      className="absolute inset-0 rounded-xl bg-white/[0.1]"
                      transition={{ type: "spring", stiffness: 500, damping: 38 }}
                    />
                  ) : null}
                  <span className="relative">{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {mode === "audit" ? (
            <AuditLog key="audit" onRange={onRange} />
          ) : (
            <LiveTail key="tail" listRef={listRef} onRange={onRange} atEnd={range.total === 0 || range.end >= range.total - 1} />
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-zinc-500">
            <p data-vl-stats className="font-mono tabular-nums">
              <span className="text-zinc-100">{range.rendered}</span> rows in the DOM of {fmt(range.total)}
            </p>
            <p>{mode === "audit" ? "Click a row to open it. The day header stays pinned." : "Scroll up and the view stays where you left it."}</p>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
