"use client";

import React, { useEffect, useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUp, Check, ChevronDown, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FooterLink {
  label: string;
  href: string;
  /** Small tag after the label, e.g. "New" or "Hiring" */
  badge?: string;
}

export interface FooterColumn {
  title: string;
  links: FooterLink[];
}

export interface SiteFooterProps {
  /** Brand name; also drawn as the large wordmark */
  brand: string;
  /** Logo mark before the name */
  logo?: ReactNode;
  /** One or two lines under the brand */
  tagline?: string;
  /** Link columns */
  columns: FooterColumn[];
  /** Icon links in the bottom bar */
  socials?: { label: string; href: string; icon: ReactNode }[];
  /** Live status pill */
  status?: { label: string; href?: string; state?: "ok" | "degraded" | "down" };
  /** Shows the local time of your office, e.g. { city: "Oslo", timeZone: "Europe/Oslo" } */
  office?: { city: string; timeZone: string };
  /** Newsletter signup; return a promise to show progress, throw to show an error */
  onSubscribe?: (email: string) => void | Promise<void>;
  /** Copyright line */
  legal?: string;
  /** Show the large wordmark at the bottom */
  wordmark?: boolean;
  /** Accent colour, any CSS colour */
  accent?: string;
  /** Additional classes */
  className?: string;
}

const STATE = {
  ok: "bg-emerald-500",
  degraded: "bg-amber-500",
  down: "bg-red-500",
};

function LocalTime({ timeZone }: { timeZone: string }) {
  const [now, setNow] = useState<string | null>(null);
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone });
    const tick = () => setNow(fmt.format(new Date()));
    tick();
    const t = window.setInterval(tick, 15_000);
    return () => window.clearInterval(t);
  }, [timeZone]);
  // Rendered after mount only, so server and browser markup always match.
  return <span className="tabular-nums">{now ?? "--:--"}</span>;
}

