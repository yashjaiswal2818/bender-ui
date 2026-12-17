"use client";

import React, { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion } from "motion/react";
import { Maximize2, Minus, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ImageViewerHandle {
  /** Zoom in one step around the middle */
  zoomIn: () => void;
  /** Zoom out one step around the middle */
  zoomOut: () => void;
  /** Back to the whole image in view */
  fit: () => void;
  /** One image pixel per screen pixel */
  actualSize: () => void;
  /** The image as drawn right now, in page coordinates */
  getImageRect: () => DOMRect | null;
}

export interface ImageViewerProps {
  /** The image */
  src: string;
  /** What the image shows. Also names the viewer for screen readers. */
  alt: string;
  /** Size of the image in CSS pixels, if you know it. Without it the size is read once the image loads. */
  width?: number;
  height?: number;
  /** Smallest zoom, as a multiple of the fitted size */
  minZoom?: number;
  /** Largest zoom, as a multiple of the fitted size (it always reaches at least 200% of the image's own size) */
  maxZoom?: number;
  /** What the mouse wheel does. `modifier` zooms with Ctrl or ⌘ held and with a trackpad pinch, and lets the page scroll otherwise. */
  wheel?: "always" | "modifier" | "off";
  /** How far a double click or double tap zooms, as a multiple of the fitted size */
  doubleTapZoom?: number;
  /** A small map of the whole image while zoomed in, that you can drag */
  minimap?: boolean;
  /** The zoom buttons */
  controls?: boolean;
  /** Draw single pixels as hard squares once zoomed far in. `auto` does that from 300% for bitmaps and never for SVG. */
  pixelated?: boolean | "auto";
  /** Called when the zoom changes. `scale` is 1 at one image pixel per screen pixel. */
  onZoomChange?: (zoom: { scale: number; fit: boolean }) => void;
  /** Called on a tap or click that lands outside the image */
  onBackgroundTap?: () => void;
  /** Called once the image is loaded and sized */
  onReady?: () => void;
  /** Called when the image cannot be loaded */
  onError?: () => void;
  /** Additional classes. Give the viewer a height. */
  className?: string;
  /** Ref to drive the viewer from your own buttons */
  ref?: React.Ref<ImageViewerHandle>;
}

// <core>
/** Where the image is: `k` screen pixels per image pixel, and the screen position of its top left corner */
interface View {
  k: number;
  x: number;
  y: number;
}
/** Sizes of the viewer (`cw`, `ch`) and of the image (`iw`, `ih`) */
interface Box {
  cw: number;
  ch: number;
  iw: number;
  ih: number;
}
interface Pt {
  x: number;
  y: number;
}

export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** The scale at which the whole image just fits */
export function fitScale(b: Box) {
  return b.cw > 0 && b.ch > 0 && b.iw > 0 && b.ih > 0 ? Math.min(b.cw / b.iw, b.ch / b.ih) : 1;
}

/** The whole image, centred */
export function fitView(b: Box): View {
  const k = fitScale(b);
  return { k, x: (b.cw - b.iw * k) / 2, y: (b.ch - b.ih * k) / 2 };
}

/** Keep the zoom in range, and the image from leaving a gap: when it is bigger than the viewer its edges stay at or past the viewer's edges, when it is smaller it is centred */
export function clampView(v: View, b: Box, minK: number, maxK: number): View {
  const k = clamp(v.k, minK, maxK);
  const w = b.iw * k;
  const h = b.ih * k;
  return { k, x: w <= b.cw ? (b.cw - w) / 2 : clamp(v.x, b.cw - w, 0), y: h <= b.ch ? (b.ch - h) / 2 : clamp(v.y, b.ch - h, 0) };
}

/** Change the zoom so that the image point under (px, py) stays under it */
export function zoomAt(v: View, nextK: number, px: number, py: number, b: Box, minK: number, maxK: number): View {
  const k = clamp(nextK, minK, maxK);
  const ix = (px - v.x) / v.k;
  const iy = (py - v.y) / v.k;
  return clampView({ k, x: px - ix * k, y: py - iy * k }, b, minK, maxK);
}

/** Two fingers: scale by how the distance between them changed and follow their middle, so the image points under the fingers stay under them */
export function pinchView(start: View, a0: Pt, b0: Pt, a1: Pt, b1: Pt, b: Box, minK: number, maxK: number): View {
  const d0 = Math.hypot(b0.x - a0.x, b0.y - a0.y) || 1;
  const d1 = Math.hypot(b1.x - a1.x, b1.y - a1.y) || 1;
  const k = clamp(start.k * (d1 / d0), minK, maxK);
  const m0 = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 };
  const m1 = { x: (a1.x + b1.x) / 2, y: (a1.y + b1.y) / 2 };
  const ix = (m0.x - start.x) / start.k;
  const iy = (m0.y - start.y) / start.k;
  return clampView({ k, x: m1.x - ix * k, y: m1.y - iy * k }, b, minK, maxK);
}

