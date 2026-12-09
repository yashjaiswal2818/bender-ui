"use client";

import React from "react";
import { motion } from "motion/react";
import { BarChart3, Check, GitBranch, Loader2, PenLine, Rocket, Workflow, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { FeatureTabs } from "./feature-tabs";

const rise = (i: number) => ({
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { type: "spring" as const, bounce: 0.2, visualDuration: 0.5, delay: 0.12 + i * 0.07 },
});

function Frame({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className="absolute inset-0 bg-[radial-gradient(120%_90%_at_100%_0%,rgba(129,140,248,0.16),transparent_60%),radial-gradient(90%_80%_at_0%_100%,rgba(52,211,153,0.10),transparent_60%)] p-6 sm:p-8">
      <div className={cn("relative isolate h-full w-full overflow-hidden rounded-[14px] bg-[#111114] shadow-[0_0_0_1px_rgba(255,255,255,0.07),0_24px_60px_-20px_rgba(0,0,0,0.8)]", className)}>
        {children}
      </div>
    </div>
  );
}

function Cursor({ name, color, path, delay = 0 }: { name: string; color: string; path: { x: number[]; y: number[] }; delay?: number }) {
  return (
    <motion.div
      className="pointer-events-none absolute left-0 top-0 z-10"
      initial={{ x: path.x[0], y: path.y[0], opacity: 0 }}
      animate={{ x: path.x, y: path.y, opacity: 1 }}
      transition={{ duration: 5, delay, ease: "easeInOut", repeat: Infinity, repeatType: "mirror", opacity: { duration: 0.3, delay } }}
    >
      <svg width="14" height="16" viewBox="0 0 14 16" className="drop-shadow-[0_2px_3px_rgba(0,0,0,0.5)]">
        <path d="M1 1 L13 8.5 L7.3 9.6 L4.6 15 Z" fill={color} stroke="white" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
      <span className="ml-3 mt-0.5 inline-block rounded-full px-1.5 py-[1px] text-[9.5px] font-semibold text-white" style={{ background: color }}>
        {name}
      </span>
    </motion.div>
  );
}

function WritePanel() {
  return (
    <Frame>
      <div className="flex items-center gap-1.5 border-b border-white/[0.06] px-4 py-2.5">
        {["#f87171", "#fbbf24", "#34d399"].map((c) => (
          <span key={c} className="h-2 w-2 rounded-full" style={{ background: c, opacity: 0.7 }} />
        ))}
        <span className="ml-3 text-[11px] text-zinc-500">Launch plan · Q1</span>
        <span className="ml-auto flex -space-x-1.5">
          {["bg-rose-400", "bg-sky-400", "bg-amber-300"].map((c) => (
            <span key={c} className={cn("h-4 w-4 rounded-full ring-2 ring-[#111114]", c)} />
          ))}
        </span>
      </div>
      <div className="relative space-y-3 px-6 py-5">
        <motion.p {...rise(0)} className="font-display text-[19px] font-semibold tracking-[-0.02em] text-zinc-100">
          Launch plan
        </motion.p>
        <motion.p {...rise(1)} className="text-[12.5px] leading-relaxed text-zinc-400">
          We open the beta to the waitlist on{" "}
          <span className="rounded-[3px] bg-amber-300/20 px-0.5 text-amber-100 shadow-[inset_0_-1px_0_rgba(252,211,77,0.6)]">March 4</span>, then
          widen it every week as the error rate holds under 0.1%.
        </motion.p>
        <motion.div {...rise(2)} className="space-y-1.5">
          {["Email the first 2,000 signups", "Turn on usage-based billing", "Publish the changelog post"].map((t, i) => (
            <div key={t} className="flex items-center gap-2 text-[12px] text-zinc-300">
              <span className={cn("grid h-3.5 w-3.5 place-items-center rounded-[4px]", i === 0 ? "bg-emerald-400 text-emerald-950" : "ring-1 ring-inset ring-zinc-600")}>
                {i === 0 && <Check className="h-2.5 w-2.5" strokeWidth={4} />}
              </span>
              <span className={i === 0 ? "text-zinc-500 line-through" : ""}>{t}</span>
            </div>
          ))}
        </motion.div>
        <motion.div {...rise(3)} className="absolute right-5 top-[86px] w-[150px] rounded-[10px] bg-[#1b1b20] p-2.5 text-[10.5px] leading-snug text-zinc-300 shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_12px_30px_-8px_rgba(0,0,0,0.8)]">
          <span className="mb-1 flex items-center gap-1.5 font-semibold text-zinc-100">
            <span className="h-3.5 w-3.5 rounded-full bg-sky-400" />
            Dev
          </span>
          Can we move this a week? Billing needs one more pass.
        </motion.div>
        <Cursor name="Mira" color="#fb7185" path={{ x: [40, 130, 80], y: [168, 150, 178] }} delay={0.5} />
        <Cursor name="Dev" color="#38bdf8" path={{ x: [150, 210, 175], y: [6, 18, 2] }} delay={0.9} />
      </div>
    </Frame>
  );
}

function AutomatePanel() {
  const nodes = [
    { icon: <Zap className="h-3.5 w-3.5" />, title: "When a payment fails", sub: "Trigger · Stripe", tone: "text-amber-300 bg-amber-400/10" },
    { icon: <GitBranch className="h-3.5 w-3.5" />, title: "If plan is Team or above", sub: "Condition", tone: "text-violet-300 bg-violet-400/10" },
    { icon: <Workflow className="h-3.5 w-3.5" />, title: "Email the owner, open a ticket", sub: "2 actions", tone: "text-emerald-300 bg-emerald-400/10" },
  ];
  return (
    <Frame className="flex flex-col items-center justify-center">
      <div aria-hidden="true" className="absolute inset-0 -z-10" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,0.06) 1px, transparent 1px)", backgroundSize: "14px 14px" }} />
      {nodes.map((n, i) => (
        <React.Fragment key={n.title}>
          {i > 0 && (
            <svg width="2" height="30" className="overflow-visible" aria-hidden="true">
              <motion.line
                x1="1" y1="0" x2="1" y2="30"
                stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" strokeDasharray="3 3"
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1, strokeDashoffset: [0, -12] }}
                transition={{ pathLength: { duration: 0.4, delay: 0.2 + i * 0.25 }, strokeDashoffset: { duration: 0.8, repeat: Infinity, ease: "linear" } }}
              />
            </svg>
          )}
          <motion.div
            {...rise(i * 2)}
            className="flex w-[78%] max-w-[300px] items-center gap-3 rounded-[12px] bg-[#18181c] px-3.5 py-3 shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_10px_24px_-10px_rgba(0,0,0,0.8)]"
          >
            <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-[8px]", n.tone)}>{n.icon}</span>
            <span className="min-w-0">
              <span className="block truncate text-[12.5px] font-semibold text-zinc-100">{n.title}</span>
              <span className="block text-[10.5px] text-zinc-500">{n.sub}</span>
            </span>
            {i === 2 && (
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", bounce: 0.5, delay: 1.1 }}
                className="ml-auto grid h-5 w-5 place-items-center rounded-full bg-emerald-400 text-emerald-950"
              >
                <Check className="h-3 w-3" strokeWidth={3.5} />
              </motion.span>
            )}
          </motion.div>
        </React.Fragment>
      ))}
    </Frame>
  );
}

