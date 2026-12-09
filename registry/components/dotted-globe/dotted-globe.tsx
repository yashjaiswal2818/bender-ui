"use client";

import React, { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export interface GlobeMarker {
  /** Latitude in degrees */
  lat: number;
  /** Longitude in degrees */
  lng: number;
  /** Short label drawn next to the marker */
  label?: string;
}

export interface GlobeArc {
  /** Start as [lat, lng] */
  from: [number, number];
  /** End as [lat, lng] */
  to: [number, number];
}

export interface DottedGlobeProps {
  /** Pulsing points on the surface */
  markers?: GlobeMarker[];
  /** Great-circle arcs with a travelling light */
  arcs?: GlobeArc[];
  /** Turn the globe to face this [lat, lng] */
  focus?: [number, number] | null;
  /** Degrees per second when idle. 0 to stop. */
  autoRotate?: number;
  /** Number of sample points on the sphere (more = denser land) */
  density?: number;
  /** Marker and arc colour as a 6-digit hex. Land dots use the CSS text colour. */
  accent?: string;
  /** Accessible description */
  label?: string;
  /** Additional classes (set the text colour to tint the land) */
  className?: string;
}

// Natural Earth 1:110m land (public domain), rasterised to 2° cells: 180 × 90 bits, row 0 at 90°N.
const LAND =
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf4AP/AAAAAAAAAAAAAAAAAAAAAAAAX/z///+AAAAAAAABAAAAAAAAAAAAAYd8P///wAA+AAAAAA8AAAAAAAAAAAwAnw////4AAIAAAAAAGAAAAAAAAAAADivwAf//wAAAAADAAf/wAHYAAAAAADoi3sAP//gAAAAAMAD///sAAAAgBgACfwz/AD/+gAAAwAEHf///+/8gBAP/7/nJdjwD/+AAAH/AA7f///////f4P//////h8H/gAAAf/6//f////////Mf/////9H4D8AeAA+ev///////////AP/////4A0B4AAAD5/////////////Af3////gHgA4AAAH5///////////LwAHgH///gHkAAAAAH4/////////+CIAABAB///4D+AAAAGCx/////////4A8AAIAAf///n/gAAAOCD/////////wA4AAAAAf///n/wAAAbP///////////AgAAAAAP/////wAAADf//////////9AAAAAAAF////0YAAAB///////////9AAAAAAAD////8EAAAB///////////5AAAAAAAD////2AAAAB/f5f///////wAAAAAAAD////gAAAAfxnwP///////jAAAAAAAD////AAAAAPCb3///////+CAAAAAAAD///8AAAAAfALf//////+ECAAAAAAAB///8AAAAAGHQP///////mMAAAAAAAA///8AAAAAH+Ai///////E8AAAAAAAAf//wAAAAAP/AA///////BgAAAAAAAAP//gAAAAAf/73///////gAAAAAAAAAD/AQAAAAAf////f/////gAAAAAAAAAF+AQAAAAB///+/n/////AAAAAAAAAAC+AAAAAAB///+f0H////AAAAAAAAAAAeAwAAAAD////f/B///8gAAAAAAAAAAeGEAAAAH////v+B/z/AAAAAAAAAAAAPMAgAAAD////n+A/B+gAAAAAAAAAAAD8AAAAAD////n4AeB/AgAAAAAAAAAAAPAAAAAH////3gAcAfAgAAAAAAAAAAADAAAAAD////6AAcAfggAAAAAAAAAAABDwAAAD////8wAMATAIAAAAAAAAAAAAr/AAAB/////gAKASAAAAAAAAAAAAAAH/gAAA/////gACAAAIAAAAAAAAAAAAH/8AAAaH///AAAAsGAAAAAAAAAAAAAH/+AAAAB//+AAAAUOAAAAAAAAAAAAAP/+AAAAB//8AAAAYegAAAAAAAAAAAAP//gAAAD//4AAAAMeBgAAAAAAAAAAAP//8AAAB//wAAAAGdiuAAAAAAAAAAAf///AAAA//wAAAACAQHgAAAAAAAAAAP///gAAA//wAAAABwAHwgAAAAAAAAAH///AAAA//wAAAAACIDQIAAAAAAAAAH//+AAAAf/wAAAAAAAAAAAAAAAAAAAD//+AAAA//wgAAAAABxAAAAAAAAAAAD//+AAAA//wgAAAAAPxgBAAAAAAAAAA//8AAAA//jgAAAAAf5gAAAAAAAAAAAf/8AAAA//DgAAAAAf/gAAAAAAAAAAAf/8AAAAf/DAAAAAD//4CAAAAAAAAAAf/wAAAAf/DAAAAAH//4AAAAAAAAAAAf/AAAAAf+CAAAAAH//8AAAAAAAAAAAf/AAAAAP8AAAAAAH//+AAAAAAAAAAA/+AAAAAP8AAAAAAH//+AAAAAAAAAAA/+AAAAAH4AAAAAAD//+AAAAAAAAAAA/8AAAAAHwAAAAAADwf8AAAAAAAAAAA/gAAAAAAAAAAAAACAH4AIAAAAAAAAB/wAAAAAAAAAAAAAAAD4AEAAAAAAAAB+AAAAAAAAAAAAAAAAAAAGAAAAAAAAB6AAAAAAAAAAAAAAAAAwAMAAAAAAAAA8AAAAAAAAAAAAAAAAAQAYAAAAAAAAB4AAAAAAAAAAAAAAAAAAAwAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAAAADwAAAAAAAAAACAAAAAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAeAAIP+f/gAAAAAAAAAAAMAAAAAAABP/+H//////AAAAAAAAAAA+AAAAAf////8////////AAAAAAAOEAPAAAB///////////////gAAAP//T//8AAAH//////////////+AAAH/////4AAAH///////////////8AAE//////4ABw////////////////8AAAD//////gCA////////////////wAAAf/////////////////////////+A/4A///////////////////////////////////////////////////////////////////////////////////////";

let landBits: Uint8Array | null = null;
function isLand(lat: number, lng: number) {
  if (!landBits) {
    const bin = atob(LAND);
    landBits = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) landBits[i] = bin.charCodeAt(i);
  }
  const r = Math.min(89, Math.max(0, Math.floor((90 - lat) / 2)));
  const c = Math.min(179, Math.max(0, Math.floor((lng + 180) / 2)));
  const i = r * 180 + c;
  return (landBits[i >> 3] >> (7 - (i & 7))) & 1;
}

