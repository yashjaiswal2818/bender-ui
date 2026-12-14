"use client";

import React, { useId, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimate, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from "motion/react";
import { Check, Loader2, Lock } from "lucide-react";
import { cn } from "@/lib/utils";

export type CardBrand = "visa" | "mastercard" | "amex" | "discover" | "unknown";

export interface CardDetails {
  /** Cardholder name as typed */
  name: string;
  /** Digits only, no spaces */
  number: string;
  /** Expiry as `MM/YY` */
  expiry: string;
  /** 3 digits, or 4 for American Express */
  cvc: string;
  /** The card network guessed from the first digits */
  brand: CardBrand;
}

export interface PaymentCardProps {
  /** Amount on the pay button, already formatted, such as `$48.00` */
  amount?: string;
  /** Called with the checked details when the form is submitted. Hand them to your payment provider, and never log or store them. Return a promise to show the processing state. */
  onSubmit?: (card: CardDetails) => void | Promise<void>;
  /** Starting values, handy for tests and saved cards */
  defaultValues?: Partial<Pick<CardDetails, "name" | "number" | "expiry" | "cvc">>;
  /** Show the live card with the form */
  showCard?: boolean;
  /** `"stacked"` puts the card above the form. `"split"` sets them side by side from the medium breakpoint up. */
  layout?: "stacked" | "split";
  /** Additional classes */
  className?: string;
}

type Field = "number" | "name" | "expiry" | "cvc";

const BRAND_LABEL: Record<CardBrand, string> = { visa: "VISA", mastercard: "MASTERCARD", amex: "AMEX", discover: "DISCOVER", unknown: "CARD" };

function detectBrand(d: string): CardBrand {
  if (/^3[47]/.test(d)) return "amex";
  if (/^4/.test(d)) return "visa";
  const two = Number(d.slice(0, 2));
  const four = Number(d.slice(0, 4));
  if ((two >= 51 && two <= 55) || (d.length >= 4 && four >= 2221 && four <= 2720)) return "mastercard";
  if (/^(6011|65|64[4-9])/.test(d)) return "discover";
  return "unknown";
}

const maxDigits = (b: CardBrand) => (b === "amex" ? 15 : 16);
const cvcLength = (b: CardBrand) => (b === "amex" ? 4 : 3);
const groupsOf = (b: CardBrand) => (b === "amex" ? [4, 6, 5] : [4, 4, 4, 4]);

function group(digits: string, b: CardBrand) {
  const out: string[] = [];
  let i = 0;
  for (const n of groupsOf(b)) {
    if (i >= digits.length) break;
    out.push(digits.slice(i, i + n));
    i += n;
  }
  return out.join(" ");
}

/** Luhn check: the checksum every real card number passes. */
function luhn(d: string) {
  let sum = 0;
  let double = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = d.charCodeAt(i) - 48;
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return d.length > 0 && sum % 10 === 0;
}

function checkExpiry(v: string) {
  const m = /^(\d{2})\/(\d{2})$/.exec(v);
  if (!m) return "Enter the expiry as MM/YY";
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return "The month must be 01 to 12";
  const now = new Date();
  if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) return "This card has expired";
  return "";
}

const ZONES: Record<Exclude<Field, "cvc">, { left: string; top: string; width: string; height: string }> = {
  number: { left: "4%", top: "42.5%", width: "92%", height: "17%" },
  name: { left: "4%", top: "75.5%", width: "58%", height: "16%" },
  expiry: { left: "64.5%", top: "75.5%", width: "31.5%", height: "16%" },
};

