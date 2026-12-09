"use client";

import React, { useEffect, useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "motion/react";
import { ArrowLeft, Eye, EyeOff, Loader2, Mail } from "lucide-react";
import { cn } from "@/lib/utils";

export type AuthMode = "sign-in" | "sign-up";
export type AuthProvider = "google" | "github" | "apple";

export interface AuthValues {
  name: string;
  email: string;
  password: string;
}

export interface AuthCardProps {
  /** Initial tab */
  defaultMode?: AuthMode;
  /** Social providers to show, in order */
  providers?: AuthProvider[];
  /** Called when a provider button is pressed */
  onProvider?: (provider: AuthProvider) => void | Promise<void>;
  /** Called with the form; throw an Error to show its message */
  onSubmit?: (values: AuthValues, mode: AuthMode) => void | Promise<void>;
  /** Called for the magic-link flow; throw to show an error */
  onMagicLink?: (email: string) => void | Promise<void>;
  /** Logo or wordmark at the top */
  brand?: ReactNode;
  /** Heading per mode */
  titles?: Partial<Record<AuthMode, string>>;
  /** Primary colour, any CSS colour */
  accent?: string;
  /** Additional classes */
  className?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function strength(pw: string) {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return pw ? Math.max(1, s) : 0;
}
const LEVELS = [
  { label: "", color: "" },
  { label: "Too weak", color: "#b4412c" },
  { label: "Could be stronger", color: "#b7791f" },
  { label: "Good", color: "#4d7c5a" },
  { label: "Strong", color: "#2f6f4f" },
];

const LOGOS: Record<AuthProvider, { label: string; icon: ReactNode }> = {
  google: {
    label: "Google",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
        <path fill="#4285F4" d="M22.6 12.2c0-.7-.1-1.4-.2-2.1H12v4h6c-.3 1.4-1.1 2.6-2.3 3.4v2.8h3.7c2.1-2 3.2-4.9 3.2-8.1z" />
        <path fill="#34A853" d="M12 23c3 0 5.6-1 7.4-2.7l-3.7-2.8c-1 .7-2.3 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2v2.9C3.9 20.7 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.8 14.1c-.2-.7-.4-1.4-.4-2.1s.1-1.4.4-2.1V7H2c-.8 1.5-1.2 3.2-1.2 5s.4 3.5 1.2 5l3.8-2.9z" />
        <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2C17.6 2.1 15 1 12 1 7.7 1 3.9 3.3 2 7l3.8 2.9C6.7 7.3 9.1 5.4 12 5.4z" />
      </svg>
    ),
  },
  github: {
    label: "GitHub",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5z" />
      </svg>
    ),
  },
  apple: {
    label: "Apple",
    icon: (
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
        <path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8s2 .8 3.4.8c1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.7-4.1zM13.9 5c.7-.9 1.2-2 1.1-3.2-1 0-2.3.7-3 1.6-.7.8-1.3 2-1.1 3.1 1.1.1 2.3-.6 3-1.5z" />
      </svg>
    ),
  },
};

