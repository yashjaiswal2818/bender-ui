"use client";

import React, { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Cookie, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CookieCategory {
  /** Key stored in the saved preferences */
  id: string;
  /** Short name */
  label: string;
  /** What it's used for */
  description?: string;
  /** Always on; the switch is locked */
  required?: boolean;
  /** Starting state in the Customize view */
  defaultEnabled?: boolean;
}

export type CookiePreferences = Record<string, boolean>;

export interface CookieConsentProps {
  /** Categories people can switch on or off */
  categories?: CookieCategory[];
  /** Called with the saved choice */
  onChange?: (prefs: CookiePreferences) => void;
  /** Heading */
  title?: string;
  /** Body text */
  description?: ReactNode;
  /** Link to your cookie policy */
  policyHref?: string;
  /** localStorage key. Set to null to ask on every visit. */
  storageKey?: string | null;
  /** Delay before the banner appears, in ms */
  delay?: number;
  /** Corner to sit in */
  position?: "bottom-left" | "bottom-right" | "bottom";
  /** Position inside the nearest positioned parent instead of the viewport */
  contained?: boolean;
  /** Additional classes for the card */
  className?: string;
}

const OPEN_EVENT = "cookie-consent:open";

/** Re-open the banner from anywhere, for a "Cookie settings" link in your footer. */
export function openCookieSettings() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

const DEFAULT_CATEGORIES: CookieCategory[] = [
  { id: "necessary", label: "Strictly necessary", description: "Sign-in, security and remembering this choice.", required: true },
  { id: "analytics", label: "Analytics", description: "Anonymous usage so we can see what to improve." },
  { id: "marketing", label: "Marketing", description: "Measuring campaigns and showing relevant ads elsewhere." },
];

function Switch({ checked, disabled, onChange, labelledBy }: { checked: boolean; disabled?: boolean; onChange: (v: boolean) => void; labelledBy: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-[22px] w-[38px] shrink-0 cursor-pointer items-center rounded-full p-[3px] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400 disabled:cursor-not-allowed",
        checked ? "justify-end bg-zinc-900 dark:bg-zinc-100" : "justify-start bg-zinc-200 dark:bg-zinc-700",
        disabled && "opacity-50"
      )}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 700, damping: 35 }}
        className={cn("grid h-4 w-4 place-items-center rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.3)]", checked ? "bg-white dark:bg-zinc-900" : "bg-white dark:bg-zinc-300")}
      >
        {disabled && <Lock className="h-2 w-2 text-zinc-500" strokeWidth={3} />}
      </motion.span>
    </button>
  );
}