function ShipPanel() {
  const checks = ["Build", "Unit tests · 1,204", "Preview deployed", "Lighthouse 98", "Promote to production"];
  return (
    <Frame>
      <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3">
        <span className="flex items-center gap-2 text-[12px] font-medium text-zinc-200">
          <Rocket className="h-3.5 w-3.5 text-zinc-400" />
          main · a41c9e2
        </span>
        <motion.span
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2.1 }}
          className="rounded-full bg-emerald-400/10 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-300"
        >
          Live
        </motion.span>
      </div>
      <ul className="space-y-1 p-4">
        {checks.map((c, i) => (
          <motion.li key={c} {...rise(i)} className="flex items-center gap-3 rounded-[9px] px-2 py-2 text-[12.5px] text-zinc-300">
            <span className="relative grid h-4 w-4 place-items-center">
              <motion.span
                className="absolute inset-0 grid place-items-center text-zinc-500"
                initial={{ opacity: 1 }}
                animate={{ opacity: 0 }}
                transition={{ delay: 0.5 + i * 0.35 }}
              >
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              </motion.span>
              <motion.span
                className="absolute inset-0 grid place-items-center rounded-full bg-emerald-400 text-emerald-950"
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", bounce: 0.5, visualDuration: 0.3, delay: 0.5 + i * 0.35 }}
              >
                <Check className="h-2.5 w-2.5" strokeWidth={4} />
              </motion.span>
            </span>
            {c}
            <span className="ml-auto font-mono text-[10.5px] tabular-nums text-zinc-600">{[14, 38, 9, 21, 3][i]}s</span>
          </motion.li>
        ))}
      </ul>
    </Frame>
  );
}