/** The part of the image in view, as fractions of the image (0 to 1) */
export function visibleFraction(v: View, b: Box) {
  const w = b.iw * v.k;
  const h = b.ih * v.k;
  const left = w <= b.cw ? 0 : clamp(-v.x / w, 0, 1);
  const top = h <= b.ch ? 0 : clamp(-v.y / h, 0, 1);
  return { left, top, width: Math.min(1, b.cw / w), height: Math.min(1, b.ch / h) };
}

/** Move the view so the image point at fractions (fx, fy) is in the middle of the viewer */
export function centerOn(v: View, fx: number, fy: number, b: Box, minK: number, maxK: number): View {
  return clampView({ k: v.k, x: b.cw / 2 - fx * b.iw * v.k, y: b.ch / 2 - fy * b.ih * v.k }, b, minK, maxK);
}

/** Is a point inside the drawn image */
export function insideImage(v: View, b: Box, p: Pt) {
  return p.x >= v.x && p.x <= v.x + b.iw * v.k && p.y >= v.y && p.y <= v.y + b.ih * v.k;
}

/** The rectangle the image fills in a viewport with padding, used to fly an image into place */
export function fitRect(iw: number, ih: number, vw: number, vh: number, pad: { t: number; r: number; b: number; l: number }) {
  const aw = Math.max(1, vw - pad.l - pad.r);
  const ah = Math.max(1, vh - pad.t - pad.b);
  const k = Math.min(aw / iw, ah / ih);
  const width = iw * k;
  const height = ih * k;
  return { left: pad.l + (aw - width) / 2, top: pad.t + (ah - height) / 2, width, height };
}
// </core>