function Field({
  id,
  label,
  type = "text",
  value,
  onChange,
  autoComplete,
  error,
  trailing,
}: {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  autoComplete?: string;
  error?: string;
  trailing?: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[12.5px] font-medium text-stone-700 dark:text-stone-300">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={type}
          value={value}
          autoComplete={autoComplete}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          onChange={(e) => onChange(e.target.value)}
          className={cn(
            "h-10 w-full rounded-[10px] bg-white px-3 text-[14px] text-stone-900 outline-none transition-shadow dark:bg-stone-900 dark:text-stone-100",
            trailing && "pr-10",
            error
              ? "shadow-[0_0_0_1px_#c2553f] focus:shadow-[0_0_0_1px_#c2553f,0_0_0_4px_rgba(194,85,63,0.15)]"
              : "shadow-[0_0_0_1px_rgba(28,25,23,0.12),0_1px_2px_rgba(28,25,23,0.04)] focus:shadow-[0_0_0_1px_var(--accent),0_0_0_4px_color-mix(in_oklab,var(--accent)_18%,transparent)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)]"
          )}
        />
        {trailing && <div className="absolute inset-y-0 right-1 flex items-center">{trailing}</div>}
      </div>
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            id={`${id}-err`}
            role="alert"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <span className="block pt-1.5 text-[12px] text-[#b4412c] dark:text-[#e88a74]">{error}</span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

export function AuthCard({
  defaultMode = "sign-in",
  providers = ["google", "github"],
  onProvider,
  onSubmit,
  onMagicLink,
  brand,
  titles,
  accent = "#2f5d50",
  className,
}: AuthCardProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const [mode, setMode] = useState<AuthMode>(defaultMode);
  const [magic, setMagic] = useState(false);
  const [sent, setSent] = useState(false);
  const [values, setValues] = useState<AuthValues>({ name: "", email: "", password: "" });
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof AuthValues | "form", string>>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);
  const shake = useAnimationControls();

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const set = (k: keyof AuthValues) => (v: string) => {
    setValues((s) => ({ ...s, [k]: v }));
    if (errors[k] || errors.form) setErrors((e) => ({ ...e, [k]: undefined, form: undefined }));
  };

  const fail = (e: typeof errors) => {
    setErrors(e);
    if (!reduce) void shake.start({ x: [0, -6, 5, -3, 2, 0], transition: { duration: 0.35 } });
  };

  const sendLink = async () => {
    if (!EMAIL.test(values.email.trim())) return fail({ email: values.email ? "That email doesn't look right." : "Enter your work email." });
    setBusy("magic");
    try {
      await onMagicLink?.(values.email.trim());
      setSent(true);
      setCooldown(30);
    } catch (err) {
      fail({ form: err instanceof Error ? err.message : "Couldn't send the link. Try again." });
    } finally {
      setBusy(null);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (magic) return sendLink();
    const next: typeof errors = {};
    if (mode === "sign-up" && !values.name.trim()) next.name = "What should we call you?";
    if (!EMAIL.test(values.email.trim())) next.email = values.email ? "That email doesn't look right." : "Enter your work email.";
    if (!values.password) next.password = "Enter a password.";
    else if (mode === "sign-up" && strength(values.password) < 2) next.password = "Use at least 8 characters.";
    if (Object.keys(next).length) return fail(next);
    setBusy("form");
    try {
      await onSubmit?.(values, mode);
    } catch (err) {
      fail({ form: err instanceof Error ? err.message : "Something went wrong. Try again." });
    } finally {
      setBusy(null);
    }
  };

  const lvl = strength(values.password);
  const swap = reduce ? { duration: 0 } : { type: "spring" as const, bounce: 0, visualDuration: 0.35 };
  const title = sent ? "Check your inbox" : magic ? "Sign in with email" : (titles?.[mode] ?? (mode === "sign-in" ? "Welcome back" : "Create your account"));

  return (
    <motion.div
      animate={shake}
      className={cn("w-full max-w-[380px] rounded-[22px] bg-white p-7 shadow-[0_0_0_1px_rgba(28,25,23,0.07),0_2px_4px_rgba(28,25,23,0.04),0_24px_60px_-20px_rgba(28,25,23,0.28)] dark:bg-stone-950 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_30px_70px_-20px_rgba(0,0,0,0.85)]", className)}
      style={{ ["--accent" as string]: accent }}
    >
      {brand && <div className="mb-5">{brand}</div>}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.h2 key={title} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={swap} className="text-[21px] font-semibold tracking-[-0.025em] text-stone-900 dark:text-stone-50">
          {title}
        </motion.h2>
      </AnimatePresence>

      <motion.div layout={!reduce} transition={swap}>
        <AnimatePresence mode="popLayout" initial={false}>
          {sent ? (
            <motion.div key="sent" initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} transition={swap} className="pt-2">
              <p className="text-[13.5px] leading-relaxed text-stone-600 dark:text-stone-400">
                We sent a sign-in link to <span className="font-medium text-stone-900 dark:text-stone-100">{values.email}</span>. It works for 15 minutes.
              </p>
              <div className="my-6 grid place-items-center">
                <motion.span
                  initial={reduce ? false : { y: 12, rotate: -8, opacity: 0 }}
                  animate={{ y: 0, rotate: 0, opacity: 1 }}
                  transition={{ type: "spring", bounce: 0.5, visualDuration: 0.6, delay: 0.1 }}
                  className="grid h-16 w-16 place-items-center rounded-2xl text-[var(--accent)] shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--accent)_25%,transparent)]"
                  style={{ background: "color-mix(in oklab, var(--accent) 10%, transparent)" }}
                >
                  <Mail className="h-7 w-7" />
                </motion.span>
              </div>
              <button
                type="button"
                disabled={cooldown > 0 || busy === "magic"}
                onClick={sendLink}
                className="h-10 w-full cursor-pointer rounded-[10px] text-[13.5px] font-medium text-stone-700 shadow-[0_0_0_1px_rgba(28,25,23,0.12)] transition-colors hover:bg-stone-50 disabled:cursor-default disabled:text-stone-400 disabled:hover:bg-transparent dark:text-stone-200 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)] dark:hover:bg-white/[0.04]"
              >
                {cooldown > 0 ? <span className="tabular-nums">Resend in {cooldown}s</span> : "Resend link"}
              </button>
              <button type="button" onClick={() => { setSent(false); setMagic(false); }} className="mt-3 flex w-full cursor-pointer items-center justify-center gap-1.5 text-[12.5px] font-medium text-stone-500 transition-colors hover:text-stone-900 dark:hover:text-stone-100">
                <ArrowLeft className="h-3.5 w-3.5" />
                Use a password instead
              </button>
            </motion.div>
          ) : (
            <motion.form key={magic ? "magic" : "pw"} noValidate onSubmit={submit} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={swap}>
              {!magic && (
                <div role="tablist" aria-label="Account" className="mt-4 grid grid-cols-2 rounded-[11px] bg-stone-100 p-1 dark:bg-white/[0.05]">
                  {(["sign-in", "sign-up"] as AuthMode[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="tab"
                      aria-selected={mode === m}
                      onClick={() => {
                        setMode(m);
                        setErrors({});
                      }}
                      className={cn("relative h-8 cursor-pointer rounded-lg text-[13px] font-medium transition-colors", mode === m ? "text-stone-900 dark:text-stone-50" : "text-stone-500 hover:text-stone-800 dark:hover:text-stone-200")}
                    >
                      {mode === m && <motion.span layoutId={`${uid}-tab`} className="absolute inset-0 rounded-lg bg-white shadow-[0_1px_3px_rgba(28,25,23,0.1),0_0_0_1px_rgba(28,25,23,0.04)] dark:bg-white/[0.1] dark:shadow-none" transition={{ type: "spring", bounce: 0.15, visualDuration: 0.3 }} />}
                      <span className="relative">{m === "sign-in" ? "Sign in" : "Create account"}</span>
                    </button>
                  ))}
                </div>
              )}

              {!magic && providers.length > 0 && (
                <>
                  <div className={cn("mt-5 grid gap-2", providers.length > 1 && "grid-cols-2", providers.length > 2 && "grid-cols-3")}>
                    {providers.map((p) => (
                      <button
                        key={p}
                        type="button"
                        disabled={!!busy}
                        onClick={async () => {
                          setBusy(p);
                          try {
                            await onProvider?.(p);
                          } finally {
                            setBusy(null);
                          }
                        }}
                        className="flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-white text-[13px] font-medium text-stone-800 shadow-[0_0_0_1px_rgba(28,25,23,0.12),0_1px_2px_rgba(28,25,23,0.05)] transition-[background-color,transform] hover:bg-stone-50 active:scale-[0.98] disabled:opacity-60 dark:bg-stone-900 dark:text-stone-100 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)] dark:hover:bg-stone-800"
                      >
                        {busy === p ? <Loader2 className="h-4 w-4 animate-spin" /> : LOGOS[p].icon}
                        {providers.length < 3 && LOGOS[p].label}
                        <span className="sr-only">{providers.length >= 3 ? `Continue with ${LOGOS[p].label}` : ""}</span>
                      </button>
                    ))}
                  </div>
                  <div className="my-5 flex items-center gap-3 text-[11.5px] text-stone-400">
                    <span className="h-px flex-1 bg-stone-200 dark:bg-white/[0.08]" />
                    or with email
                    <span className="h-px flex-1 bg-stone-200 dark:bg-white/[0.08]" />
                  </div>
                </>
              )}

              <div className={cn("space-y-3.5", magic && "mt-4")}>
                {magic && <p className="text-[13.5px] leading-relaxed text-stone-600 dark:text-stone-400">We&apos;ll email you a link that signs you in. No password needed.</p>}
                <AnimatePresence initial={false}>
                  {mode === "sign-up" && !magic && (
                    <motion.div key="name" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={swap} className="overflow-hidden">
                      <Field id={`${uid}-name`} label="Full name" value={values.name} onChange={set("name")} autoComplete="name" error={errors.name} />
                    </motion.div>
                  )}
                </AnimatePresence>
                <Field id={`${uid}-email`} label="Work email" type="email" value={values.email} onChange={set("email")} autoComplete="email" error={errors.email} />
                {!magic && (
                  <div>
                    <Field
                      id={`${uid}-pw`}
                      label="Password"
                      type={showPw ? "text" : "password"}
                      value={values.password}
                      onChange={set("password")}
                      autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                      error={errors.password}
                      trailing={
                        <button type="button" onClick={() => setShowPw((s) => !s)} aria-label={showPw ? "Hide password" : "Show password"} className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-stone-400 transition-colors hover:text-stone-700 dark:hover:text-stone-200">
                          {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      }
                    />
                    <AnimatePresence initial={false}>
                      {mode === "sign-up" && values.password && !errors.password && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <div className="flex items-center gap-2 pt-2">
                            <div className="flex flex-1 gap-1">
                              {[1, 2, 3, 4].map((i) => (
                                <motion.span key={i} className="h-1 flex-1 rounded-full" animate={{ backgroundColor: i <= lvl ? LEVELS[lvl].color : "rgba(120,113,108,0.18)" }} transition={{ duration: 0.25 }} />
                              ))}
                            </div>
                            <span className="w-[108px] text-right text-[11.5px] font-medium" style={{ color: LEVELS[lvl].color }}>
                              {LEVELS[lvl].label}
                            </span>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>

              <AnimatePresence>
                {errors.form && (
                  <motion.p role="alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-4 rounded-[10px] bg-[#b4412c]/[0.08] px-3 py-2 text-[12.5px] text-[#9a3824] dark:text-[#e88a74]">
                    {errors.form}
                  </motion.p>
                )}
              </AnimatePresence>

              <button
                type="submit"
                disabled={!!busy}
                className="mt-5 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[var(--accent)] text-[13.5px] font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_2px_8px_-2px_color-mix(in_oklab,var(--accent)_60%,transparent)] transition-[filter,transform] hover:brightness-110 active:scale-[0.99] disabled:cursor-progress"
              >
                {(busy === "form" || busy === "magic") && <Loader2 className="h-4 w-4 animate-spin" />}
                {magic ? "Email me a link" : mode === "sign-in" ? "Sign in" : "Create account"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMagic((m) => !m);
                  setErrors({});
                }}
                className="mt-3 w-full cursor-pointer text-center text-[12.5px] font-medium text-stone-500 transition-colors hover:text-stone-900 dark:hover:text-stone-100"
              >
                {magic ? "Use a password instead" : "Email me a sign-in link instead"}
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
