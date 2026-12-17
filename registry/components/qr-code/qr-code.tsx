"use client";

import React, { useEffect, useId, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/*  Encoder: text in, a square grid of dark and light modules out.     */
/*  Numeric, alphanumeric and byte (UTF-8) modes, versions 1 to 40,    */
/*  all four error-correction levels. No package behind it.            */
/* ------------------------------------------------------------------ */
// ---- encoder start ----

export type QRLevel = "L" | "M" | "Q" | "H";

export interface QRMatrix {
  /** 1 to 40. Each step adds four modules per side. */
  version: number;
  /** The error-correction level actually used (it can be higher than the one you asked for). */
  level: QRLevel;
  /** Modules per side, not counting the quiet zone. */
  size: number;
  /** Mask pattern 0 to 7 that scored best. */
  mask: number;
  /** modules[y][x] is true for a dark module. */
  modules: boolean[][];
}

const LEVELS: QRLevel[] = ["L", "M", "Q", "H"];
const FORMAT_BITS: Record<QRLevel, number> = { L: 1, M: 0, Q: 3, H: 2 };

// Error-correction codewords per block and number of blocks, by level (L, M, Q, H) and version (index 0 unused).
const ECC_PER_BLOCK: number[][] = [
  [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
  [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30, 28, 30, 30, 30, 30, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
  [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28, 30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
];
const BLOCKS: number[][] = [
  [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25],
  [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49],
  [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20, 23, 23, 25, 27, 29, 34, 34, 35, 38, 40, 43, 45, 48, 51, 53, 56, 59, 62, 65, 68],
  [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25, 25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81],
];

const ALNUM = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";

function rawModules(ver: number): number {
  let n = (16 * ver + 128) * ver + 64;
  if (ver >= 2) {
    const a = Math.floor(ver / 7) + 2;
    n -= (25 * a - 10) * a - 55;
    if (ver >= 7) n -= 36;
  }
  return n;
}
const dataCodewords = (ver: number, li: number) => Math.floor(rawModules(ver) / 8) - ECC_PER_BLOCK[li][ver] * BLOCKS[li][ver];

function pushBits(out: number[], value: number, length: number) {
  for (let i = length - 1; i >= 0; i--) out.push((value >>> i) & 1);
}

// Body of the data segment (everything after the mode and count fields).
function segment(value: string): { mode: 1 | 2 | 4; count: number; bits: number[] } {
  const bits: number[] = [];
  if (/^[0-9]*$/.test(value)) {
    for (let i = 0; i < value.length; ) {
      const n = Math.min(3, value.length - i);
      pushBits(bits, parseInt(value.slice(i, i + n), 10), n * 3 + 1);
      i += n;
    }
    return { mode: 1, count: value.length, bits };
  }
  if (/^[0-9A-Z $%*+\-./:]*$/.test(value)) {
    for (let i = 0; i < value.length; i += 2) {
      if (i + 1 < value.length) pushBits(bits, ALNUM.indexOf(value[i]) * 45 + ALNUM.indexOf(value[i + 1]), 11);
      else pushBits(bits, ALNUM.indexOf(value[i]), 6);
    }
    return { mode: 2, count: value.length, bits };
  }
  const bytes = new TextEncoder().encode(value);
  bytes.forEach((b) => pushBits(bits, b, 8));
  return { mode: 4, count: bytes.length, bits };
}

const countBits = (mode: 1 | 2 | 4, ver: number) => {
  const i = ver <= 9 ? 0 : ver <= 26 ? 1 : 2;
  return (mode === 1 ? [10, 12, 14] : mode === 2 ? [9, 11, 13] : [8, 16, 16])[i];
};

// Reed-Solomon over GF(256), polynomial 0x11D.
function gfMul(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}
function rsDivisor(degree: number): number[] {
  const result = new Array<number>(degree).fill(0);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = gfMul(result[j], root);
      if (j + 1 < result.length) result[j] ^= result[j + 1];
    }
    root = gfMul(root, 2);
  }
  return result;
}
function rsRemainder(data: number[], divisor: number[]): number[] {
  const result = divisor.map(() => 0);
  for (const b of data) {
    const factor = b ^ (result.shift() as number);
    result.push(0);
    divisor.forEach((coef, i) => {
      result[i] ^= gfMul(coef, factor);
    });
  }
  return result;
}

function alignmentPositions(ver: number, size: number): number[] {
  if (ver === 1) return [];
  const n = Math.floor(ver / 7) + 2;
  const step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (n * 2 - 2)) * 2;
  const result = [6];
  for (let pos = size - 7; result.length < n; pos -= step) result.splice(1, 0, pos);
  return result;
}

function maskBit(mask: number, x: number, y: number): boolean {
  switch (mask) {
    case 0: return (x + y) % 2 === 0;
    case 1: return y % 2 === 0;
    case 2: return x % 3 === 0;
    case 3: return (x + y) % 3 === 0;
    case 4: return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0;
    case 5: return ((x * y) % 2) + ((x * y) % 3) === 0;
    case 6: return ((((x * y) % 2) + ((x * y) % 3)) % 2) === 0;
    default: return ((((x + y) % 2) + ((x * y) % 3)) % 2) === 0;
  }
}

// The four penalty rules from the standard; the mask with the lowest score wins.
function penalty(m: boolean[][], size: number): number {
  let score = 0;
  const lines: boolean[][] = [];
  for (let i = 0; i < size; i++) {
    lines.push(m[i]);
    lines.push(m.map((row) => row[i]));
  }
  const A = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
  const B = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
  for (const line of lines) {
    let run = 1;
    for (let i = 1; i <= size; i++) {
      if (i < size && line[i] === line[i - 1]) run++;
      else {
        if (run >= 5) score += 3 + (run - 5);
        run = 1;
      }
    }
    for (let i = 0; i + 11 <= size; i++) {
      let a = true;
      let b = true;
      for (let k = 0; k < 11 && (a || b); k++) {
        const v = line[i + k] ? 1 : 0;
        if (v !== A[k]) a = false;
        if (v !== B[k]) b = false;
      }
      if (a || b) score += 40;
    }
  }
  let dark = 0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (m[y][x]) dark++;
      if (x + 1 < size && y + 1 < size && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) score += 3;
    }
  }
  const total = size * size;
  score += (Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1) * 10;
  return score;
}