export function PaymentCard({ amount = "$48.00", onSubmit, defaultValues, showCard = true, layout = "stacked", className }: PaymentCardProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId().replace(/:/g, "");
  const [number, setNumber] = useState((defaultValues?.number ?? "").replace(/\D/g, "").slice(0, 16));
  const [name, setName] = useState(defaultValues?.name ?? "");
  const [expiry, setExpiry] = useState(defaultValues?.expiry ?? "");
  const [cvc, setCvc] = useState((defaultValues?.cvc ?? "").replace(/\D/g, "").slice(0, 4));
  const [focus, setFocus] = useState<Field | null>(null);
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [status, setStatus] = useState<"idle" | "processing" | "done">("idle");
  const [failed, setFailed] = useState(false);
  const [typed, setTyped] = useState(false); // digits only animate in once the user has typed, so the first paint matches the server

  const refs: Record<Field, React.RefObject<HTMLInputElement | null>> = {
    number: useRef<HTMLInputElement>(null),
    name: useRef<HTMLInputElement>(null),
    expiry: useRef<HTMLInputElement>(null),
    cvc: useRef<HTMLInputElement>(null),
  };
  const caret = useRef<number | null>(null);
  const [shakeScope, shake] = useAnimate();

  // The card tilts toward the pointer and a soft light follows it.
  const mx = useMotionValue(28);
  const my = useMotionValue(18);
  const rx = useSpring(0, { stiffness: 180, damping: 18 });
  const ry = useSpring(0, { stiffness: 180, damping: 18 });
  const glare = useMotionTemplate`radial-gradient(340px circle at ${mx}% ${my}%, rgba(255,255,255,0.17), rgba(255,255,255,0) 62%)`;

  const brand = detectBrand(number);
  const flipped = focus === "cvc";
  const errors: Record<Field, string> = {
    number: !number ? "Enter your card number" : number.length < maxDigits(brand) ? "That number is too short" : !luhn(number) ? "That card number does not look right" : "",
    name: name.trim().length < 2 ? "Enter the name on the card" : "",
    expiry: checkExpiry(expiry),
    cvc: cvc.length !== cvcLength(brand) ? `Enter the ${cvcLength(brand)} digits ${brand === "amex" ? "on the front" : "on the back"}` : "",
  };
  const numberValid = !errors.number;

  useLayoutEffect(() => {
    if (caret.current !== null && refs.number.current) {
      refs.number.current.setSelectionRange(caret.current, caret.current);
      caret.current = null;
    }
  });

  const edited = () => {
    if (status === "done") setStatus("idle");
    setFailed(false);
  };

  const onNumber = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    const before = raw.slice(0, e.target.selectionStart ?? raw.length).replace(/\D/g, "").length;
    const all = raw.replace(/\D/g, "");
    const next = all.slice(0, maxDigits(detectBrand(all)));
    setNumber(next);
    const shown = group(next, detectBrand(next));
    let seen = 0;
    let p = 0;
    while (p < shown.length && seen < Math.min(before, next.length)) {
      if (/\d/.test(shown[p])) seen++;
      p++;
    }
    caret.current = p;
    setTyped(true);
    edited();
  };

  const onExpiry = (e: React.ChangeEvent<HTMLInputElement>) => {
    const deleting = String((e.nativeEvent as InputEvent).inputType ?? "").startsWith("delete");
    let d = e.target.value.replace(/\D/g, "").slice(0, 4);
    if (d.length === 1 && d > "1") d = `0${d}`; // 3 becomes 03
    setExpiry(d.length >= 3 ? `${d.slice(0, 2)}/${d.slice(2)}` : d.length === 2 && !deleting ? `${d}/` : d);
    edited();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "processing") return;
    setTouched({ number: true, name: true, expiry: true, cvc: true });
    const first = (["number", "name", "expiry", "cvc"] as Field[]).find((k) => errors[k]);
    if (first) {
      refs[first].current?.focus();
      if (!reduce && shakeScope.current) shake(shakeScope.current, { x: [0, -8, 8, -5, 5, 0] }, { duration: 0.4 });
      return;
    }
    setStatus("processing");
    setFailed(false);
    try {
      await onSubmit?.({ name: name.trim(), number, expiry, cvc, brand });
      setStatus("done");
    } catch {
      setStatus("idle");
      setFailed(true);
    }
  };

  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 140, damping: 18 };
  const slotGroups = groupsOf(brand);
  let slot = 0;

  const input = (field: Field, label: string, props: React.InputHTMLAttributes<HTMLInputElement>, hint?: React.ReactNode) => {
    const id = `${uid}-${field}`;
    const bad = Boolean(touched[field] && errors[field]);
    const { className: extra, ...rest } = props;
    return (
      <div className="min-w-0">
        <label htmlFor={id} className="mb-1.5 block text-[12px] font-medium text-zinc-600 dark:text-zinc-400">
          {label}
        </label>
        <div className="relative">
          <input
            id={id}
            ref={refs[field]}
            aria-invalid={bad}
            aria-describedby={bad ? `${id}-err` : undefined}
            onFocus={() => setFocus(field)}
            onBlur={() => {
              setFocus((f) => (f === field ? null : f));
              setTouched((t) => ({ ...t, [field]: true }));
            }}
            className={cn(
              "h-11 w-full rounded-xl bg-white px-3.5 text-[15px] text-zinc-900 outline-none ring-1 ring-inset transition-shadow placeholder:text-zinc-400 dark:bg-white/[0.04] dark:text-zinc-50 dark:placeholder:text-zinc-600",
              bad ? "ring-rose-400 focus:ring-2 focus:ring-rose-500" : "ring-zinc-200 focus:ring-2 focus:ring-zinc-900 dark:ring-white/10 dark:focus:ring-white/70",
              extra
            )}
            {...rest}
          />
          {hint}
        </div>
        <AnimatePresence initial={false}>
          {bad && (
            <motion.p
              id={`${id}-err`}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: reduce ? 0 : 0.18 }}
              className="overflow-hidden pt-1.5 text-[12px] text-rose-600 dark:text-rose-400"
            >
              {errors[field]}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <div className={cn("w-full", showCard && layout === "split" && "md:grid md:grid-cols-[344px_minmax(0,1fr)] md:items-center md:gap-10", className)}>
      {showCard && (
        <div
          aria-hidden="true"
          className={cn("mb-6 [perspective:1100px]", layout === "split" && "md:mb-0")}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width;
            const py = (e.clientY - r.top) / r.height;
            mx.set(px * 100);
            my.set(py * 100);
            if (!reduce) {
              ry.set((px - 0.5) * 12);
              rx.set((0.5 - py) * 9);
            }
          }}
          onPointerLeave={() => {
            mx.set(28);
            my.set(18);
            rx.set(0);
            ry.set(0);
          }}
        >
          <div ref={shakeScope}>
            <motion.div style={{ rotateX: rx, rotateY: ry, transformStyle: "preserve-3d" }} className="relative mx-auto aspect-[1.586/1] w-full max-w-[344px]">
              <motion.div animate={{ rotateY: flipped ? 180 : 0 }} transition={spring} style={{ transformStyle: "preserve-3d" }} className="absolute inset-0">
                {/* front */}
                <div
                  style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
                  className="absolute inset-0 overflow-hidden rounded-[20px] bg-[linear-gradient(135deg,#34363e_0%,#17181d_46%,#0a0b0e_100%)] text-white shadow-[0_30px_60px_-24px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.14),inset_0_0_0_1px_rgba(255,255,255,0.06)]"
                >
                  <motion.div className="pointer-events-none absolute inset-0" style={{ backgroundImage: glare }} />
                  <svg viewBox="0 0 44 34" className="absolute left-[7%] top-[15%] w-[13%]" fill="none">
                    <defs>
                      <linearGradient id={`${uid}-chip`} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor="#f3dca0" />
                        <stop offset="0.55" stopColor="#c9a24e" />
                        <stop offset="1" stopColor="#e6c982" />
                      </linearGradient>
                    </defs>
                    <rect x="1" y="1" width="42" height="32" rx="6" fill={`url(#${uid}-chip)`} />
                    <path d="M1 12h12m18 0h12M1 22h12m18 0h12M14 1v32m16-32v32" stroke="#7a5d1f" strokeOpacity="0.55" strokeWidth="1.1" />
                    <rect x="14" y="10" width="16" height="14" rx="3" stroke="#7a5d1f" strokeOpacity="0.55" strokeWidth="1.1" />
                  </svg>
                  <svg viewBox="0 0 24 24" className="absolute right-[7%] top-[14%] w-[8%] text-white/55" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                    <path d="M8 8.5a5 5 0 0 1 0 7M11.5 6a8.5 8.5 0 0 1 0 12M15 3.5a12 12 0 0 1 0 17" />
                  </svg>

                  <motion.div
                    initial={false}
                    animate={{ ...(focus && focus !== "cvc" ? ZONES[focus] : ZONES.number), opacity: focus && focus !== "cvc" ? 1 : 0 }}
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 38 }}
                    className="absolute rounded-lg bg-white/[0.07] ring-1 ring-white/35"
                  />

                  <p className="absolute left-[7%] top-[47%] flex font-mono text-[17px] leading-none tracking-[0.04em] text-white [font-variant-numeric:tabular-nums]">
                    {slotGroups.map((g, gi) => (
                      <span key={gi} className="mr-[0.85em] flex last:mr-0">
                        {Array.from({ length: g }).map((_, ci) => {
                          const i = slot++;
                          const ch = number[i];
                          return ch ? (
                            <motion.span key={`${i}${ch}`} initial={typed ? { y: reduce ? 0 : 7, opacity: reduce ? 1 : 0 } : false} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.16 }} className="inline-block w-[0.62em] text-center">
                              {ch}
                            </motion.span>
                          ) : (
                            <span key={`${i}-ph-${ci}`} className="inline-block w-[0.62em] text-center text-white/30">
                              •
                            </span>
                          );
                        })}
                      </span>
                    ))}
                  </p>

                  <p className="absolute bottom-[12%] left-[7%] w-[52%] truncate text-[12px] font-medium uppercase tracking-[0.12em] text-white/90">
                    {name.trim() ? name : <span className="text-white/35">Your name</span>}
                  </p>
                  <p className="absolute bottom-[12%] left-[68%] font-mono text-[12px] tracking-[0.08em] text-white/90">{expiry || <span className="text-white/35">MM/YY</span>}</p>
                  <p className="absolute right-[7%] top-[30%] text-[10px] font-semibold italic tracking-[0.16em] text-white/70">{BRAND_LABEL[brand]}</p>
                </div>

                {/* back */}
                <div
                  style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                  className="absolute inset-0 overflow-hidden rounded-[20px] bg-[linear-gradient(135deg,#2a2c33_0%,#121317_55%,#0a0b0e_100%)] shadow-[0_30px_60px_-24px_rgba(0,0,0,0.7),inset_0_0_0_1px_rgba(255,255,255,0.06)]"
                >
                  <div className="absolute inset-x-0 top-[13%] h-[19%] bg-black" />
                  <div className="absolute inset-x-[6%] top-[42%] flex h-[17%] items-center justify-between rounded-md bg-[repeating-linear-gradient(135deg,#f2f2f2_0_6px,#e3e3e3_6px_12px)] px-3">
                    <span className="text-[10px] italic text-zinc-400">Signature</span>
                    <span className="font-mono text-[15px] font-semibold italic tracking-[0.14em] text-zinc-900">{cvc.padEnd(cvcLength(brand), "•")}</span>
                  </div>
                  <p className="absolute bottom-[12%] right-[7%] text-[10px] font-semibold italic tracking-[0.16em] text-white/45">{BRAND_LABEL[brand]}</p>
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      )}

      <form noValidate onSubmit={submit} className="flex flex-col gap-3.5">
        {input(
          "number",
          "Card number",
          {
            name: "cardnumber",
            type: "text",
            inputMode: "numeric",
            autoComplete: "cc-number",
            placeholder: "1234 5678 9012 3456",
            value: group(number, brand),
            onChange: onNumber,
            className: "pr-11 font-mono tracking-[0.04em] [font-variant-numeric:tabular-nums]",
          },
          <AnimatePresence>
            {numberValid && (
              <motion.span
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.5 }}
                transition={{ type: "spring", stiffness: 500, damping: 26 }}
                className="absolute right-3 top-1/2 grid h-5 w-5 -translate-y-1/2 place-items-center rounded-full bg-emerald-500 text-white"
              >
                <Check className="h-3 w-3" strokeWidth={3} />
                <span className="sr-only">Valid card number</span>
              </motion.span>
            )}
          </AnimatePresence>
        )}
        {input("name", "Name on card", {
          name: "ccname",
          type: "text",
          autoComplete: "cc-name",
          placeholder: "Alex Rivera",
          maxLength: 26,
          value: name,
          onChange: (e) => {
            setName(e.target.value.replace(/[^\p{L}\p{M} .'-]/gu, ""));
            edited();
          },
        })}
        <div className="grid grid-cols-2 gap-3.5">
          {input("expiry", "Expiry", {
            name: "cc-exp",
            type: "text",
            inputMode: "numeric",
            autoComplete: "cc-exp",
            placeholder: "MM/YY",
            value: expiry,
            onChange: onExpiry,
            className: "font-mono [font-variant-numeric:tabular-nums]",
          })}
          {input("cvc", brand === "amex" ? "CVC (4 digits)" : "CVC", {
            name: "cvc",
            type: "text",
            inputMode: "numeric",
            autoComplete: "cc-csc",
            placeholder: brand === "amex" ? "1234" : "123",
            value: cvc,
            onChange: (e) => {
              setCvc(e.target.value.replace(/\D/g, "").slice(0, cvcLength(brand)));
              edited();
            },
            className: "font-mono [font-variant-numeric:tabular-nums]",
          })}
        </div>

        <button
          type="submit"
          disabled={status === "processing"}
          className={cn(
            "relative mt-1.5 flex h-12 w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl text-[15px] font-semibold text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 disabled:cursor-wait dark:text-zinc-900 dark:focus-visible:outline-white",
            status === "done" ? "bg-emerald-600 dark:bg-emerald-400" : "bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-200"
          )}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={status}
              initial={{ opacity: 0, y: reduce ? 0 : 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reduce ? 0 : -10 }}
              transition={{ duration: reduce ? 0 : 0.2 }}
              className="flex items-center gap-2"
            >
              {status === "idle" && (
                <>
                  <Lock className="h-4 w-4" />
                  Pay {amount}
                </>
              )}
              {status === "processing" && (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Processing
                </>
              )}
              {status === "done" && (
                <>
                  <Check className="h-4 w-4" strokeWidth={3} />
                  Paid {amount}
                </>
              )}
            </motion.span>
          </AnimatePresence>
        </button>
        <p role="status" aria-live="polite" className={cn("text-center text-[12.5px]", failed ? "text-rose-600 dark:text-rose-400" : "sr-only")}>
          {failed ? "The payment did not go through. Check the details and try again." : status === "done" ? "Payment complete" : ""}
        </p>
      </form>
    </div>
  );
}