export function CookieConsent({
  categories = DEFAULT_CATEGORIES,
  onChange,
  title = "We use cookies",
  description = "Some keep the site working. Others help us understand what to improve. You choose which.",
  policyHref,
  storageKey = "cookie-consent",
  delay = 600,
  position = "bottom-left",
  contained = false,
  className,
}: CookieConsentProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const initial = () => Object.fromEntries(categories.map((c) => [c.id, Boolean(c.required || c.defaultEnabled)]));
  const [prefs, setPrefs] = useState<CookiePreferences>(initial);
  const cardRef = useRef<HTMLDivElement>(null);

  // Show on first visit; stay hidden once a choice is saved.
  useEffect(() => {
    let saved: CookiePreferences | null = null;
    if (storageKey) {
      try {
        const raw = window.localStorage.getItem(storageKey);
        if (raw) saved = JSON.parse(raw).prefs;
      } catch {
        // storage unavailable
      }
    }
    if (saved) {
      setPrefs((p) => ({ ...p, ...saved }));
      return;
    }
    const t = window.setTimeout(() => setOpen(true), delay);
    return () => window.clearTimeout(t);
  }, [storageKey, delay]);

  useEffect(() => {
    const reopen = () => {
      setOpen(true);
      setCustom(true);
    };
    window.addEventListener(OPEN_EVENT, reopen);
    return () => window.removeEventListener(OPEN_EVENT, reopen);
  }, []);

  // Move focus into the card when it opens via a settings link, so keyboard users land in it.
  useEffect(() => {
    if (open && custom) cardRef.current?.querySelector<HTMLElement>("[role=switch]:not(:disabled), button")?.focus({ preventScroll: true });
  }, [open, custom]);

  const save = (next: CookiePreferences) => {
    setPrefs(next);
    if (storageKey) {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify({ prefs: next, at: new Date().toISOString() }));
      } catch {
        // storage unavailable
      }
    }
    onChange?.(next);
    setOpen(false);
    window.setTimeout(() => setCustom(false), 300);
  };

  const all = (on: boolean) => Object.fromEntries(categories.map((c) => [c.id, c.required ? true : on]));

  const place =
    position === "bottom"
      ? "inset-x-3 bottom-3 mx-auto sm:inset-x-0 sm:bottom-5"
      : position === "bottom-right"
        ? "inset-x-3 bottom-3 sm:inset-x-auto sm:bottom-5 sm:right-5"
        : "inset-x-3 bottom-3 sm:inset-x-auto sm:bottom-5 sm:left-5";

  const spring = reduce ? { duration: 0 } : { type: "spring" as const, bounce: 0.18, visualDuration: 0.45 };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={cardRef}
          role="dialog"
          aria-modal="false"
          aria-labelledby={`${uid}-title`}
          aria-describedby={`${uid}-desc`}
          layout
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 28, scale: 0.97, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.98, filter: "blur(4px)", transition: { duration: 0.2 } }}
          transition={spring}
          onKeyDown={(e) => {
            if (e.key === "Escape" && custom) setCustom(false);
          }}
          style={{ borderRadius: 20 }}
          className={cn(
            contained ? "absolute" : "fixed",
            place,
            "z-50 w-auto overflow-hidden bg-white text-zinc-900 shadow-[0_0_0_1px_rgba(0,0,0,0.08),0_24px_60px_-16px_rgba(0,0,0,0.35)] sm:w-[380px] dark:bg-zinc-900 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),inset_0_1px_0_rgba(255,255,255,0.05),0_30px_70px_-16px_rgba(0,0,0,0.9)]",
            className
          )}
        >
          <motion.div layout="position" className="p-5 pb-0">
            <div className="flex items-start gap-3">
              <motion.span
                initial={reduce ? false : { rotate: -40, scale: 0.6 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: "spring", bounce: 0.55, visualDuration: 0.5, delay: 0.1 }}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] bg-amber-100 text-amber-700 dark:bg-amber-300/10 dark:text-amber-300"
              >
                <Cookie className="h-[18px] w-[18px]" />
              </motion.span>
              <div className="min-w-0">
                <h2 id={`${uid}-title`} className="text-[14.5px] font-semibold tracking-[-0.015em]">
                  {custom ? "Cookie preferences" : title}
                </h2>
                <p id={`${uid}-desc`} className="mt-1 text-[13px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {description}
                  {policyHref && (
                    <>
                      {" "}
                      <a href={policyHref} className="font-medium text-zinc-900 underline decoration-zinc-300 underline-offset-2 hover:decoration-zinc-900 dark:text-zinc-100 dark:decoration-zinc-600 dark:hover:decoration-zinc-100">
                        Cookie policy
                      </a>
                    </>
                  )}
                </p>
              </div>
            </div>
          </motion.div>

          <AnimatePresence initial={false}>
            {custom && (
              <motion.div
                key="prefs"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={spring}
                className="overflow-hidden"
              >
                <ul className="mx-5 mt-4 divide-y divide-zinc-100 rounded-[14px] bg-zinc-50 px-3.5 ring-1 ring-zinc-100 dark:divide-white/[0.05] dark:bg-white/[0.03] dark:ring-white/[0.05]">
                  {categories.map((c, i) => (
                    <motion.li
                      key={c.id}
                      initial={reduce ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ ...spring, delay: reduce ? 0 : 0.05 + i * 0.05 }}
                      className="flex items-center gap-3 py-3"
                    >
                      <span className="min-w-0 flex-1">
                        <span id={`${uid}-${c.id}`} className="block text-[13px] font-medium">
                          {c.label}
                        </span>
                        {c.description && <span className="mt-0.5 block text-[12px] leading-snug text-zinc-500">{c.description}</span>}
                      </span>
                      <Switch
                        checked={Boolean(prefs[c.id])}
                        disabled={c.required}
                        labelledBy={`${uid}-${c.id}`}
                        onChange={(v) => setPrefs((p) => ({ ...p, [c.id]: v }))}
                      />
                    </motion.li>
                  ))}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>

          <motion.div layout="position" className="flex flex-wrap items-center gap-2 p-5 pt-4">
            <AnimatePresence mode="popLayout" initial={false}>
              {custom ? (
                <motion.div key="c" className="flex w-full gap-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <button type="button" onClick={() => save(all(false))} className={btn("ghost")}>
                    Reject all
                  </button>
                  <button type="button" onClick={() => save(prefs)} className={cn(btn("solid"), "flex-1")}>
                    Save preferences
                  </button>
                </motion.div>
              ) : (
                <motion.div key="d" className="flex w-full gap-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <button type="button" onClick={() => setCustom(true)} className={btn("ghost")}>
                    Customize
                  </button>
                  <button type="button" onClick={() => save(all(false))} className={cn(btn("soft"), "flex-1")}>
                    Reject all
                  </button>
                  <button type="button" onClick={() => save(all(true))} className={cn(btn("solid"), "flex-1")}>
                    Accept all
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function btn(kind: "solid" | "soft" | "ghost") {
  return cn(
    "h-9 cursor-pointer whitespace-nowrap rounded-[11px] px-3.5 text-[13px] font-semibold transition-[background-color,color,transform] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400",
    kind === "solid" && "bg-zinc-900 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white",
    kind === "soft" && "bg-zinc-100 text-zinc-900 hover:bg-zinc-200 dark:bg-white/[0.07] dark:text-zinc-100 dark:hover:bg-white/[0.11]",
    kind === "ghost" && "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-100"
  );
}