/**
 * Turn text into a QR matrix. Throws a RangeError if it will not fit in version 40 at the level asked for.
 * With `boost` (the default) the level is raised for free whenever the chosen version has room to spare.
 */
export function encodeQR(
  value: string,
  level: QRLevel = "M",
  options: { minVersion?: number; maxVersion?: number; boost?: boolean; mask?: number } = {},
): QRMatrix {
  const { minVersion = 1, maxVersion = 40, boost = true, mask: forcedMask } = options;
  const seg = segment(value);
  let li = LEVELS.indexOf(level);

  let ver = minVersion;
  let used = 0;
  for (;; ver++) {
    if (ver > maxVersion) throw new RangeError("Too much data for a QR code at this error-correction level");
    used = 4 + countBits(seg.mode, ver) + seg.bits.length;
    if (used <= dataCodewords(ver, li) * 8) break;
  }
  if (boost) for (let i = 1; i < 4; i++) if (i > li && used <= dataCodewords(ver, i) * 8) li = i;
  const lvl = LEVELS[li];

  // Data bits: mode, count, body, terminator, padding.
  const bits: number[] = [];
  pushBits(bits, seg.mode, 4);
  pushBits(bits, seg.count, countBits(seg.mode, ver));
  seg.bits.forEach((b) => bits.push(b));
  const capacity = dataCodewords(ver, li) * 8;
  pushBits(bits, 0, Math.min(4, capacity - bits.length));
  pushBits(bits, 0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < capacity; pad ^= 0xec ^ 0x11) pushBits(bits, pad, 8);
  const data: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0;
    for (let k = 0; k < 8; k++) v = (v << 1) | bits[i + k];
    data.push(v);
  }

  // Split into blocks, add error correction, interleave.
  const nBlocks = BLOCKS[li][ver];
  const eccLen = ECC_PER_BLOCK[li][ver];
  const raw = Math.floor(rawModules(ver) / 8);
  const shortBlocks = nBlocks - (raw % nBlocks);
  const shortLen = Math.floor(raw / nBlocks);
  const div = rsDivisor(eccLen);
  const blocks: number[][] = [];
  for (let i = 0, k = 0; i < nBlocks; i++) {
    const dat = data.slice(k, k + shortLen - eccLen + (i < shortBlocks ? 0 : 1));
    k += dat.length;
    const ecc = rsRemainder(dat, div);
    if (i < shortBlocks) dat.push(0);
    blocks.push(dat.concat(ecc));
  }
  const codewords: number[] = [];
  for (let i = 0; i < blocks[0].length; i++) {
    blocks.forEach((block, j) => {
      if (i !== shortLen - eccLen || j >= shortBlocks) codewords.push(block[i]);
    });
  }

  // Function patterns.
  const size = ver * 4 + 17;
  const modules: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const fn: boolean[][] = Array.from({ length: size }, () => new Array<boolean>(size).fill(false));
  const setFn = (x: number, y: number, dark: boolean) => {
    modules[y][x] = dark;
    fn[y][x] = true;
  };
  for (let i = 0; i < size; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }
  const finder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        const x = cx + dx;
        const y = cy + dy;
        if (x >= 0 && x < size && y >= 0 && y < size) setFn(x, y, d !== 2 && d !== 4);
      }
    }
  };
  finder(3, 3);
  finder(size - 4, 3);
  finder(3, size - 4);
  const align = alignmentPositions(ver, size);
  align.forEach((ax, i) => {
    align.forEach((ay, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === align.length - 1) || (i === align.length - 1 && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) setFn(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    });
  });
  const drawFormat = (mask: number) => {
    const d = (FORMAT_BITS[lvl] << 3) | mask;
    let rem = d;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const f = ((d << 10) | rem) ^ 0x5412;
    const bit = (i: number) => ((f >>> i) & 1) !== 0;
    for (let i = 0; i <= 5; i++) setFn(8, i, bit(i));
    setFn(8, 7, bit(6));
    setFn(8, 8, bit(7));
    setFn(7, 8, bit(8));
    for (let i = 9; i < 15; i++) setFn(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, bit(i));
    setFn(8, size - 8, true);
  };
  drawFormat(0); // reserves the cells; redrawn with the real mask below
  if (ver >= 7) {
    let rem = ver;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const v = (ver << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const dark = ((v >>> i) & 1) !== 0;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFn(a, b, dark);
      setFn(b, a, dark);
    }
  }

  // Place the codewords in the zigzag the standard describes.
  let bi = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
        if (!fn[y][x] && bi < codewords.length * 8) {
          modules[y][x] = ((codewords[bi >>> 3] >>> (7 - (bi & 7))) & 1) !== 0;
          bi++;
        }
      }
    }
  }

  // Pick the mask with the lowest penalty (or the one you forced).
  const applyMask = (mask: number) => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fn[y][x] && maskBit(mask, x, y)) modules[y][x] = !modules[y][x];
  };
  let best = forcedMask ?? 0;
  if (forcedMask === undefined) {
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      applyMask(m);
      drawFormat(m);
      const s = penalty(modules, size);
      if (s < bestScore) {
        bestScore = s;
        best = m;
      }
      applyMask(m); // undo
    }
  }
  applyMask(best);
  drawFormat(best);
  return { version: ver, level: lvl, size, mask: best, modules };
}