function InsightsPanel() {
  const bars = [38, 52, 44, 61, 58, 72, 69, 84, 78, 92];
  return (
    <Frame className="flex flex-col p-5">
      <motion.div {...rise(0)}>
        <p className="text-[11px] text-zinc-500">Weekly active teams</p>
        <p className="mt-1 flex items-baseline gap-2 font-display text-[28px] font-semibold tracking-[-0.03em] text-zinc-50">
          12,480
          <span className="rounded-full bg-emerald-400/10 px-1.5 py-0.5 font-sans text-[11px] font-semibold tracking-normal text-emerald-300">+18.2%</span>
        </p>
      </motion.div>
      <div className="mt-auto flex h-[55%] items-end gap-[6px]">
        {bars.map((h, i) => (
          <motion.div
            key={i}
            className={cn("flex-1 origin-bottom rounded-t-[4px]", i === bars.length - 1 ? "bg-indigo-400" : "bg-white/[0.09]")}
            style={{ height: `${h}%` }}
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ type: "spring", bounce: 0.25, visualDuration: 0.6, delay: 0.15 + i * 0.045 }}
          />
        ))}
      </div>
      <div className="mt-2 flex justify-between font-mono text-[9.5px] text-zinc-600">
        <span>Oct 6</span>
        <span>Dec 8</span>
      </div>
    </Frame>
  );
}

const TABS = [
  {
    id: "write",
    title: "Write together",
    icon: <PenLine />,
    description: "Docs, specs and plans in one place, with live cursors and comments right where the question is.",
    content: <WritePanel />,
  },
  {
    id: "automate",
    title: "Automate the busywork",
    icon: <Workflow />,
    description: "Wire triggers to actions in a few clicks. No scripts to babysit when a payment fails at 3 a.m.",
    content: <AutomatePanel />,
  },
  {
    id: "ship",
    title: "Ship with confidence",
    icon: <Rocket />,
    description: "Every change gets a preview, checks and a one-click promote. Roll back just as fast.",
    content: <ShipPanel />,
  },
  {
    id: "insights",
    title: "See what's working",
    icon: <BarChart3 />,
    description: "Adoption, retention and revenue on one screen, updated as it happens.",
    content: <InsightsPanel />,
  },
];

export default function FeatureTabsDemo() {
  return (
    <div className="dark w-full px-6 py-12 sm:px-10">
      <div className="mx-auto max-w-[980px]">
        <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-zinc-500">How it works</p>
        <h2 className="mt-2 max-w-[440px] font-display text-[28px] font-semibold leading-[1.1] tracking-[-0.035em] text-zinc-50 sm:text-[32px]">
          One workspace, from first draft to production.
        </h2>
        <FeatureTabs className="mt-8" tabs={TABS} />
      </div>
    </div>
  );
}
