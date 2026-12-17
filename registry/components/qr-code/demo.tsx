"use client";

import React, { useMemo, useState } from "react";
import { motion } from "motion/react";
import { Download, Link2, Wifi, IndianRupee, Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { QRCode, encodeQR, logoMinVersion, qrSvgString, qrToPng, type QRRenderOptions, type QRVariant } from "./qr-code";

type Kind = "link" | "wifi" | "upi";

const KINDS: { id: Kind; label: string; icon: React.ReactNode }[] = [
  { id: "link", label: "Link", icon: <Link2 className="size-3.5" /> },
  { id: "wifi", label: "Wi-Fi", icon: <Wifi className="size-3.5" /> },
  { id: "upi", label: "Pay", icon: <IndianRupee className="size-3.5" /> },
];

const INKS: { id: string; label: string; paint: Pick<QRRenderOptions, "fg" | "gradient">; css: string }[] = [
  { id: "ink", label: "Ink", paint: { fg: "#0b0b0f" }, css: "#0b0b0f" },
  { id: "indigo", label: "Indigo", paint: { gradient: ["#3730a3", "#6d28d9"] }, css: "linear-gradient(135deg,#3730a3,#6d28d9)" },
  { id: "forest", label: "Forest", paint: { gradient: ["#065f46", "#115e59"] }, css: "linear-gradient(135deg,#065f46,#115e59)" },
  { id: "ember", label: "Ember", paint: { gradient: ["#9f1239", "#9a3412"] }, css: "linear-gradient(135deg,#9f1239,#9a3412)" },
];

const SHAPES: { id: QRVariant; label: string }[] = [
  { id: "square", label: "Square" },
  { id: "dots", label: "Dots" },
  { id: "rounded", label: "Soft" },
];

// A small neutral glyph so the demo does not borrow anybody's brand.
const LOGO =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="13" fill="#18181b"/><path d="M26.5 8 12 27h10l-2.5 13L36 20.5H25.5z" fill="#fafafa"/></svg>`,
  );

// Wi-Fi strings escape \ ; , : and " with a backslash.
const wifiEsc = (s: string) => s.replace(/([\\;,:"])/g, "\\$1");

const fieldCls =
  "h-10 w-full rounded-xl bg-white/[0.04] px-3 text-[13.5px] text-zinc-100 outline-none ring-1 ring-white/[0.08] transition-shadow placeholder:text-zinc-600 focus:ring-2 focus:ring-indigo-400/70";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11.5px] font-medium text-zinc-500">{label}</span>
      {children}
    </label>
  );
}

export default function QRCodeDemo() {
  const [kind, setKind] = useState<Kind>("upi");
  const [url, setUrl] = useState("https://ui.benderai.app/components/qr-code");
  const [ssid, setSsid] = useState("Studio 5G");
  const [pass, setPass] = useState("blue-heron-42");
  const [upi, setUpi] = useState("yourname@bank");
  const [payee, setPayee] = useState("Chai Corner");
  const [amount, setAmount] = useState("250");
  const [shape, setShape] = useState<QRVariant>("rounded");
  const [ink, setInk] = useState("indigo");
  const [logo, setLogo] = useState(true);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  const value = useMemo(() => {
    if (kind === "link") return url.trim() || "https://ui.benderai.app";
    if (kind === "wifi") return `WIFI:T:WPA;S:${wifiEsc(ssid)};P:${wifiEsc(pass)};;`;
    const amt = Number(amount);
    const q = new URLSearchParams({ pa: upi.trim(), pn: payee.trim(), cu: "INR" });
    if (amt > 0) q.set("am", amt.toFixed(2));
    return `upi://pay?${q.toString()}`;
  }, [kind, url, ssid, pass, upi, payee, amount]);

  const paint = INKS.find((i) => i.id === ink)?.paint ?? INKS[0].paint;
  const opts: QRRenderOptions = { variant: shape, quietZone: 2, ...paint, ...(logo ? { logoSrc: LOGO, logoSize: 0.22 } : {}) };
  const info = useMemo(() => {
    try {
      return encodeQR(value, logo ? "Q" : "M", logo ? { minVersion: logoMinVersion(0.22) } : {});
    } catch {
      return null;
    }
  }, [value, logo]);

  const save = (blob: Blob, name: string) => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const png = async () => {
    setBusy(true);
    try {
      save(await qrToPng(value, "M", opts, 1024), "qr-code.png");
    } finally {
      setBusy(false);
    }
  };
  const svg = () => save(new Blob([qrSvgString(value, "M", opts)], { type: "image/svg+xml" }), "qr-code.svg");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      /* clipboard can be blocked; the button still confirms nothing so we do not lie */
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-[780px] flex-col gap-6 rounded-[26px] bg-[#0d0d10] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:flex-row md:p-6">
        <div className="flex shrink-0 flex-col items-center gap-3 md:w-[262px] md:justify-center">
          <div className="rounded-[22px] bg-white p-3.5 shadow-[0_18px_40px_-18px_rgba(99,102,241,0.55)] ring-1 ring-black/5">
            <QRCode value={value} size={226} level="M" {...opts} className="rounded-lg" />
          </div>
          <p data-qr-info className="text-center text-[11.5px] tabular-nums text-zinc-500">
            {info ? `Version ${info.version} · ${info.size}×${info.size} modules · level ${info.level}` : "Too much text for one code"}
          </p>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div>
            <p className="font-display text-[22px] font-semibold leading-none tracking-[-0.03em] text-zinc-50">Make a code people can scan</p>
            <p className="mt-2 text-[13px] leading-relaxed text-zinc-400">Edit anything and the code redraws. It is made in your browser, so nothing you type leaves the page.</p>
          </div>

          <div role="group" aria-label="What the code holds" className="flex w-fit gap-1 rounded-full bg-white/[0.04] p-1 ring-1 ring-white/[0.06]">
            {KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                aria-pressed={kind === k.id}
                onClick={() => setKind(k.id)}
                className={cn(
                  "relative flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/70",
                  kind === k.id ? "text-zinc-950" : "text-zinc-400 hover:text-zinc-200",
                )}
              >
                {kind === k.id && <motion.span layoutId="qr-kind" className="absolute inset-0 rounded-full bg-zinc-100" transition={{ type: "spring", stiffness: 520, damping: 38 }} />}
                <span className="relative z-10 flex items-center gap-1.5">
                  {k.icon}
                  {k.label}
                </span>
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            {kind === "link" && (
              <Field label="Link">
                <input aria-label="Link" value={url} onChange={(e) => setUrl(e.target.value)} maxLength={400} className={fieldCls} spellCheck={false} />
              </Field>
            )}
            {kind === "wifi" && (
              <div className="grid grid-cols-2 gap-3">
                <Field label="Network name">
                  <input aria-label="Network name" value={ssid} onChange={(e) => setSsid(e.target.value)} maxLength={32} className={fieldCls} spellCheck={false} />
                </Field>
                <Field label="Password">
                  <input aria-label="Password" value={pass} onChange={(e) => setPass(e.target.value)} maxLength={63} className={fieldCls} spellCheck={false} />
                </Field>
              </div>
            )}
            {kind === "upi" && (
              <div className="grid grid-cols-2 gap-3">
                <Field label="UPI ID">
                  <input aria-label="UPI ID" value={upi} onChange={(e) => setUpi(e.target.value)} maxLength={60} className={fieldCls} spellCheck={false} />
                </Field>
                <Field label="Amount (₹)">
                  <input aria-label="Amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, "").slice(0, 9))} className={cn(fieldCls, "tabular-nums")} />
                </Field>
                <div className="col-span-2">
                  <Field label="Payee name">
                    <input aria-label="Payee name" value={payee} onChange={(e) => setPayee(e.target.value)} maxLength={40} className={fieldCls} />
                  </Field>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <div role="group" aria-label="Shape" className="flex gap-1 rounded-full bg-white/[0.04] p-1 ring-1 ring-white/[0.06]">
              {SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={shape === s.id}
                  onClick={() => setShape(s.id)}
                  className={cn(
                    "rounded-full px-3 py-1 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/70",
                    shape === s.id ? "bg-white/[0.12] text-zinc-50" : "text-zinc-500 hover:text-zinc-300",
                  )}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div role="group" aria-label="Colour" className="flex items-center gap-2">
              {INKS.map((i) => (
                <button
                  key={i.id}
                  type="button"
                  aria-pressed={ink === i.id}
                  aria-label={i.label}
                  onClick={() => setInk(i.id)}
                  className={cn(
                    "size-6 rounded-full outline-none ring-offset-2 ring-offset-[#0d0d10] transition-shadow focus-visible:ring-2 focus-visible:ring-indigo-400/80",
                    ink === i.id ? "ring-2 ring-zinc-100" : "ring-1 ring-white/20 hover:ring-white/40",
                  )}
                  style={{ background: i.css }}
                />
              ))}
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={logo}
              onClick={() => setLogo((v) => !v)}
              className="flex items-center gap-2 text-[12.5px] text-zinc-400 outline-none focus-visible:text-zinc-100"
            >
              <span className={cn("relative h-5 w-9 rounded-full transition-colors", logo ? "bg-indigo-500" : "bg-white/15")}>
                <motion.span className="absolute left-0.5 top-0.5 size-4 rounded-full bg-white" animate={{ x: logo ? 16 : 0 }} transition={{ type: "spring", stiffness: 520, damping: 34 }} />
              </span>
              Logo in the middle
            </button>
          </div>

          <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={png}
              disabled={busy || !info}
              className="flex items-center gap-1.5 rounded-full bg-zinc-100 px-4 py-2 text-[13px] font-semibold text-zinc-950 outline-none transition-transform active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-indigo-400/80 disabled:opacity-50"
            >
              <Download className="size-3.5" /> PNG
            </button>
            <button
              type="button"
              onClick={svg}
              disabled={!info}
              className="flex items-center gap-1.5 rounded-full bg-white/[0.06] px-4 py-2 text-[13px] font-medium text-zinc-200 outline-none ring-1 ring-white/[0.08] transition-transform active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-indigo-400/80 disabled:opacity-50"
            >
              <Download className="size-3.5" /> SVG
            </button>
            <button
              type="button"
              onClick={copy}
              className="flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-medium text-zinc-400 outline-none transition-colors hover:text-zinc-100 focus-visible:ring-2 focus-visible:ring-indigo-400/80"
            >
              {copied ? <Check className="size-3.5 text-emerald-400" /> : <Copy className="size-3.5" />}
              {copied ? "Copied" : "Copy text"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