// ---- encoder end ----

/* ------------------------------------------------------------------ */
/*  Drawing                                                            */
/* ------------------------------------------------------------------ */

export type QRVariant = "square" | "dots" | "rounded";

export interface QRRenderOptions {
  /** Shape of the data modules. Default "rounded". */
  variant?: QRVariant;
  /** Colour of the modules. Default near-black. */
  fg?: string;
  /** Two colours for a diagonal gradient across the modules. Overrides fg. */
  gradient?: [string, string];
  /** Colour behind the code. Default white. Keep the contrast high: scanners need it. */
  bg?: string;
  /** Light margin around the code, in modules. The standard asks for 4. Default 4. */
  quietZone?: number;
  /** Image (URL or data URI) to place in the middle. Raises error correction to at least Q, and makes short texts use a bigger code so the logo never costs a scan. */
  logoSrc?: string;
  /** Width of the logo as a share of the code. Clamped to 0.3. Default 0.22. */
  logoSize?: number;
  /** Colour of the pad under the logo. Defaults to bg. */
  logoBackground?: string;
}

const f = (n: number) => String(Math.round(n * 1000) / 1000);

function roundedRect(x: number, y: number, w: number, h: number, r: number): string {
  if (r <= 0) return `M${f(x)} ${f(y)}h${f(w)}v${f(h)}h${f(-w)}z`;
  return `M${f(x + r)} ${f(y)}H${f(x + w - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w)} ${f(y + r)}V${f(y + h - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w - r)} ${f(y + h)}H${f(x + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x)} ${f(y + h - r)}V${f(y + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(y)}z`;
}