const STEP = 1.5;
const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isSvg = (src: string) => /\.svg(\?|#|$)/i.test(src) || src.startsWith("data:image/svg");

type Gesture =
  | { kind: "pan"; id: number; p0: Pt; v0: View; t0: number; moved: number; last: Pt & { t: number }; vx: number; vy: number }
  | { kind: "pinch"; ids: [number, number]; a0: Pt; b0: Pt; v0: View };

export function ImageViewer({
  src,
  alt,
  width,
  height,
  minZoom = 1,
  maxZoom = 8,
  wheel = "modifier",
  doubleTapZoom = 2.5,
  minimap = true,
  controls = true,
  pixelated = "auto",
  onZoomChange,
  onBackgroundTap,
  onReady,
  onError,
  className,
  ref,
}: ImageViewerProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [box, setBox] = useState<Box>({ cw: 0, ch: 0, iw: width ?? 0, ih: height ?? 0 });
  const boxRef = useRef(box);
  boxRef.current = box;
  const [view, setViewState] = useState<View>({ k: 1, x: 0, y: 0 });
  const viewRef = useRef(view);
  const fitK = useRef(1);
  const readyRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [dragging, setDragging] = useState(false);
  const token = useRef(0);
  const raf = useRef(0);
  const pointers = useRef(new Map<number, Pt>());
  const gesture = useRef<Gesture | null>(null);
  const lastTap = useRef<{ t: number; x: number; y: number } | null>(null);
  const lastK = useRef(0);

  const latest = useRef({ minZoom, maxZoom, wheel, doubleTapZoom, onZoomChange, onBackgroundTap, onReady, onError });
  latest.current = { minZoom, maxZoom, wheel, doubleTapZoom, onZoomChange, onBackgroundTap, onReady, onError };

  const limits = () => {
    const fk = fitScale(boxRef.current);
    return { minK: fk * latest.current.minZoom, maxK: Math.max(fk * latest.current.maxZoom, 2) };
  };

  const apply = useCallback((v: View) => {
    viewRef.current = v;
    setViewState(v);
    if (Math.abs(v.k - lastK.current) > 1e-9) {
      lastK.current = v.k;
      latest.current.onZoomChange?.({ scale: v.k, fit: Math.abs(v.k - fitK.current) <= fitK.current * 0.002 });
    }
  }, []);

  const stop = useCallback(() => {
    token.current++;
    cancelAnimationFrame(raf.current);
  }, []);

  /** Move to whatever `make(e)` returns as e goes from 0 to 1 */
  const tween = useCallback(
    (make: (e: number) => View, ms = 240) => {
      stop();
      if (ms <= 0 || reduced()) return apply(make(1));
      const tok = token.current;
      const t0 = performance.now();
      const step = (now: number) => {
        if (tok !== token.current) return;
        const p = Math.min(1, (now - t0) / ms);
        apply(make(1 - Math.pow(1 - p, 3)));
        if (p < 1) raf.current = requestAnimationFrame(step);
      };
      raf.current = requestAnimationFrame(step);
    },
    [apply, stop],
  );

  const zoomTo = useCallback(
    (nextK: number, px?: number, py?: number) => {
      const b = boxRef.current;
      const { minK, maxK } = limits();
      const from = viewRef.current;
      const x = px ?? b.cw / 2;
      const y = py ?? b.ch / 2;
      const target = clamp(nextK, minK, maxK);
      tween((e) => zoomAt(from, from.k * Math.pow(target / from.k, e), x, y, b, minK, maxK));
    },
    [tween],
  );

  const fit = useCallback(() => {
    const from = viewRef.current;
    const to = fitView(boxRef.current);
    tween((e) => ({ k: from.k * Math.pow(to.k / from.k, e), x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e }));
  }, [tween]);

  useImperativeHandle(
    ref,
    () => ({
      zoomIn: () => zoomTo(viewRef.current.k * STEP),
      zoomOut: () => zoomTo(viewRef.current.k / STEP),
      fit,
      actualSize: () => zoomTo(1),
      getImageRect: () => imgRef.current?.getBoundingClientRect() ?? null,
    }),
    [zoomTo, fit],
  );

  // size of the viewer
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const read = () => setBox((b) => (b.cw === el.clientWidth && b.ch === el.clientHeight ? b : { ...b, cw: el.clientWidth, ch: el.clientHeight }));
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // a new image starts over
  useLayoutEffect(() => {
    stop();
    readyRef.current = false;
    setReady(false);
    setBox((b) => ({ ...b, iw: width ?? 0, ih: height ?? 0 }));
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth) setBox((b) => ({ ...b, iw: width ?? img.naturalWidth, ih: height ?? img.naturalHeight }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src, width, height]);

  // keep the picture where it was when the viewer or the image changes size
  useLayoutEffect(() => {
    if (!box.cw || !box.ch || !box.iw || !box.ih) return;
    const fk = fitScale(box);
    const prev = fitK.current;
    fitK.current = fk;
    const v = viewRef.current;
    const wasFit = !readyRef.current || Math.abs(v.k - prev) <= prev * 0.002;
    apply(wasFit ? fitView(box) : clampView(v, box, fk * minZoom, Math.max(fk * maxZoom, 2)));
    if (!readyRef.current) {
      readyRef.current = true;
      setReady(true);
      latest.current.onReady?.();
    }
  }, [box.cw, box.ch, box.iw, box.ih, minZoom, maxZoom, apply]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => stop(), [stop]);

  const rel = (e: { clientX: number; clientY: number }): Pt => {
    const r = rootRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  // wheel and trackpad pinch. It has to be a real listener: React's wheel handlers cannot stop the page scrolling.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const mode = latest.current.wheel;
      if (mode === "off") return;
      const zoomKey = e.ctrlKey || e.metaKey;
      const b = boxRef.current;
      const v = viewRef.current;
      const { minK, maxK } = limits();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      if (mode === "always" || zoomKey) {
        e.preventDefault();
        stop();
        const p = rel(e);
        apply(zoomAt(v, v.k * Math.exp(-e.deltaY * unit * (e.ctrlKey ? 0.01 : 0.002)), p.x, p.y, b, minK, maxK));
      } else if (v.k > fitK.current * 1.001) {
        // zoomed in: scrolling moves around the image. At the fitted size the page scrolls as usual.
        e.preventDefault();
        stop();
        apply(clampView({ ...v, x: v.x - e.deltaX * unit, y: v.y - e.deltaY * unit }, b, minK, maxK));
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [apply, stop]); // eslint-disable-line react-hooks/exhaustive-deps

  const glide = (vx: number, vy: number) => {
    stop();
    const tok = token.current;
    let last = performance.now();
    const step = (now: number) => {
      if (tok !== token.current) return;
      const dt = Math.min(48, now - last);
      last = now;
      const f = Math.exp(-dt / 325);
      vx *= f;
      vy *= f;
      const { minK, maxK } = limits();
      const v = viewRef.current;
      const next = clampView({ ...v, x: v.x + vx * dt, y: v.y + vy * dt }, boxRef.current, minK, maxK);
      if (next.x === v.x) vx = 0;
      if (next.y === v.y) vy = 0;
      apply(next);
      if (Math.hypot(vx, vy) > 0.02) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };

  const begin = () => {
    const ids = [...pointers.current.keys()];
    const v0 = { ...viewRef.current };
    if (ids.length >= 2) {
      gesture.current = { kind: "pinch", ids: [ids[0], ids[1]], a0: pointers.current.get(ids[0])!, b0: pointers.current.get(ids[1])!, v0 };
    } else if (ids.length === 1) {
      const p = pointers.current.get(ids[0])!;
      gesture.current = { kind: "pan", id: ids[0], p0: p, v0, t0: performance.now(), moved: 0, last: { ...p, t: performance.now() }, vx: 0, vy: 0 };
    } else gesture.current = null;
  };

  const onTap = (p: Pt) => {
    const b = boxRef.current;
    const v = viewRef.current;
    if (!insideImage(v, b, p)) {
      lastTap.current = null;
      latest.current.onBackgroundTap?.();
      return;
    }
    const now = performance.now();
    const prev = lastTap.current;
    if (prev && now - prev.t < 320 && Math.hypot(p.x - prev.x, p.y - prev.y) < 28) {
      lastTap.current = null;
      if (v.k > fitK.current * 1.05) fit();
      else zoomTo(fitK.current * latest.current.doubleTapZoom, p.x, p.y);
    } else lastTap.current = { t: now, x: p.x, y: p.y };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    stop();
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, rel(e));
    begin();
    setDragging(true);
    rootRef.current?.focus({ preventScroll: true });
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    const p = rel(e);
    pointers.current.set(e.pointerId, p);
    const g = gesture.current;
    if (!g) return;
    const { minK, maxK } = limits();
    const b = boxRef.current;
    if (g.kind === "pinch") {
      const a1 = pointers.current.get(g.ids[0]);
      const b1 = pointers.current.get(g.ids[1]);
      if (a1 && b1) apply(pinchView(g.v0, g.a0, g.b0, a1, b1, b, minK, maxK));
    } else if (g.id === e.pointerId) {
      const now = performance.now();
      const dt = now - g.last.t;
      if (dt > 0) {
        g.vx = 0.6 * ((p.x - g.last.x) / dt) + 0.4 * g.vx;
        g.vy = 0.6 * ((p.y - g.last.y) / dt) + 0.4 * g.vy;
      }
      g.last = { ...p, t: now };
      g.moved = Math.max(g.moved, Math.hypot(p.x - g.p0.x, p.y - g.p0.y));
      apply(clampView({ k: g.v0.k, x: g.v0.x + p.x - g.p0.x, y: g.v0.y + p.y - g.p0.y }, b, minK, maxK));
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    const p = rel(e);
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (g?.kind === "pan" && g.id === e.pointerId) {
      const quick = performance.now() - g.t0 < 350;
      if (e.type === "pointerup" && g.moved < 6 && quick) onTap(p);
      else if (e.type === "pointerup" && !reduced() && Math.hypot(g.vx, g.vy) > 0.05 && performance.now() - g.last.t < 80) glide(g.vx, g.vy);
    }
    begin();
    if (!pointers.current.size) setDragging(false);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const b = boxRef.current;
    const v = viewRef.current;
    const zoomed = v.k > fitK.current * 1.001;
    const pan = (dx: number, dy: number) => {
      e.preventDefault();
      if (!zoomed) return;
      stop();
      const { minK, maxK } = limits();
      apply(clampView({ ...v, x: v.x + dx, y: v.y + dy }, b, minK, maxK));
    };
    const s = e.shiftKey ? 240 : 80;
    switch (e.key) {
      case "+":
      case "=":
        e.preventDefault();
        return zoomTo(v.k * STEP);
      case "-":
      case "_":
        e.preventDefault();
        return zoomTo(v.k / STEP);
      case "0":
        e.preventDefault();
        return fit();
      case "1":
        e.preventDefault();
        return zoomTo(1);
      case "ArrowLeft":
        return pan(s, 0);
      case "ArrowRight":
        return pan(-s, 0);
      case "ArrowUp":
        return pan(0, s);
      case "ArrowDown":
        return pan(0, -s);
    }
  };

  const { minK, maxK } = limits();
  const zoomed = view.k > fitK.current * 1.001;
  const pix = pixelated === true || (pixelated === "auto" && view.k >= 3 && !isSvg(src));
  const mini = (() => {
    const s = Math.min(120 / (box.iw || 1), 90 / (box.ih || 1));
    return { w: Math.max(1, Math.round((box.iw || 1) * s)), h: Math.max(1, Math.round((box.ih || 1) * s)) };
  })();
  const vis = visibleFraction(view, box);
  const percent = Math.round(view.k * 100);

  const miniMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    stop();
    const { minK: lo, maxK: hi } = limits();
    apply(
      centerOn(viewRef.current, clamp((e.clientX - r.left) / r.width, 0, 1), clamp((e.clientY - r.top) / r.height, 0, 1), boxRef.current, lo, hi),
    );
  };

  return (
    <div
      ref={rootRef}
      role="group"
      aria-roledescription="image viewer"
      aria-label={alt}
      tabIndex={0}
      onKeyDown={onKeyDown}
      className={cn(
        "relative isolate select-none overflow-hidden bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-400/70",
        className,
      )}
    >
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        data-vw-surface
        className={cn("absolute inset-0 touch-none", zoomed ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in")}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          draggable={false}
          onLoad={(e) => {
            const img = e.currentTarget;
            setBox((b) => ({ ...b, iw: width ?? (img.naturalWidth || 300), ih: height ?? (img.naturalHeight || 150) }));
          }}
          onError={() => latest.current.onError?.()}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: box.iw || undefined,
            height: box.ih || undefined,
            maxWidth: "none",
            transformOrigin: "0 0",
            transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.k})`,
            imageRendering: pix ? "pixelated" : "auto",
            willChange: "transform",
            opacity: ready ? 1 : 0,
          }}
          className="max-w-none transition-opacity duration-200 motion-reduce:transition-none"
        />
      </div>

      {minimap && zoomed && ready ? (
        <div
          data-vw-minimap
          role="presentation"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            miniMove(e);
          }}
          onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && miniMove(e)}
          style={{ width: mini.w, height: mini.h }}
          className="absolute bottom-14 right-3 z-10 cursor-pointer touch-none overflow-hidden rounded-lg bg-black/50 shadow-lg shadow-black/40 ring-1 ring-white/25"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" draggable={false} className="pointer-events-none h-full w-full object-fill opacity-90" />
          <div
            className="pointer-events-none absolute rounded-[3px] border border-white shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]"
            style={{ left: `${vis.left * 100}%`, top: `${vis.top * 100}%`, width: `${vis.width * 100}%`, height: `${vis.height * 100}%` }}
          />
        </div>
      ) : null}

      {controls ? (
        <div
          role="toolbar"
          aria-label="Zoom controls"
          className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 items-center gap-0.5 rounded-full bg-black/65 p-1 text-white shadow-lg shadow-black/30 ring-1 ring-white/10 backdrop-blur-md"
        >
          <ToolButton label="Zoom out" disabled={view.k <= minK * 1.001} onClick={() => zoomTo(viewRef.current.k / STEP)}>
            <Minus className="h-4 w-4" aria-hidden />
          </ToolButton>
          <span data-vw-percent className="min-w-[3.3rem] select-none text-center font-mono text-[12px] tabular-nums text-white/90">
            {percent}%
          </span>
          <ToolButton label="Zoom in" disabled={view.k >= maxK * 0.999} onClick={() => zoomTo(viewRef.current.k * STEP)}>
            <Plus className="h-4 w-4" aria-hidden />
          </ToolButton>
          <span aria-hidden className="mx-0.5 h-4 w-px bg-white/20" />
          <ToolButton label="Fit to view" onClick={fit}>
            <Maximize2 className="h-4 w-4" aria-hidden />
          </ToolButton>
          <ToolButton label="Actual size" onClick={() => zoomTo(1)}>
            <span className="font-mono text-[11px] font-semibold">1:1</span>
          </ToolButton>
        </div>
      ) : null}
      <span className="sr-only" aria-live="polite">
        {ready ? `Zoom ${percent} percent` : ""}
      </span>
    </div>
  );
}

function ToolButton({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-8 min-w-8 items-center justify-center rounded-full px-1.5 text-white/90 outline-none transition-colors hover:bg-white/15 hover:text-white focus-visible:ring-2 focus-visible:ring-white/80 disabled:opacity-35 disabled:hover:bg-transparent"
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------------------------------------ */

export interface ZoomImageProps {
  /** The image shown in the page */
  src: string;
  /** What the image shows */
  alt: string;
  /** A sharper version to open, when `src` is a small thumbnail of it */
  fullSrc?: string;
  /** Size of the full image in CSS pixels. It lets the zoom fly to exactly the right shape before the full image has loaded. */
  width?: number;
  height?: number;
  /** Text under the image while it is open */
  caption?: React.ReactNode;
  /** Classes for the thumbnail button. Give it a size. */
  className?: string;
  /** Classes for the thumbnail image */
  imageClassName?: string;
}

const PAD = { t: 64, r: 24, b: 72, l: 24 };
type Rect = { left: number; top: number; width: number; height: number };
const rectOf = (r: DOMRect): Rect => ({ left: r.left, top: r.top, width: r.width, height: r.height });

/** An image that opens a full-screen viewer: it lifts out of the page, can be zoomed and moved around, and settles back when closed */
export function ZoomImage({ src, alt, fullSrc, width, height, caption, className, imageClassName }: ZoomImageProps) {
  const [open, setOpen] = useState(false);
  const [instant, setInstant] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [start, setStart] = useState<{ rect: Rect; w: number; h: number } | null>(null);

  const openIt = () => {
    const btn = btnRef.current;
    const img = imgRef.current;
    if (!btn) return;
    setStart({ rect: rectOf(btn.getBoundingClientRect()), w: width ?? (img?.naturalWidth || 4), h: height ?? (img?.naturalHeight || 3) });
    setInstant(reduced());
    setOpen(true);
  };

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        aria-haspopup="dialog"
        aria-label={alt}
        onClick={openIt}
        className={cn(
          "group relative block cursor-zoom-in overflow-hidden rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/80 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent",
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          draggable={false}
          className={cn("block h-full w-full object-cover", imageClassName)}
          style={{ visibility: open ? "hidden" : undefined }}
        />
        <span
          aria-hidden
          className="pointer-events-none absolute right-2 top-2 rounded-full bg-black/55 p-1.5 text-white opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 motion-reduce:transition-none"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </span>
      </button>
      {open && start
        ? createPortal(
            <Lightbox
              src={src}
              fullSrc={fullSrc ?? src}
              alt={alt}
              caption={caption}
              iw={start.w}
              ih={start.h}
              from={start.rect}
              thumb={() => (btnRef.current ? rectOf(btnRef.current.getBoundingClientRect()) : start.rect)}
              instant={instant}
              onClosed={() => {
                setOpen(false);
                btnRef.current?.focus({ preventScroll: true });
              }}
            />,
            document.body,
          )
        : null}
    </>
  );
}

function Lightbox({
  src,
  fullSrc,
  alt,
  caption,
  iw,
  ih,
  from,
  thumb,
  instant,
  onClosed,
}: {
  src: string;
  fullSrc: string;
  alt: string;
  caption?: React.ReactNode;
  iw: number;
  ih: number;
  from: Rect;
  thumb: () => Rect;
  instant: boolean;
  onClosed: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const viewer = useRef<ImageViewerHandle>(null);
  const [mode, setMode] = useState<"opening" | "open" | "closing">("opening");
  const [viewerReady, setViewerReady] = useState(false);
  const [flightDone, setFlightDone] = useState(instant);
  const [fly, setFly] = useState<{ from: Rect; to: Rect; key: number } | null>(() =>
    instant ? null : { from, to: fitRect(iw, ih, window.innerWidth, window.innerHeight, PAD), key: 0 },
  );
  const [showViewer, setShowViewer] = useState(false);
  const closing = useRef(false);

  // the page behind stays put while this is open
  useEffect(() => {
    const body = document.body;
    const prev = { overflow: body.style.overflow, padding: body.style.paddingRight };
    const bar = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (bar > 0) body.style.paddingRight = `${bar}px`;
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      body.style.overflow = prev.overflow;
      body.style.paddingRight = prev.padding;
    };
  }, []);

  useEffect(() => {
    if (mode === "opening" && flightDone && viewerReady) {
      setShowViewer(true);
      setFly(null);
      setMode("open");
    }
  }, [mode, flightDone, viewerReady]);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    const v = viewer.current;
    const cur = v?.getImageRect();
    if (instant || !v || !cur || !showViewer) return onClosed();
    const home = fitRect(iw, ih, window.innerWidth, window.innerHeight, PAD);
    const flyHome = () => {
      const r = v.getImageRect();
      if (!r) return onClosed();
      setMode("closing");
      setShowViewer(false);
      setFly({ from: rectOf(r), to: thumb(), key: 1 });
    };
    // zoomed in or moved off to a side: settle back to the whole photo first, so it flies home from a sensible place
    if (Math.abs(cur.width - home.width) > 2 || Math.abs(cur.left - home.left) > 2 || Math.abs(cur.top - home.top) > 2) {
      v.fit();
      window.setTimeout(flyHome, 280);
    } else flyHome();
  }, [instant, onClosed, showViewer, thumb, iw, ih]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        close();
      } else if (e.key === "Tab" && dialogRef.current) {
        const items = [...dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), [tabindex='0']")];
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        const active = document.activeElement;
        if (e.shiftKey && (active === first || active === dialogRef.current)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close]);

  return (
    <div ref={dialogRef} role="dialog" aria-modal="true" aria-label={alt} tabIndex={-1} className="fixed inset-0 z-[100] outline-none">
      <motion.div
        aria-hidden
        onClick={close}
        className="absolute inset-0 bg-black/85 backdrop-blur-sm"
        initial={{ opacity: instant ? 1 : 0 }}
        animate={{ opacity: mode === "closing" ? 0 : 1 }}
        transition={{ duration: instant ? 0 : 0.3, ease: "easeOut" }}
      />
      <div className="absolute" style={{ top: PAD.t, right: PAD.r, bottom: PAD.b, left: PAD.l, visibility: showViewer ? "visible" : "hidden" }}>
        <ImageViewer
          ref={viewer}
          src={fullSrc}
          alt={alt}
          width={iw}
          height={ih}
          wheel="always"
          className="h-full w-full"
          onReady={() => setViewerReady(true)}
          onError={() => setViewerReady(true)}
          onBackgroundTap={close}
        />
      </div>
      {fly ? (
        <motion.div
          key={fly.key}
          style={{ position: "fixed", overflow: "hidden", pointerEvents: "none" }}
          initial={{ ...fly.from, borderRadius: fly.key === 0 ? 12 : 0 }}
          animate={{ ...fly.to, borderRadius: fly.key === 0 ? 0 : 12 }}
          transition={{ type: "spring", stiffness: 300, damping: 34, mass: 0.9 }}
          onAnimationComplete={() => (fly.key === 1 ? onClosed() : setFlightDone(true))}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt="" draggable={false} className="h-full w-full object-cover" />
        </motion.div>
      ) : null}
      <button
        type="button"
        aria-label="Close"
        onClick={close}
        className="absolute right-4 top-4 z-20 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white outline-none ring-1 ring-white/15 backdrop-blur transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-white/80"
      >
        <X className="h-5 w-5" aria-hidden />
      </button>
      {caption ? (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center px-6 pb-5 text-center text-[13px] text-white/80"
          style={{ opacity: showViewer ? 1 : 0 }}
        >
          {caption}
        </div>
      ) : null}
    </div>
  );
}