const RAD = Math.PI / 180;
type V3 = [number, number, number];

function toVec(lat: number, lng: number): V3 {
  const la = lat * RAD;
  const lo = lng * RAD;
  return [Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)];
}

function rotate([x, y, z]: V3, yaw: number, pitch: number): V3 {
  // Spin around the polar axis, then tip toward the viewer.
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const x1 = x * cy + z * sy;
  const z1 = -x * sy + z * cy;
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  return [x1, y * cp - z1 * sp, y * sp + z1 * cp];
}

function slerp(a: V3, b: V3, t: number): V3 {
  const d = Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
  const w = Math.acos(d);
  if (w < 1e-4) return a;
  const s = Math.sin(w);
  const k1 = Math.sin((1 - t) * w) / s;
  const k2 = Math.sin(t * w) / s;
  return [a[0] * k1 + b[0] * k2, a[1] * k1 + b[1] * k2, a[2] * k1 + b[2] * k2];
}

export function DottedGlobe({
  markers = [],
  arcs = [],
  focus = null,
  autoRotate = 6,
  density = 9000,
  accent = "#fbbf24",
  label = "Globe",
  className,
}: DottedGlobeProps) {
  const reduce = Boolean(useReducedMotion());
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const props = useRef({ markers, arcs, focus, autoRotate, accent, reduce });
  props.current = { markers, arcs, focus, autoRotate, accent, reduce };
  const view = useRef({ yaw: -0.3, pitch: 0.32, vYaw: 0, vPitch: 0, dragging: false, lastFocus: "" as string, idleAt: 0 });

  useEffect(() => {
    const canvas = canvasRef.current!;
    const wrap = wrapRef.current!;
    const ctx = canvas.getContext("2d")!;

    // Evenly spread points (Fibonacci sphere), keep the ones on land.
    const pts: V3[] = [];
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < density; i++) {
      const y = 1 - (i / (density - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const th = golden * i;
      const v: V3 = [Math.cos(th) * r, y, Math.sin(th) * r];
      const lat = Math.asin(y) / RAD;
      const lng = Math.atan2(v[0], v[2]) / RAD;
      if (lat > -62 && isLand(lat, lng)) pts.push(v);
    }

    let w = 0, dpr = 1, ink = "rgba(161,161,170,1)", frame = 0, raf = 0, visible = true, last = performance.now();
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = wrap.clientWidth;
      canvas.width = w * dpr;
      canvas.height = w * dpr;
      canvas.style.width = canvas.style.height = w + "px";
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) {
        last = performance.now();
        raf = requestAnimationFrame(draw);
      }
    });
    io.observe(wrap);

    function draw(now: number) {
      if (!visible) return;
      const p = props.current;
      const v = view.current;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (frame++ % 30 === 0) ink = getComputedStyle(wrap).color;

      // Motion: focus target > inertia > idle spin.
      const fKey = p.focus ? p.focus.join(",") : "";
      if (fKey !== v.lastFocus) {
        v.lastFocus = fKey;
        if (p.focus) v.idleAt = now + 4000;
      }
      if (!v.dragging) {
        if (p.focus && now < v.idleAt) {
          const ty = -p.focus[1] * RAD;
          const tp = Math.min(0.9, Math.max(-0.9, p.focus[0] * RAD * 0.85));
          let dy = ty - v.yaw;
          dy = Math.atan2(Math.sin(dy), Math.cos(dy));
          const k = p.reduce ? 1 : 1 - Math.exp(-dt * 4.5);
          v.yaw += dy * k;
          v.pitch += (tp - v.pitch) * k;
          v.vYaw = 0;
        } else {
          v.yaw += v.vYaw * dt;
          v.pitch = Math.min(1.1, Math.max(-1.1, v.pitch + v.vPitch * dt));
          v.vYaw *= Math.exp(-dt * 2.2);
          v.vPitch *= Math.exp(-dt * 3);
          if (!p.reduce && Math.abs(v.vYaw) < 0.2) v.yaw -= (p.autoRotate * RAD) * dt;
          v.pitch += (0.32 - v.pitch) * (1 - Math.exp(-dt * 0.6)) * (Math.abs(v.vPitch) < 0.1 ? 1 : 0);
        }
      }

      const R = (w / 2) * 0.8;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, w);

      // Body: faint disc + rim light
      const g = ctx.createRadialGradient(w / 2 - R * 0.35, w / 2 - R * 0.4, R * 0.1, w / 2, w / 2, R);
      g.addColorStop(0, "rgba(255,255,255,0.06)");
      g.addColorStop(1, "rgba(255,255,255,0.01)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(w / 2, w / 2, R, 0, Math.PI * 2);
      ctx.fill();
      const rim = ctx.createRadialGradient(w / 2, w / 2, R * 0.96, w / 2, w / 2, R * 1.06);
      rim.addColorStop(0, "rgba(255,255,255,0)");
      rim.addColorStop(0.45, "rgba(255,255,255,0.07)");
      rim.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.arc(w / 2, w / 2, R * 1.08, 0, Math.PI * 2);
      ctx.fill();

      // Land dots, fading toward the limb
      ctx.fillStyle = ink;
      const dot = Math.max(0.8, R / 170);
      for (const pt of pts) {
        const [x, y, z] = rotate(pt, v.yaw, v.pitch);
        if (z <= 0) continue;
        ctx.globalAlpha = 0.18 + z * 0.82;
        ctx.fillRect(w / 2 + x * R - dot / 2, w / 2 - y * R - dot / 2, dot, dot);
      }
      ctx.globalAlpha = 1;

      // Arcs
      const t = now / 1000;
      p.arcs.forEach((a, i) => {
        const A = toVec(a.from[0], a.from[1]);
        const B = toVec(a.to[0], a.to[1]);
        const d = Math.acos(Math.min(1, Math.max(-1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])));
        const lift = 0.04 + d * 0.07;
        const N = 48;
        const proj: { x: number; y: number; z: number }[] = [];
        for (let s = 0; s <= N; s++) {
          const u = s / N;
          const q = slerp(A, B, u);
          const h = 1 + lift * Math.sin(Math.PI * u);
          const [x, y, z] = rotate([q[0] * h, q[1] * h, q[2] * h], v.yaw, v.pitch);
          // Behind the globe only when hidden by the disc
          const hidden = z < 0 && x * x + y * y < 1;
          proj.push({ x: w / 2 + x * R, y: w / 2 - y * R, z: hidden ? -1 : 1 });
        }
        ctx.lineWidth = 1;
        ctx.strokeStyle = p.accent + "40";
        ctx.beginPath();
        let pen = false;
        for (const q of proj) {
          if (q.z < 0) { pen = false; continue; }
          if (!pen) { ctx.moveTo(q.x, q.y); pen = true; } else ctx.lineTo(q.x, q.y);
        }
        ctx.stroke();
        if (!p.reduce) {
          // Travelling light
          const head = ((t * 0.45 + i * 0.37) % 1.4) / 1.2;
          ctx.lineWidth = 2;
          ctx.lineCap = "round";
          for (let s = 1; s <= N; s++) {
            const u = s / N;
            const k = 1 - Math.abs(u - head) / 0.12;
            if (k <= 0 || proj[s].z < 0 || proj[s - 1].z < 0) continue;
            ctx.strokeStyle = p.accent;
            ctx.globalAlpha = k;
            ctx.beginPath();
            ctx.moveTo(proj[s - 1].x, proj[s - 1].y);
            ctx.lineTo(proj[s].x, proj[s].y);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
      });

      // Markers
      ctx.font = "600 11px ui-sans-serif, system-ui, sans-serif";
      p.markers.forEach((m, i) => {
        const [x, y, z] = rotate(toVec(m.lat, m.lng), v.yaw, v.pitch);
        if (z <= 0.05) return;
        const px = w / 2 + x * R, py = w / 2 - y * R;
        const fade = Math.min(1, (z - 0.05) * 4);
        if (!p.reduce) {
          const ph = ((t * 0.7 + i * 0.29) % 1);
          ctx.globalAlpha = (1 - ph) * 0.7 * fade;
          ctx.strokeStyle = p.accent;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(px, py, 3 + ph * 12, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.globalAlpha = fade;
        ctx.fillStyle = p.accent;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
        if (m.label) {
          const tw = ctx.measureText(m.label).width;
          ctx.fillStyle = "rgba(9,9,11,0.82)";
          ctx.beginPath();
          ctx.roundRect(px + 8, py - 9, tw + 12, 18, 9);
          ctx.fill();
          ctx.fillStyle = "rgba(250,250,250,0.95)";
          ctx.fillText(m.label, px + 14, py + 4);
        }
        ctx.globalAlpha = 1;
      });

      raf = requestAnimationFrame(draw);
    }
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [density]);

  // Drag to spin, with inertia on release.
  const drag = useRef<{ x: number; y: number; t: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    view.current.dragging = true;
    view.current.idleAt = 0;
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const v = view.current;
    const size = wrapRef.current?.clientWidth ?? 400;
    const now = performance.now();
    const dx = ((e.clientX - d.x) / size) * Math.PI;
    const dy = ((e.clientY - d.y) / size) * Math.PI;
    const dt = Math.max(1, now - d.t) / 1000;
    v.yaw += dx;
    v.pitch = Math.min(1.1, Math.max(-1.1, v.pitch + dy));
    v.vYaw = dx / dt;
    v.vPitch = dy / dt;
    drag.current = { x: e.clientX, y: e.clientY, t: now };
  };
  const onPointerUp = () => {
    if (drag.current && performance.now() - drag.current.t > 80) {
      view.current.vYaw = 0;
      view.current.vPitch = 0;
    }
    drag.current = null;
    view.current.dragging = false;
  };

  const names = markers.map((m) => m.label).filter(Boolean);
  return (
    <div
      ref={wrapRef}
      role="img"
      aria-label={names.length ? `${label}: ${names.join(", ")}` : label}
      tabIndex={0}
      onKeyDown={(e) => {
        const v = view.current;
        if (e.key === "ArrowLeft") v.vYaw = 2.4;
        else if (e.key === "ArrowRight") v.vYaw = -2.4;
        else if (e.key === "ArrowUp") v.vPitch = 1.6;
        else if (e.key === "ArrowDown") v.vPitch = -1.6;
        else return;
        v.idleAt = 0;
        e.preventDefault();
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      className={cn(
        "relative aspect-square w-full cursor-grab touch-none select-none rounded-full text-zinc-500 outline-none active:cursor-grabbing focus-visible:ring-2 focus-visible:ring-zinc-500/60",
        className
      )}
    >
      <canvas ref={canvasRef} className="absolute inset-0" />
    </div>
  );
}