/** The logo's box in module coordinates (before the quiet zone), snapped to whole modules so the cleared area is tidy. */
function logoBox(size: number, share: number) {
  let n = Math.round(size * Math.min(share, 0.3));
  if ((size - n) % 2 !== 0) n += 1; // keep it centred on whole modules
  const x = (size - n) / 2;
  return { x, y: x, n };
}

/**
 * The smallest version where a logo of this width clears no more than about a tenth of the data modules. A small code
 * cannot lose that much and still scan, so the code grows instead of the logo shrinking to nothing.
 */
export function logoMinVersion(share: number): number {
  for (let ver = 1; ver < 40; ver++) {
    const size = ver * 4 + 17;
    const box = logoBox(size, share);
    if ((box.n + 2) ** 2 / rawModules(ver) <= 0.1) return ver;
  }
  return 40;
}

/** Everything needed to draw a code: two SVG path strings plus the geometry. Used by the component and by the exporters. */
export function qrGeometry(qr: QRMatrix, o: QRRenderOptions = {}) {
  const { variant = "rounded", quietZone = 4, logoSrc, logoSize = 0.22 } = o;
  const { size, modules } = qr;
  const logo = logoSrc ? logoBox(size, logoSize) : null;
  const pad = 1; // one module of clear space around the logo
  const inEye = (x: number, y: number) => (x < 7 && y < 7) || (x >= size - 7 && y < 7) || (x < 7 && y >= size - 7);
  const inLogo = (x: number, y: number) => !!logo && x >= logo.x - pad && x < logo.x + logo.n + pad && y >= logo.y - pad && y < logo.y + logo.n + pad;
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < size && y < size && modules[y][x] && !inEye(x, y) && !inLogo(x, y);

  let d = "";
  for (let y = 0; y < size; y++) {
    if (variant === "square") {
      // merge horizontal runs into one rectangle each
      for (let x = 0; x < size; ) {
        if (!on(x, y)) {
          x++;
          continue;
        }
        let end = x;
        while (on(end + 1, y)) end++;
        d += `M${x} ${y}h${end - x + 1}v1h${-(end - x + 1)}z`;
        x = end + 1;
      }
      continue;
    }
    for (let x = 0; x < size; x++) {
      if (!on(x, y)) continue;
      if (variant === "dots") {
        const r = 0.48;
        d += `M${f(x + 0.5 - r)} ${f(y + 0.5)}a${r} ${r} 0 1 0 ${f(r * 2)} 0a${r} ${r} 0 1 0 ${f(-r * 2)} 0z`;
      } else {
        // rounded: a corner is round only where both neighbours beside it are empty, so runs flow into each other
        const up = on(x, y - 1);
        const dn = on(x, y + 1);
        const lf = on(x - 1, y);
        const rt = on(x + 1, y);
        const r = 0.5;
        const tl = !up && !lf ? r : 0;
        const tr = !up && !rt ? r : 0;
        const br = !dn && !rt ? r : 0;
        const bl = !dn && !lf ? r : 0;
        d += `M${f(x + tl)} ${y}H${f(x + 1 - tr)}A${tr} ${tr} 0 0 1 ${x + 1} ${f(y + tr)}V${f(y + 1 - br)}A${br} ${br} 0 0 1 ${f(x + 1 - br)} ${y + 1}H${f(x + bl)}A${bl} ${bl} 0 0 1 ${x} ${f(y + 1 - bl)}V${f(y + tl)}A${tl} ${tl} 0 0 1 ${f(x + tl)} ${y}z`;
      }
    }
  }

  // The three corner "eyes": a ring and a pupil, drawn as shapes so they can be rounded to match.
  const eyeR = variant === "square" ? 0 : variant === "dots" ? 2.4 : 2;
  let eyes = "";
  for (const [ex, ey] of [[0, 0], [size - 7, 0], [0, size - 7]]) {
    eyes += roundedRect(ex, ey, 7, 7, eyeR) + roundedRect(ex + 1, ey + 1, 5, 5, Math.max(0, eyeR - 1)) + roundedRect(ex + 2, ey + 2, 3, 3, variant === "square" ? 0 : variant === "dots" ? 1.5 : 1);
  }
  return { modulesPath: d, eyesPath: eyes, size, quietZone, total: size + quietZone * 2, logo };
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** A standalone SVG document for the code: ready to save, print or put in an email. */
export function qrSvgString(value: string, level: QRLevel = "M", o: QRRenderOptions = {}): string {
  const lvl = o.logoSrc && LEVELS.indexOf(level) < 2 ? "Q" : level;
  const qr = encodeQR(value, lvl, o.logoSrc ? { minVersion: logoMinVersion(o.logoSize ?? 0.22) } : {});
  const g = qrGeometry(qr, o);
  const { fg = "#0b0b0f", gradient, bg = "#ffffff", variant = "rounded", logoSrc, logoBackground } = o;
  const paint = gradient ? "url(#g)" : fg;
  const defs = gradient ? `<defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${g.size}" y2="${g.size}"><stop offset="0" stop-color="${gradient[0]}"/><stop offset="1" stop-color="${gradient[1]}"/></linearGradient></defs>` : "";
  const seam = variant === "rounded" ? ` stroke="${paint}" stroke-width="0.04"` : "";
  const logo =
    g.logo && logoSrc
      ? `<rect x="${g.logo.x - 0.5}" y="${g.logo.y - 0.5}" width="${g.logo.n + 1}" height="${g.logo.n + 1}" rx="${f(Math.min(2.5, g.logo.n / 4))}" fill="${logoBackground ?? bg}"/><image href="${esc(logoSrc)}" x="${g.logo.x}" y="${g.logo.y}" width="${g.logo.n}" height="${g.logo.n}" preserveAspectRatio="xMidYMid meet"/>`
      : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${g.total} ${g.total}" width="${g.total * 8}" height="${g.total * 8}"${variant === "square" ? ' shape-rendering="crispEdges"' : ""}>${defs}<rect width="${g.total}" height="${g.total}" fill="${bg}"/><g transform="translate(${g.quietZone} ${g.quietZone})"><path d="${g.modulesPath}" fill="${paint}"${seam}/><path d="${g.eyesPath}" fill="${paint}" fill-rule="evenodd"/>${logo}</g></svg>`;
}

/** A PNG of the code at `pixels` wide, for downloads. Runs in the browser. */
export async function qrToPng(value: string, level: QRLevel = "M", o: QRRenderOptions = {}, pixels = 1024): Promise<Blob> {
  const svg = qrSvgString(value, level, o);
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.decoding = "sync";
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = () => rej(new Error("Could not draw the code"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = pixels;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("No canvas");
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(img, 0, 0, pixels, pixels);
    return await new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("Could not make the PNG"))), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export interface QRCodeProps extends QRRenderOptions {
  /** What the code holds: a link, plain text, a Wi-Fi string, a UPI payment link. */
  value: string;
  /** Width and height in pixels. */
  size?: number;
  /** Error-correction level: L repairs ~7% of damage, M ~15%, Q ~25%, H ~30%. A logo lifts it to at least Q. */
  level?: QRLevel;
  /** Spoken description of the code. Defaults to the value. */
  title?: string;
  /** Sweep the new code in with a scan line each time the value changes. */
  animate?: boolean;
  /** Called with the encoder's message when the value cannot fit in a code. */
  onError?: (message: string) => void;
  className?: string;
}

export function QRCode({
  value,
  size = 220,
  level = "M",
  variant = "rounded",
  fg = "#0b0b0f",
  gradient,
  bg = "#ffffff",
  quietZone = 4,
  logoSrc,
  logoSize = 0.22,
  logoBackground,
  title,
  animate = true,
  onError,
  className,
}: QRCodeProps) {
  const gid = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const result = useMemo(() => {
    try {
      const lvl = logoSrc && LEVELS.indexOf(level) < 2 ? "Q" : level;
      const qr = encodeQR(value, lvl, logoSrc ? { minVersion: logoMinVersion(logoSize) } : {});
      return { qr, geo: qrGeometry(qr, { variant, quietZone, logoSrc, logoSize }), error: "" };
    } catch (e) {
      return { qr: null, geo: null, error: e instanceof Error ? e.message : "Could not make a code" };
    }
  }, [value, level, variant, quietZone, logoSrc, logoSize]);

  useEffect(() => {
    if (result.error) onError?.(result.error);
  }, [result.error, onError]);

  const motionOn = mounted && !reduce && animate;
  const paint = gradient ? `url(#${gid})` : fg;

  if (!result.geo || !result.qr) {
    return (
      <div role="img" aria-label="No code: the text is too long" className={cn("flex items-center justify-center rounded-xl bg-zinc-100 p-4 text-center text-[12px] text-zinc-500", className)} style={{ width: size, height: size }}>
        Too much text for one code
      </div>
    );
  }
  const { geo, qr } = result;

  return (
    <div className={cn("relative inline-block overflow-hidden align-top", className)} style={{ width: size, height: size, background: bg }}>
      <motion.svg
        key={value + variant + (logoSrc ?? "")}
        role="img"
        aria-label={title ?? `QR code for ${value}`}
        viewBox={`0 0 ${geo.total} ${geo.total}`}
        width={size}
        height={size}
        shapeRendering={variant === "square" ? "crispEdges" : "geometricPrecision"}
        initial={motionOn ? { clipPath: "inset(0 0 100% 0)", opacity: 0.4 } : false}
        animate={{ clipPath: "inset(0 0 0% 0)", opacity: 1 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="block"
        data-version={qr.version}
        data-level={qr.level}
      >
        {gradient && (
          <defs>
            <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={geo.size} y2={geo.size}>
              <stop offset="0" stopColor={gradient[0]} />
              <stop offset="1" stopColor={gradient[1]} />
            </linearGradient>
          </defs>
        )}
        <g transform={`translate(${geo.quietZone} ${geo.quietZone})`}>
          <path d={geo.modulesPath} fill={paint} stroke={variant === "rounded" ? paint : undefined} strokeWidth={variant === "rounded" ? 0.04 : undefined} />
          <path d={geo.eyesPath} fill={paint} fillRule="evenodd" />
          {geo.logo && logoSrc && (
            <>
              <rect x={geo.logo.x - 0.5} y={geo.logo.y - 0.5} width={geo.logo.n + 1} height={geo.logo.n + 1} rx={Math.min(2.5, geo.logo.n / 4)} fill={logoBackground ?? bg} />
              <image href={logoSrc} x={geo.logo.x} y={geo.logo.y} width={geo.logo.n} height={geo.logo.n} preserveAspectRatio="xMidYMid meet" />
            </>
          )}
        </g>
      </motion.svg>
      {motionOn && (
        <motion.span
          key={`scan-${value}${variant}${logoSrc ?? ""}`}
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[3px]"
          style={{ background: "linear-gradient(90deg, transparent, #818cf8, transparent)", boxShadow: "0 0 18px 4px rgba(129,140,248,0.55)" }}
          initial={{ y: 0, opacity: 1 }}
          animate={{ y: size, opacity: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        />
      )}
    </div>
  );
}

export default QRCode;