export function SiteFooter({
  brand,
  logo,
  tagline,
  columns,
  socials = [],
  status,
  office,
  onSubscribe,
  legal,
  wordmark = true,
  accent = "#c2410c",
  className,
}: SiteFooterProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [open, setOpen] = useState<string | null>(null);

  const subscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setState("error");
      setError("That email doesn't look right.");
      return;
    }
    setState("sending");
    try {
      await onSubscribe?.(email.trim());
      setState("done");
    } catch (err) {
      setState("error");
      setError(err instanceof Error ? err.message : "Couldn't subscribe. Try again.");
    }
  };

  return (
    <footer
      className={cn("relative overflow-hidden bg-[#f6f4ef] text-stone-600 dark:bg-stone-950 dark:text-stone-400", className)}
      style={{ ["--accent" as string]: accent }}
    >
      <div className="mx-auto max-w-6xl px-6 pt-14 sm:px-10">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* Brand + newsletter */}
          <div className="max-w-sm">
            <span className="flex items-center gap-2 text-[16px] font-semibold tracking-[-0.02em] text-stone-900 dark:text-stone-50">
              {logo}
              {brand}
            </span>
            {tagline && <p className="mt-3 text-[14px] leading-relaxed">{tagline}</p>}
            {onSubscribe && (
              <form onSubmit={subscribe} noValidate className="mt-6">
                <label htmlFor={`${uid}-email`} className="text-[12.5px] font-medium text-stone-800 dark:text-stone-200">
                  The monthly changelog, in your inbox
                </label>
                <div
                  className={cn(
                    "mt-2 flex h-11 items-center rounded-full bg-white p-1 pl-4 shadow-[0_0_0_1px_rgba(28,25,23,0.1),0_1px_2px_rgba(28,25,23,0.05)] transition-shadow focus-within:shadow-[0_0_0_1px_var(--accent),0_0_0_4px_color-mix(in_oklab,var(--accent)_15%,transparent)] dark:bg-stone-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)]",
                    state === "error" && "shadow-[0_0_0_1px_#b4412c]"
                  )}
                >
                  <input
                    id={`${uid}-email`}
                    type="email"
                    value={email}
                    disabled={state === "done"}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (state === "error") setState("idle");
                    }}
                    placeholder="you@company.com"
                    aria-invalid={state === "error" || undefined}
                    aria-describedby={`${uid}-msg`}
                    className="min-w-0 flex-1 bg-transparent text-[13.5px] text-stone-900 outline-none placeholder:text-stone-400 disabled:text-stone-500 dark:text-stone-100"
                  />
                  <motion.button
                    type="submit"
                    layout
                    disabled={state === "sending" || state === "done"}
                    aria-label={state === "done" ? "Subscribed" : "Subscribe"}
                    transition={{ type: "spring", bounce: 0.2, visualDuration: 0.35 }}
                    style={{ borderRadius: 999 }}
                    className={cn(
                      "grid h-9 shrink-0 cursor-pointer place-items-center px-3.5 text-[12.5px] font-semibold text-white transition-colors disabled:cursor-default",
                      state === "done" ? "bg-emerald-600" : "bg-stone-900 hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white"
                    )}
                  >
                    <AnimatePresence mode="popLayout" initial={false}>
                      <motion.span
                        key={state}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        className="flex items-center gap-1.5"
                      >
                        {state === "sending" ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : state === "done" ? (
                          <>
                            <Check className="h-3.5 w-3.5" strokeWidth={3} /> Subscribed
                          </>
                        ) : (
                          <>
                            Subscribe <ArrowRight className="h-3.5 w-3.5" />
                          </>
                        )}
                      </motion.span>
                    </AnimatePresence>
                  </motion.button>
                </div>
                <p id={`${uid}-msg`} aria-live="polite" className={cn("mt-2 h-4 pl-4 text-[12px]", state === "error" ? "text-[#b4412c]" : "text-stone-500")}>
                  {state === "error" ? error : state === "done" ? "Thanks. First issue lands on the 1st." : "One email a month. No spam, ever."}
                </p>
              </form>
            )}
          </div>

          {/* Link columns: a grid on wide screens, accordions on phones */}
          <nav aria-label="Footer" className="grid gap-x-6 sm:grid-cols-2 sm:gap-y-10 md:grid-cols-4">
            {columns.map((col) => {
              const isOpen = open === col.title;
              return (
                <div key={col.title} className="border-b border-stone-200 sm:border-0 dark:border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? null : col.title)}
                    aria-expanded={isOpen}
                    className="flex w-full cursor-pointer items-center justify-between py-3.5 text-left text-[13px] font-semibold text-stone-900 sm:hidden dark:text-stone-100"
                  >
                    {col.title}
                    <motion.span animate={{ rotate: isOpen ? 180 : 0 }}>
                      <ChevronDown className="h-4 w-4 text-stone-400" />
                    </motion.span>
                  </button>
                  <p className="hidden text-[13px] font-semibold text-stone-900 sm:block dark:text-stone-100">{col.title}</p>
                  <ul className={cn("space-y-2.5 pb-4 sm:mt-4 sm:block sm:pb-0", !isOpen && "hidden")}>
                    {col.links.map((l) => (
                      <li key={l.label}>
                        <a href={l.href} className="group inline-flex items-center gap-2 text-[13.5px] transition-colors hover:text-stone-900 dark:hover:text-stone-100">
                          <span className="relative">
                            {l.label}
                            <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-current transition-transform duration-300 group-hover:scale-x-100" />
                          </span>
                          {l.badge && (
                            <span className="whitespace-nowrap rounded-full px-1.5 text-[10.5px] font-semibold leading-[17px] text-[var(--accent)]" style={{ background: "color-mix(in oklab, var(--accent) 12%, transparent)" }}>
                              {l.badge}
                            </span>
                          )}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </nav>
        </div>

        {/* Bottom bar */}
        <div className="mt-14 flex flex-col gap-4 border-t border-stone-200 py-6 text-[12.5px] sm:flex-row sm:items-center sm:justify-between dark:border-white/[0.06]">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span>{legal ?? `© ${brand}`}</span>
            {status && (
              <a href={status.href ?? "#"} className="inline-flex items-center gap-2 rounded-full bg-white px-2.5 py-1 font-medium text-stone-700 shadow-[0_0_0_1px_rgba(28,25,23,0.08)] transition-colors hover:text-stone-900 dark:bg-white/[0.04] dark:text-stone-300 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]">
                <span className="relative flex h-2 w-2">
                  {!reduce && <span className={cn("absolute inset-0 animate-ping rounded-full opacity-60", STATE[status.state ?? "ok"])} />}
                  <span className={cn("relative h-2 w-2 rounded-full", STATE[status.state ?? "ok"])} />
                </span>
                {status.label}
              </a>
            )}
            {office && (
              <span>
                {office.city} · <LocalTime timeZone={office.timeZone} />
              </span>
            )}
          </div>
          <div className="flex items-center gap-1">
            {socials.map((s) => (
              <a key={s.label} href={s.href} aria-label={s.label} className="grid h-8 w-8 place-items-center rounded-full text-stone-500 transition-colors hover:bg-stone-200/60 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100 [&_svg]:h-4 [&_svg]:w-4">
                {s.icon}
              </a>
            ))}
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })}
              className="ml-2 inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 font-medium text-stone-700 shadow-[0_0_0_1px_rgba(28,25,23,0.1)] transition-colors hover:bg-white hover:text-stone-900 dark:text-stone-300 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)] dark:hover:bg-white/[0.05] dark:hover:text-stone-100"
            >
              <ArrowUp className="h-3.5 w-3.5" />
              Top
            </button>
          </div>
        </div>
      </div>

      {/* Big wordmark that rises in and fades into the page edge */}
      {wordmark && (
        <motion.div
          aria-hidden="true"
          initial={reduce ? false : { y: "30%", opacity: 0 }}
          whileInView={{ y: "0%", opacity: 1 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ type: "spring", bounce: 0, visualDuration: 1 }}
          className="pointer-events-none select-none px-4 sm:px-8"
        >
          <svg viewBox={`0 0 ${brand.length * 60} 92`} className="-mb-[3%] block w-full">
            <defs>
              <linearGradient id={`${uid}-wm`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0" stopColor="currentColor" stopOpacity="0.16" />
                <stop offset="1" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            <text
              x="50%"
              y="88"
              textAnchor="middle"
              textLength={brand.length * 60 - 8}
              lengthAdjust="spacingAndGlyphs"
              fill={`url(#${uid}-wm)`}
              className="text-stone-900 dark:text-stone-100"
              style={{ font: "700 112px var(--font-display, ui-sans-serif), ui-sans-serif, system-ui", letterSpacing: "-0.05em" }}
            >
              {brand}
            </text>
          </svg>
        </motion.div>
      )}
    </footer>
  );
}
