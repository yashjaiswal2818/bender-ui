"use client";

import React, { useMemo, useState } from "react";
import { MotionConfig, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { DiffViewer } from "./diff-viewer";

/* ---------- three realistic changes ---------- */

const PRICING_BEFORE = `declare const db: { query(sql: string): Promise<any[]> };

export interface Plan {
  id: string;
  name: string;
  price: number;
}

const TAX_RATE = 0.18;

export async function getPlans(): Promise<Plan[]> {
  const rows = await db.query("select * from plans");
  return rows.map((r) => ({ id: r.id, name: r.name, price: r.price }));
}

export function priceWithTax(plan: Plan) {
  return plan.price + plan.price * TAX_RATE;
}

export function formatPrice(amount: number) {
  return "$" + amount.toFixed(2);
}

export function planLabel(plan: Plan) {
    const name = plan.name.trim();
    const price = formatPrice(plan.price);
    return name + " (" + price + ")";
}

export async function checkout(planId: string, coupon?: string) {
  const plans = await getPlans();
  const plan = plans.find((p) => p.id === planId);
  if (!plan) throw new Error("Unknown plan");
  let total = priceWithTax(plan);
  if (coupon === "LAUNCH") {
    total = total * 0.8;
  }
  return { planId, total: formatPrice(total) };
}
`;

const PRICING_AFTER = `declare const db: { query(sql: string): Promise<any[]> };

export interface Plan {
  id: string;
  name: string;
  price: number;
  currency: "USD" | "INR";
}

const TAX_RATES = { USD: 0, INR: 0.18 } as const;
const COUPONS: Record<string, number> = { LAUNCH: 0.2, FRIENDS: 0.1 };

export async function getPlans(): Promise<Plan[]> {
  const rows = await db.query("select * from plans where active = true");
  return rows.map((r) => ({ id: r.id, name: r.name, price: r.price, currency: r.currency }));
}

export function priceWithTax(plan: Plan) {
  const tax = plan.price * TAX_RATES[plan.currency];
  return Math.round((plan.price + tax) * 100) / 100;
}

export function formatPrice(amount: number, currency: Plan["currency"]) {
  return new Intl.NumberFormat("en", { style: "currency", currency }).format(amount);
}

export function planLabel(plan: Plan) {
  const name = plan.name.trim();
  const price = formatPrice(plan.price, plan.currency);
  return name + " (" + price + ")";
}

export async function checkout(planId: string, coupon?: string) {
  const plans = await getPlans();
  const plan = plans.find((p) => p.id === planId);
  if (!plan) throw new Error(\`Unknown plan: \${planId}\`);
  const discount = coupon ? (COUPONS[coupon.toUpperCase()] ?? 0) : 0;
  const total = priceWithTax(plan) * (1 - discount);
  return { planId, total: formatPrice(total, plan.currency) };
}
`;

const NOTES_BEFORE = `# Release notes

## 2.3.0

Added a new export button to the reports page. It downloads the current table as a CSV file.
The settings page now remembers which tab you had open when you left it.
Fixed a bug where the sidebar would stay collapsed after resizing the window.

## 2.2.0

Reports can be filtered by date range.
`;

const NOTES_AFTER = `# Release notes

## 2.3.0

Added an export button to the reports page. It downloads the table you are looking at as a CSV file.
The settings page now remembers the tab you had open when you left it.
Fixed a bug where the sidebar stayed collapsed after the window was resized.
Dates in exported files now use the ISO format, so spreadsheets sort them correctly.

## 2.2.0

Reports can be filtered by date range.
`;

function locale(variant: "before" | "after") {
  const lines = ["{"];
  for (let i = 0; i < 3000; i++) {
    let value = `Message number ${i}`;
    if (variant === "after") {
      if (i === 214) value = "Message number 214, now with a longer explanation";
      if (i === 1203) value = "Message number twelve hundred and three";
      if (i === 2711) value = "Message number 2711 (updated)";
    }
    if (variant === "before" && i === 640) lines.push(`  "legacy.banner": "Old banner",`);
    if (variant === "after" && i === 1500) lines.push(`  "settings.export": "Export your data",`);
    lines.push(`  "key.${String(i).padStart(4, "0")}": "${value}"${i === 2999 ? "" : ","}`);
  }
  lines.push("}");
  return lines.join("\n") + "\n";
}

const EXAMPLES = [
  {
    id: "code",
    label: "Code",
    file: "src/billing/pricing.ts",
    before: PRICING_BEFORE,
    after: PRICING_AFTER,
    hint: "planLabel was only re-indented: turn on Ignore whitespace and it drops out.",
  },
  {
    id: "prose",
    label: "Prose",
    file: "RELEASE_NOTES.md",
    before: NOTES_BEFORE,
    after: NOTES_AFTER,
    hint: "Changed words are marked inside each line, not just the whole line.",
  },
  {
    id: "big",
    label: "3,000 lines",
    file: "locales/en.json",
    before: locale("before"),
    after: locale("after"),
    hint: "Only the changes and their neighbours are on the page. Open the folds when you want more.",
  },
] as const;

const CONTEXTS = [
  { id: 3, label: "3" },
  { id: 10, label: "10" },
  { id: 25, label: "25" },
] as const;

function Switch({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="group flex items-center gap-2 rounded-lg px-1 py-1 text-[12.5px] text-zinc-400 outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/80"
    >
      <span
        className={cn(
          "relative h-[18px] w-8 rounded-full transition-colors motion-reduce:transition-none",
          checked ? "bg-indigo-400" : "bg-white/[0.14]",
        )}
      >
        <span
          className={cn(
            "absolute left-0.5 top-0.5 h-3.5 w-3.5 rounded-full bg-white shadow transition-transform motion-reduce:transition-none",
            checked && "translate-x-[14px]",
          )}
        />
      </span>
      <span className="group-hover:text-zinc-200">{children}</span>
    </button>
  );
}

export default function DiffViewerDemo() {
  const [id, setId] = useState<(typeof EXAMPLES)[number]["id"]>("code");
  const [ignoreWs, setIgnoreWs] = useState(false);
  const [words, setWords] = useState(true);
  const [context, setContext] = useState<number>(3);
  const ex = useMemo(() => EXAMPLES.find((e) => e.id === id)!, [id]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="dark flex w-full items-center justify-center px-4 py-10">
        <div className="flex w-full max-w-[940px] flex-col gap-4 rounded-[26px] bg-[#0d0d10] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:p-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[12px] font-medium text-zinc-500">Diff viewer</p>
              <p className="mt-0.5 font-display text-[22px] font-semibold leading-tight tracking-[-0.03em] text-zinc-50">
                Review a change, line by line and word by word
              </p>
            </div>
            <div role="radiogroup" aria-label="Example" className="flex gap-0.5 rounded-2xl bg-white/[0.04] p-1 ring-1 ring-white/[0.06]">
              {EXAMPLES.map((e) => (
                <button
                  key={e.id}
                  type="button"
                  role="radio"
                  aria-checked={e.id === id}
                  onClick={() => setId(e.id)}
                  className={cn(
                    "relative rounded-xl px-3.5 py-1.5 text-[12.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/80",
                    e.id === id ? "text-zinc-50" : "text-zinc-400 hover:text-zinc-200",
                  )}
                >
                  {e.id === id ? (
                    <motion.span
                      layoutId="diff-example"
                      className="absolute inset-0 rounded-xl bg-white/[0.1]"
                      transition={{ type: "spring", stiffness: 500, damping: 38 }}
                    />
                  ) : null}
                  <span className="relative">{e.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <Switch checked={ignoreWs} onChange={setIgnoreWs}>
              Ignore whitespace
            </Switch>
            <Switch checked={words} onChange={setWords}>
              Word diff
            </Switch>
            <div className="flex items-center gap-2 text-[12.5px] text-zinc-400">
              <span id="diff-context">Context lines</span>
              <div
                role="radiogroup"
                aria-labelledby="diff-context"
                className="flex gap-0.5 rounded-lg bg-white/[0.04] p-0.5 ring-1 ring-white/[0.06]"
              >
                {CONTEXTS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={context === c.id}
                    onClick={() => setContext(c.id)}
                    className={cn(
                      "rounded-md px-2.5 py-0.5 font-mono text-[12px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/80",
                      context === c.id ? "bg-white/[0.12] text-zinc-50" : "text-zinc-400 hover:text-zinc-200",
                    )}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <DiffViewer
            oldText={ex.before}
            newText={ex.after}
            oldLabel={ex.file}
            newLabel={ex.file}
            defaultView="auto"
            context={context}
            ignoreWhitespace={ignoreWs}
            wordDiff={words}
            maxHeight={430}
            label={`Changes to ${ex.file}`}
          />

          <p className="text-[12px] leading-relaxed text-zinc-500">
            {ex.hint} Press <kbd className="rounded bg-white/[0.08] px-1 font-mono text-[11px] text-zinc-300">N</kbd> and{" "}
            <kbd className="rounded bg-white/[0.08] px-1 font-mono text-[11px] text-zinc-300">P</kbd> to jump between changes.
          </p>
        </div>
      </div>
    </MotionConfig>
  );
}
