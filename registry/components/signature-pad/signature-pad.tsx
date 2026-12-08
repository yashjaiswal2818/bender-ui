"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from "motion/react";
import { Check, FileSignature, RotateCcw, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SignatureInk {
  id: string;
  label: string;
  hex: string;
}

export interface SignaturePadProps {
  /** Signer label shown below the baseline */
  signerLabel?: string;
  /** Document reference tag shown in the header */
  documentRef?: string;
  /** Called with a PNG data URL when the user confirms their signature */
  onSave?: (dataUrl: string) => void;
  /** Additional CSS classes */
  className?: string;
}

const INKS: readonly SignatureInk[] = [
  { id: "noir", label: "Noir", hex: "#1c1917" },
  { id: "royal", label: "Royal", hex: "#1e3a8a" },
  { id: "sepia", label: "Sepia", hex: "#7c3f16" },
  { id: "oxblood", label: "Oxblood", hex: "#7f1d1d" },
];

const WIDTHS = [
  { id: "fine", label: "Fine", size: 1.6 },
  { id: "medium", label: "Medium", size: 2.6 },
  { id: "bold", label: "Bold", size: 3.8 },
] as const;

const PAPER_GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.35 0 0 0 0 0.3 0 0 0 0 0.25 0 0 0 0.55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";

interface Point {
  x: number;
  y: number;
  /** Rendered nib width at this point */
  w: number;
  t: number;
}

interface Stroke {
  color: string;
  width: number;
  points: Point[];
}

/** A looping, cursive-like sample signature (a decaying prolate cycloid). */
function sampleSignature(w: number, h: number, base: number): Point[] {
  const pts: Point[] = [];
  const turns = 7.2 * Math.PI;
  const steps = 150;
  for (let i = 0; i <= steps; i++) {
    const th = (i / steps) * turns;
    const decay = 1 - (i / steps) * 0.45;
    const x = 5.2 * th - 11 * Math.sin(th) * decay;
    const y = -15 * Math.cos(th) * decay - Math.sin(th * 0.5) * 6;
    pts.push({ x, y, w: base, t: i });
  }
  const xs = pts.map((p) => p.x);
  const minX = Math.min(...xs);
  const spanX = Math.max(...xs) - minX;
  const targetW = w * 0.52;
  const s = targetW / spanX;
  return pts.map((p, i) => {
    const prev = pts[Math.max(0, i - 1)];
    const speed = Math.hypot(p.x - prev.x, p.y - prev.y);
    return {
      x: w * 0.2 + (p.x - minX) * s,
      y: h * 0.5 + p.y * s * 0.9,
      w: Math.max(base * 0.5, Math.min(base * 1.4, base * (1.7 - speed * 0.16))),
      t: i,
    };
  });
}

export function SignaturePad({
  signerLabel = "Authorized signature",
  documentRef = "MSA-2026-041",
  onSave,
  className,
}: SignaturePadProps) {
  const reduce = Boolean(useReducedMotion());
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const currentStrokeRef = useRef<Stroke | null>(null);

  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [ink, setInk] = useState<SignatureInk>(INKS[0]);
  const [strokeWidth, setStrokeWidth] = useState<number>(WIDTHS[1].size);
  const [verified, setVerified] = useState(false);

  const redraw = useCallback((allStrokes: Stroke[], activeStroke?: Stroke | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, rect.width, rect.height);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    const list = activeStroke ? [...allStrokes, activeStroke] : allStrokes;
    for (const s of list) {
      const p = s.points;
      if (p.length === 0) continue;
      ctx.strokeStyle = s.color;
      ctx.fillStyle = s.color;
      // Slight translucency lets overlapping passes darken like real ink.
      ctx.globalAlpha = 0.92;

      if (p.length === 1) {
        ctx.beginPath();
        ctx.arc(p[0].x, p[0].y, p[0].w * 0.5, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      // Variable-width smoothing: each segment runs midpoint → midpoint through the control point.
      let prevX = p[0].x;
      let prevY = p[0].y;
      for (let i = 1; i < p.length - 1; i++) {
        const midX = (p[i].x + p[i + 1].x) / 2;
        const midY = (p[i].y + p[i + 1].y) / 2;
        ctx.beginPath();
        ctx.lineWidth = p[i].w;
        ctx.moveTo(prevX, prevY);
        ctx.quadraticCurveTo(p[i].x, p[i].y, midX, midY);
        ctx.stroke();
        prevX = midX;
        prevY = midY;
      }
      const last = p[p.length - 1];
      ctx.beginPath();
      ctx.lineWidth = last.w;
      ctx.moveTo(prevX, prevY);
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }, []);

  useEffect(() => {
    redraw(strokes);
  }, [strokes, redraw]);

  // Write the sample signature in on mount.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const full = sampleSignature(rect.width || 480, rect.height || 180, WIDTHS[1].size);
    if (reduce) {
      setStrokes([{ color: INKS[0].hex, width: WIDTHS[1].size, points: full }]);
      return;
    }
    let raf = 0;
    let start: number | null = null;
    const duration = 1500;
    const tick = (now: number) => {
      if (drawingRef.current) return; // the user took the pen; stop the demo stroke
      if (start === null) start = now;
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 2.2);
      const n = Math.max(1, Math.round(full.length * eased));
      setStrokes([{ color: INKS[0].hex, width: WIDTHS[1].size, points: full.slice(0, n) }]);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduce]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>, prev?: Point): Point => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const t = performance.now();
    if (!prev) return { x, y, w: strokeWidth, t };
    const dt = Math.max(1, t - prev.t);
    const speed = Math.hypot(x - prev.x, y - prev.y) / dt; // px per ms
    const pressure = e.pressure && e.pointerType === "pen" ? 0.6 + e.pressure * 0.8 : 1;
    const target = Math.max(strokeWidth * 0.4, Math.min(strokeWidth * 1.5, strokeWidth * (1.45 - speed * 0.42))) * pressure;
    return { x, y, w: prev.w * 0.72 + target * 0.28, t };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    setVerified(false);
    const next: Stroke = { color: ink.hex, width: strokeWidth, points: [getPoint(e)] };
    currentStrokeRef.current = next;
    redraw(strokes, next);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = currentStrokeRef.current;
    if (!drawingRef.current || !s) return;
    const prev = s.points[s.points.length - 1];
    const pt = getPoint(e, prev);
    if (Math.hypot(pt.x - prev.x, pt.y - prev.y) < 0.8) return;
    s.points.push(pt);
    redraw(strokes, s);
  };

  const handlePointerUp = () => {
    if (!drawingRef.current || !currentStrokeRef.current) return;
    drawingRef.current = false;
    const finished = currentStrokeRef.current;
    // Taper the tail as the pen lifts.
    const n = finished.points.length;
    for (let i = Math.max(0, n - 4); i < n; i++) finished.points[i].w *= 0.55 + (n - 1 - i) * 0.12;
    currentStrokeRef.current = null;
    setStrokes((prev) => [...prev, finished]);
  };

  const handleUndo = () => {
    setVerified(false);
    setStrokes((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setVerified(false);
    setStrokes([]);
  };

  const handleVerify = () => {
    if (strokes.length === 0) return;
    const dataUrl = canvasRef.current?.toDataURL("image/png") ?? "";
    setVerified(true);
    onSave?.(dataUrl);
  };

  const empty = strokes.length === 0;
  const [today, setToday] = useState("");
  useEffect(() => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    setToday(`${pad(d.getDate())} · ${pad(d.getMonth() + 1)} · ${d.getFullYear()}`);
  }, []);

  return (
    <MotionConfig transition={reduce ? { duration: 0 } : { type: "spring", bounce: 0.2, visualDuration: 0.32 }}>
      <div
        className={cn(
          "relative w-full max-w-[540px] overflow-hidden rounded-[20px] border border-white/[0.07] bg-[#0c0c0e] text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_1px_2px_rgba(0,0,0,0.5),0_30px_80px_-24px_rgba(0,0,0,0.8)]",
          className
        )}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <span className="grid h-8 w-8 place-items-center rounded-[10px] bg-white/[0.06] text-zinc-200 ring-1 ring-inset ring-white/[0.08]">
              <FileSignature className="h-4 w-4" />
            </span>
            <div>
              <div className="font-display text-[14.5px] font-semibold tracking-[-0.02em] text-zinc-50">
                Sign agreement
              </div>
              <div className="font-mono text-[10px] text-zinc-500">{documentRef} · page 4 of 4</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div role="radiogroup" aria-label="Ink color" className="flex items-center gap-0.5">
              {INKS.map((swatch) => {
                const active = swatch.id === ink.id;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={`${swatch.label} ink`}
                    title={swatch.label}
                    onClick={() => setInk(swatch)}
                    className="relative grid h-7 w-7 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-zinc-400"
                  >
                    {active && (
                      <motion.span layoutId="sig-ink" className="absolute inset-0 rounded-full ring-[1.5px] ring-inset ring-zinc-300" />
                    )}
                    <motion.span
                      animate={{ scale: active ? 1 : 0.8 }}
                      className="h-4 w-4 rounded-full shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),inset_0_-1px_2px_rgba(0,0,0,0.4)] ring-1 ring-white/20"
                      style={{ backgroundColor: swatch.hex }}
                    />
                  </button>
                );
              })}
            </div>

            <span className="h-4 w-px bg-white/[0.08]" />

            <div
              role="radiogroup"
              aria-label="Nib width"
              className="flex items-center gap-0.5 rounded-full bg-white/[0.03] p-0.5 ring-1 ring-inset ring-white/[0.06]"
            >
              {WIDTHS.map((w) => {
                const active = strokeWidth === w.size;
                return (
                  <button
                    key={w.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={`${w.label} nib`}
                    title={w.label}
                    onClick={() => setStrokeWidth(w.size)}
                    className="relative grid h-6 w-7 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-zinc-400"
                  >
                    {active && (
                      <motion.span layoutId="sig-nib" className="absolute inset-0 rounded-full bg-white/[0.1]" />
                    )}
                    <span
                      className={cn("relative rounded-full", active ? "bg-zinc-100" : "bg-zinc-500")}
                      style={{ width: w.size * 2.2, height: w.size * 2.2 }}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Paper */}
        <div className="px-3">
          <div className="relative h-[196px] w-full select-none overflow-hidden rounded-[12px] bg-[#f6f1e7] shadow-[inset_0_1px_0_rgba(255,255,255,0.7),inset_0_0_0_1px_rgba(0,0,0,0.06),0_1px_2px_rgba(0,0,0,0.4)]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-60 mix-blend-multiply"
              style={{ backgroundImage: PAPER_GRAIN }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,transparent_60%,rgba(120,90,50,0.12))]"
            />

            <div className="pointer-events-none absolute inset-x-6 top-4 flex items-center justify-between font-mono text-[9px] uppercase tracking-[0.18em] text-stone-500">
              <span>Signature</span>
              <span className="tabular-nums">{today && `Dated ${today}`}</span>
            </div>

            <canvas
              ref={canvasRef}
              aria-label="Signature area. Draw with mouse, pen or touch."
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative h-full w-full cursor-crosshair touch-none"
            />

            {/* Baseline */}
            <div className="pointer-events-none absolute inset-x-6 bottom-7 border-b border-stone-400/70">
              <span className="absolute -top-5 left-0 font-serif text-[18px] leading-none text-stone-400">×</span>
            </div>
            <div className="pointer-events-none absolute inset-x-6 bottom-2.5 flex items-center justify-between">
              <span className="text-[10.5px] font-medium text-stone-600">{signerLabel}</span>
              <AnimatePresence>
                {empty && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="font-mono text-[9.5px] text-stone-400"
                  >
                    Sign above the line
                  </motion.span>
                )}
              </AnimatePresence>
            </div>

            {/* Seal */}
            <AnimatePresence>
              {verified && (
                <motion.div
                  initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.9, rotate: -32, filter: "blur(6px)" }}
                  animate={{ opacity: 0.92, scale: 1, rotate: -12, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
                  transition={reduce ? { duration: 0.15 } : { type: "spring", stiffness: 380, damping: 18, mass: 0.9 }}
                  className="pointer-events-none absolute right-6 top-7 grid h-[86px] w-[86px] place-items-center rounded-full mix-blend-multiply"
                  style={{ color: "#047857" }}
                >
                  <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden="true">
                    <defs>
                      <path id="sig-seal-arc" d="M50,50 m-34,0 a34,34 0 1,1 68,0 a34,34 0 1,1 -68,0" />
                    </defs>
                    <circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" strokeWidth="2.5" />
                    <circle cx="50" cy="50" r="41" fill="none" stroke="currentColor" strokeWidth="0.8" />
                    <circle cx="50" cy="50" r="25" fill="none" stroke="currentColor" strokeWidth="0.8" />
                    <text fontSize="8.2" fontWeight="700" letterSpacing="2.4" fill="currentColor" fontFamily="ui-monospace, monospace">
                      <textPath href="#sig-seal-arc">VERIFIED · SIGNED · {documentRef} ·</textPath>
                    </text>
                  </svg>
                  <Check className="relative h-7 w-7" strokeWidth={3} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-1">
            {[
              { label: "Undo", icon: RotateCcw, onClick: handleUndo },
              { label: "Clear", icon: Trash2, onClick: handleClear },
            ].map((b) => (
              <motion.button
                key={b.label}
                type="button"
                disabled={empty}
                onClick={b.onClick}
                whileTap={reduce || empty ? undefined : { scale: 0.95 }}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[12px] font-medium text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-zinc-100 focus-visible:outline-2 focus-visible:outline-zinc-400 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <b.icon className="h-3.5 w-3.5" />
                {b.label}
              </motion.button>
            ))}
          </div>

          <motion.button
            type="button"
            layout
            disabled={empty}
            onClick={handleVerify}
            whileTap={reduce || empty ? undefined : { scale: 0.96 }}
            style={{ borderRadius: 999 }}
            className={cn(
              "inline-flex h-9 cursor-pointer items-center gap-1.5 px-4 text-[12.5px] font-semibold tracking-[-0.01em] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400 disabled:cursor-not-allowed disabled:opacity-40",
              verified
                ? "bg-emerald-500 text-emerald-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_8px_24px_-8px_rgba(16,185,129,0.6)]"
                : "bg-zinc-50 text-zinc-950 shadow-[inset_0_-1px_0_rgba(0,0,0,0.12),0_8px_24px_-10px_rgba(255,255,255,0.3)] hover:bg-white"
            )}
          >
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={verified ? "done" : "idle"}
                initial={{ opacity: 0, y: 8, filter: "blur(3px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -8, filter: "blur(3px)", transition: { duration: 0.1 } }}
                className="inline-flex items-center gap-1.5"
              >
                {verified ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
                {verified ? "Signed" : "Adopt & sign"}
              </motion.span>
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
    </MotionConfig>
  );
}
