"use client";

import React, { useId, useState } from "react";
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from "motion/react";
import { ArrowRight, Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ContactValues {
  name: string;
  email: string;
  company: string;
  topic: string;
  message: string;
}

export interface ContactFormProps {
  /** Send the message. Throw to show an error. */
  onSubmit?: (values: ContactValues) => Promise<void> | void;
  /** Topic chips; the first is selected by default */
  topics?: string[];
  /** Longest allowed message */
  maxLength?: number;
  /** Line shown after sending; receives the first name */
  successMessage?: (firstName: string) => string;
  /** Additional classes for the form */
  className?: string;
}

type Field = "name" | "email" | "message";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(v: ContactValues, max: number): Partial<Record<Field, string>> {
  const e: Partial<Record<Field, string>> = {};
  if (!v.name.trim()) e.name = "Tell us what to call you.";
  if (!EMAIL.test(v.email.trim())) e.email = v.email.trim() ? "That email doesn't look right." : "We need an email to reply to.";
  if (v.message.trim().length < 10) e.message = "A sentence or two helps us route this.";
  else if (v.message.length > max) e.message = `Keep it under ${max} characters.`;
  return e;
}

function FloatingField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  type = "text",
  multiline,
  optional,
  autoComplete,
  maxLength,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  error?: string;
  type?: string;
  multiline?: boolean;
  optional?: boolean;
  autoComplete?: string;
  maxLength?: number;
}) {
  const reduce = Boolean(useReducedMotion());
  const shared = {
    id,
    value,
    placeholder: " ",
    autoComplete,
    "aria-invalid": Boolean(error) || undefined,
    "aria-describedby": error ? `${id}-err` : undefined,
    onBlur,
    className: cn(
      "peer w-full rounded-[12px] bg-zinc-50 px-3.5 pb-2 pt-6 text-[14px] text-zinc-900 outline-none ring-1 ring-inset transition-[box-shadow,background-color] duration-200 placeholder:text-transparent dark:bg-white/[0.03] dark:text-zinc-100",
      error
        ? "ring-rose-400/70 focus:ring-2 focus:ring-rose-400"
        : "ring-zinc-200 hover:ring-zinc-300 focus:bg-white focus:ring-2 focus:ring-zinc-900 dark:ring-white/[0.08] dark:hover:ring-white/[0.14] dark:focus:bg-white/[0.05] dark:focus:ring-zinc-300",
      multiline && "min-h-[120px] resize-none"
    ),
  };
  const count = value.length;
  return (
    <div>
      <div className="relative">
        {multiline ? (
          <textarea {...shared} rows={4} onChange={(e) => onChange(e.target.value)} />
        ) : (
          <input {...shared} type={type} onChange={(e) => onChange(e.target.value)} />
        )}
        <label
          htmlFor={id}
          className="pointer-events-none absolute left-3.5 top-2 origin-left text-[11px] font-medium text-zinc-500 transition-all duration-200 peer-placeholder-shown:top-[15px] peer-placeholder-shown:text-[14px] peer-focus:top-2 peer-focus:text-[11px] peer-focus:text-zinc-700 dark:peer-focus:text-zinc-300"
        >
          {label}
          {optional && <span className="ml-1 text-zinc-400 dark:text-zinc-600">(optional)</span>}
        </label>
        {maxLength && (
          <span
            className={cn(
              "pointer-events-none absolute bottom-2 right-3 font-mono text-[10.5px] tabular-nums transition-colors",
              count > maxLength ? "text-rose-400" : count > maxLength * 0.85 ? "text-amber-500 dark:text-amber-300" : "text-zinc-400 dark:text-zinc-600"
            )}
          >
            {count}/{maxLength}
          </span>
        )}
      </div>
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            id={`${id}-err`}
            role="alert"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={reduce ? { duration: 0 } : { type: "spring", bounce: 0, visualDuration: 0.25 }}
            className="overflow-hidden"
          >
            <span className="block pl-1 pt-1.5 text-[12px] text-rose-500 dark:text-rose-400">{error}</span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

export function ContactForm({
  onSubmit,
  topics = ["Sales", "Support", "Partnerships", "Press"],
  maxLength = 500,
  successMessage = (n) => `Thanks${n ? `, ${n}` : ""}. We usually reply within one working day.`,
  className,
}: ContactFormProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const empty: ContactValues = { name: "", email: "", company: "", topic: topics[0] ?? "", message: "" };
  const [values, setValues] = useState<ContactValues>(empty);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const shake = useAnimationControls();

  const errors = validate(values, maxLength);
  const show = (f: Field) => (touched[f] ? errors[f] : undefined);
  const set = (k: keyof ContactValues) => (v: string) => setValues((s) => ({ ...s, [k]: v }));
  const touch = (f: Field) => () => setTouched((t) => ({ ...t, [f]: true }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, email: true, message: true });
    if (Object.keys(errors).length) {
      if (!reduce) void shake.start({ x: [0, -7, 6, -4, 3, 0], transition: { duration: 0.4 } });
      const first = (["name", "email", "message"] as Field[]).find((f) => errors[f]);
      document.getElementById(`${uid}-${first}`)?.focus();
      return;
    }
    setStatus("sending");
    try {
      await onSubmit?.(values);
      setStatus("sent");
    } catch {
      setStatus("error");
      if (!reduce) void shake.start({ x: [0, -7, 6, -4, 3, 0], transition: { duration: 0.4 } });
    }
  };

  const firstName = values.name.trim().split(" ")[0];

  return (
    <div className={cn("relative", className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        {status === "sent" ? (
          <motion.div
            key="done"
            role="status"
            initial={{ opacity: 0, scale: 0.96, filter: "blur(6px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", bounce: 0.2, visualDuration: 0.5 }}
            className="flex min-h-[420px] flex-col items-center justify-center text-center"
          >
            <motion.span
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", bounce: 0.5, visualDuration: 0.5, delay: 0.1 }}
              className="grid h-14 w-14 place-items-center rounded-full bg-emerald-500 text-white shadow-[0_0_0_8px_rgba(16,185,129,0.12)]"
            >
              <Check className="h-6 w-6" strokeWidth={3} />
            </motion.span>
            <h3 className="mt-5 text-[18px] font-semibold tracking-[-0.02em] text-zinc-900 dark:text-zinc-50">Message sent</h3>
            <p className="mt-1.5 max-w-[300px] text-[13.5px] leading-relaxed text-zinc-500 dark:text-zinc-400">{successMessage(firstName)}</p>
            <button
              type="button"
              onClick={() => {
                setValues(empty);
                setTouched({});
                setStatus("idle");
              }}
              className="mt-5 cursor-pointer rounded-full px-3 py-1.5 text-[12.5px] font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-white/[0.05] dark:hover:text-zinc-100"
            >
              Send another
            </button>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            noValidate
            onSubmit={submit}
            animate={shake}
            exit={{ opacity: 0, scale: 0.98, filter: "blur(6px)", transition: { duration: 0.2 } }}
            className="space-y-3"
          >
            <fieldset>
              <legend className="mb-2 pl-1 text-[12px] font-medium text-zinc-500">What&apos;s this about?</legend>
              <div role="radiogroup" className="flex flex-wrap gap-1.5">
                {topics.map((t) => {
                  const on = values.topic === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => set("topic")(t)}
                      className={cn(
                        "relative cursor-pointer rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400",
                        on ? "text-white dark:text-zinc-900" : "text-zinc-600 ring-1 ring-inset ring-zinc-200 hover:text-zinc-900 dark:text-zinc-400 dark:ring-white/[0.08] dark:hover:text-zinc-100"
                      )}
                    >
                      {on && (
                        <motion.span
                          layoutId={`${uid}-topic`}
                          transition={{ type: "spring", bounce: 0.2, visualDuration: 0.35 }}
                          className="absolute inset-0 rounded-full bg-zinc-900 dark:bg-zinc-100"
                        />
                      )}
                      <span className="relative">{t}</span>
                    </button>
                  );
                })}
              </div>
            </fieldset>
            <div className="grid gap-3 sm:grid-cols-2">
              <FloatingField id={`${uid}-name`} label="Name" value={values.name} onChange={set("name")} onBlur={touch("name")} error={show("name")} autoComplete="name" />
              <FloatingField id={`${uid}-email`} label="Work email" type="email" value={values.email} onChange={set("email")} onBlur={touch("email")} error={show("email")} autoComplete="email" />
            </div>
            <FloatingField id={`${uid}-company`} label="Company" optional value={values.company} onChange={set("company")} autoComplete="organization" />
            <FloatingField
              id={`${uid}-message`}
              label="How can we help?"
              multiline
              value={values.message}
              onChange={set("message")}
              onBlur={touch("message")}
              error={show("message")}
              maxLength={maxLength}
            />
            <AnimatePresence>
              {status === "error" && (
                <motion.p
                  role="alert"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="rounded-[10px] bg-rose-500/10 px-3 py-2 text-[12.5px] text-rose-600 dark:text-rose-300"
                >
                  Something went wrong sending that. Your message is still here; try again.
                </motion.p>
              )}
            </AnimatePresence>
            <div className="flex items-center justify-between gap-3 pt-1">
              <p className="text-[11.5px] text-zinc-500">We never share your details.</p>
              <motion.button
                type="submit"
                layout
                disabled={status === "sending"}
                transition={{ type: "spring", bounce: 0.2, visualDuration: 0.35 }}
                className="group inline-flex h-10 cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-full bg-zinc-900 px-5 text-[13px] font-semibold text-white transition-colors hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400 disabled:cursor-progress dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
                style={{ borderRadius: 999 }}
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={status === "sending" ? "s" : "i"}
                    initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
                    transition={{ type: "spring", bounce: 0, visualDuration: 0.3 }}
                    className="flex items-center gap-2"
                  >
                    {status === "sending" ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Sending
                      </>
                    ) : (
                      <>
                        Send message
                        <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                      </>
                    )}
                  </motion.span>
                </AnimatePresence>
              </motion.button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
