'use client';

/**
 * The launch reel: eight real components on one 1920×1080 stage, playing a fixed 30-second script.
 *
 * Everything is a function of one clock, t (ms since start), so a recording is exact and repeatable. Continuous things
 * (tile entrances, the spotlight, the cursor, the closing wordmark) are written straight to the DOM every frame; discrete
 * things (the island's state, the ticker's numbers) change React state only when they flip.
 *
 * The components are never faked. The cursor you see is drawn here, and the recorder (or nothing, when you just watch)
 * moves the real mouse to the same point, so hover, drag and click behave exactly as they do for a visitor.
 *
 * Open /reel to watch it. /reel?record=1 waits for window.__reelStart(), which the recorder calls once it controls time.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Compass, FileText, Folder, FolderPlus, Home, Inbox, Link2, Search, Settings, Terminal } from 'lucide-react';
import { LiftPricing, type PricingPlan } from '@registry/components/lift-pricing/lift-pricing';
import { DaylightToggle } from '@registry/components/daylight-toggle/daylight-toggle';
import { pageColors } from '@registry/components/daylight-toggle/harbour';
import { DynamicIsland, type DynamicIslandMode } from '@registry/components/dynamic-island/dynamic-island';
import { CommandPalette, type CommandItem } from '@registry/components/command-palette/command-palette';
import { NumberTicker } from '@registry/components/number-ticker/number-ticker';
import { MagneticDock, type MagneticDockItem } from '@registry/components/magnetic-dock/magnetic-dock';
import { ToastStack, type ToastItem } from '@registry/components/toast-stack/toast-stack';
import { SlideConfirm } from '@registry/components/slide-confirm/slide-confirm';

export const W = 1920;
export const H = 1080;
const DURATION = 30000;

/* ------------------------------------------------------------------ Content */

const PLANS: PricingPlan[] = [
  {
    id: 'solo',
    name: 'Solo',
    price: '$0',
    period: 'forever',
    description: 'For side projects and weekend experiments.',
    features: ['Up to 3 projects', 'Community support', '7 days of version history', { text: 'Custom domains', included: false }],
    ctaLabel: 'Start free',
  },
  {
    id: 'studio',
    name: 'Studio',
    price: '$19',
    period: 'per month',
    description: 'For freelancers shipping client work every week.',
    features: ['Unlimited projects', 'Email support within a day', '90 days of version history', 'Custom domains'],
    ctaLabel: 'Choose Studio',
  },
  {
    id: 'team',
    name: 'Team',
    price: '$49',
    period: 'per seat, per month',
    description: 'For small teams that review each other’s work.',
    features: ['Everything in Studio', 'Shared workspaces and roles', 'Single sign-on', 'Priority support'],
    ctaLabel: 'Choose Team',
  },
];

const COMMANDS: CommandItem[] = [
  { id: 'new', label: 'New project', group: 'Actions', icon: <FolderPlus className="h-3.5 w-3.5" />, shortcut: ['N'] },
  { id: 'link', label: 'Copy page URL', group: 'Actions', icon: <Link2 className="h-3.5 w-3.5" />, shortcut: ['⌘', 'C'] },
  { id: 'home', label: 'Go to Dashboard', group: 'Navigation', icon: <Home className="h-3.5 w-3.5" />, shortcut: ['G', 'H'] },
  { id: 'docs', label: 'Documentation', group: 'Navigation', icon: <FileText className="h-3.5 w-3.5" />, shortcut: ['G', 'D'] },
  { id: 'settings', label: 'Settings', group: 'Navigation', icon: <Settings className="h-3.5 w-3.5" />, shortcut: ['⌘', ','] },
];

const DOCK: MagneticDockItem[] = [
  { id: 'home', label: 'Home', icon: <Home className="h-[18px] w-[18px]" /> },
  { id: 'search', label: 'Search', icon: <Search className="h-[18px] w-[18px]" /> },
  { id: 'inbox', label: 'Inbox', icon: <Inbox className="h-[18px] w-[18px]" />, badge: 4 },
  { id: 'explore', label: 'Explore', icon: <Compass className="h-[18px] w-[18px]" /> },
  { id: 'projects', label: 'Projects', icon: <Folder className="h-[18px] w-[18px]" /> },
  { id: 'console', label: 'Console', icon: <Terminal className="h-[18px] w-[18px]" /> },
  { id: 'settings', label: 'Settings', icon: <Settings className="h-[18px] w-[18px]" /> },
];

const TOASTS: ToastItem[] = [
  { id: 't1', title: 'Invoice #1042 paid', description: 'Receipt sent to billing', tone: 'default' },
  { id: 't2', title: 'Domain verified', description: 'Your site is now live', tone: 'success' },
  { id: 't3', title: 'Changes saved', description: 'Updated 4 files on main', tone: 'success' },
];

/* ------------------------------------------------------------------ Layout */

type TileId = 'lp' | 'cp' | 'nt' | 'dt' | 'di' | 'ts' | 'md' | 'sc';
interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
const PAD = 56;
const GAP = 16;
const COL = (W - PAD * 2 - GAP * 3) / 4; // 440
const col = (i: number) => PAD + i * (COL + GAP);
const SPAN2 = COL * 2 + GAP;
const R1 = { y: PAD, h: 400 };
const R2 = { y: R1.y + R1.h + GAP, h: 280 };
const R3 = { y: R2.y + R2.h + GAP, h: H - PAD - (R2.y + R2.h + GAP) };
const TILES: Record<TileId, Rect> = {
  lp: { x: col(0), y: R1.y, w: SPAN2, h: R1.h },
  cp: { x: col(2), y: R1.y, w: COL, h: R1.h },
  nt: { x: col(3), y: R1.y, w: COL, h: R1.h },
  dt: { x: col(0), y: R2.y, w: SPAN2, h: R2.h },
  di: { x: col(2), y: R2.y, w: COL, h: R2.h },
  ts: { x: col(3), y: R2.y, w: COL, h: R2.h },
  md: { x: col(0), y: R3.y, w: SPAN2, h: R3.h },
  sc: { x: col(2), y: R3.y, w: SPAN2, h: R3.h },
};
/** Entrance order, and the order the spotlight visits them: reading order. */
const ORDER: TileId[] = ['lp', 'cp', 'nt', 'dt', 'di', 'ts', 'md', 'sc'];

/* ------------------------------------------------------------------ Script */

const ENTER = 2200;
const BEAT = 2750;
const SPOT_END = ENTER + BEAT * ORDER.length; // 24200
const ALL = 24500;
const EXIT = 27500;
const beatStart = (id: TileId) => ENTER + BEAT * ORDER.indexOf(id);

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (p: number) => 1 - Math.pow(1 - clamp(p), 4);
const easeInOut = (p: number) => {
  const x = clamp(p);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
/** 0 before a, 1 after b, eased between. */
const ramp = (t: number, a: number, b: number) => easeInOut((t - a) / (b - a));

/** A point on the stage, worked out when it's needed, so it follows the element if the layout moves. */
type Point = () => { x: number; y: number };
const at = (x: number, y: number): Point => () => ({ x, y });
function on(selector: string, fx = 0.5, fy = 0.5, index = 0): Point {
  return () => {
    const stage = document.querySelector<HTMLElement>('[data-reel-stage]');
    const el = document.querySelectorAll<HTMLElement>(selector)[index];
    if (!stage || !el) return { x: W + 60, y: H + 60 };
    const s = stage.getBoundingClientRect();
    const k = stage.offsetWidth ? s.width / stage.offsetWidth : 1;
    const r = el.getBoundingClientRect();
    return { x: (r.left - s.left + r.width * fx) / k, y: (r.top - s.top + r.height * fy) / k };
  };
}

const LP_CARD = '[data-tile=lp] button[aria-expanded]';
const LENS = '[data-tile=dt] button';
const CP_INPUT = '[data-tile=cp] input';
const DOCK_BAR = '[data-tile=md] [data-dock]';
const TOAST = '[data-tile=ts] [role=region]';
const THUMB = '[data-tile=sc] button';
const TRACK = '[data-tile=sc] [data-slide-wrap]';
const OFF = at(W + 80, H + 80);

const b = (id: TileId, ms: number) => beatStart(id) + ms;

/** Where the cursor goes, in order. The cursor eases between neighbours. */
const PATH: { at: number; to: Point }[] = [
  { at: 0, to: OFF },
  { at: ENTER - 100, to: at(980, 200) },
  // Lift Pricing: open Studio, then Team.
  { at: b('lp', 550), to: on(LP_CARD, 0.5, 0.5, 1) },
  { at: b('lp', 800), to: on(LP_CARD, 0.5, 0.5, 1) },
  { at: b('lp', 1550), to: on(LP_CARD, 0.5, 0.5, 2) },
  { at: b('lp', 2500), to: on(LP_CARD, 0.5, 0.5, 2) },
  // Command palette: into the search field.
  { at: b('cp', 350), to: on(CP_INPUT, 0.3, 0.5) },
  { at: b('cp', 2550), to: on(CP_INPUT, 0.3, 0.5) },
  // Number ticker: rest beside it while the numbers roll.
  { at: b('nt', 450), to: on('[data-tile=nt] [data-stats]', 0.86, 1.18) },
  { at: b('nt', 2500), to: on('[data-tile=nt] [data-stats]', 0.86, 1.18) },
  // Daylight: drag the lens from day across to night.
  { at: b('dt', 400), to: on(LENS, 0.2, 0.5) },
  { at: b('dt', 550), to: on(LENS, 0.2, 0.5) },
  { at: b('dt', 1900), to: on(LENS, 0.86, 0.5) },
  { at: b('dt', 2450), to: on(LENS, 0.86, 0.5) },
  // Dynamic Island: rest beside it while it changes state.
  { at: b('di', 450), to: on('[data-tile=di] [data-island]', 0.88, 1.2) },
  { at: b('di', 2500), to: on('[data-tile=di] [data-island]', 0.88, 1.2) },
  // Toast stack: a new one arrives, then point at the stack to fan it out.
  { at: b('ts', 700), to: on('[data-tile=ts]', 0.9, 0.9) },
  { at: b('ts', 1100), to: on(TOAST, 0.62, 0.5) },
  { at: b('ts', 2350), to: on(TOAST, 0.62, 0.5) },
  // Magnetic dock: sweep across, come back, pick one.
  { at: b('md', 450), to: on(DOCK_BAR, 0.04, 0.55) },
  { at: b('md', 1750), to: on(DOCK_BAR, 0.96, 0.55) },
  { at: b('md', 2350), to: on(DOCK_BAR, 0.64, 0.55) },
  { at: b('md', 2600), to: on(DOCK_BAR, 0.64, 0.55) },
  // Slide to confirm: drag the thumb all the way.
  { at: b('sc', 400), to: on(THUMB, 0.5, 0.5) },
  { at: b('sc', 550), to: on(THUMB, 0.5, 0.5) },
  { at: b('sc', 1500), to: on(TRACK, 0.95, 0.5) },
  { at: b('sc', 2500), to: on(TRACK, 0.95, 0.5) },
  { at: ALL + 600, to: OFF },
  { at: DURATION, to: OFF },
];

/** When the mouse is held down. A click is a short press. */
const PRESSES: [number, number][] = [
  [b('lp', 800), b('lp', 900)], // Studio
  [b('lp', 1650), b('lp', 1750)], // Team
  [b('cp', 450), b('cp', 550)], // focus the palette
  [b('dt', 550), b('dt', 1900)], // drag the lens
  [b('md', 2450), b('md', 2550)], // pick in the dock
  [b('sc', 550), b('sc', 1560)], // slide to confirm
];
/** Keys, typed into whatever has focus (the palette). */
const KEYS: { at: number; key?: string; text?: string }[] = [
  { at: b('cp', 800), key: 'ArrowDown' },
  { at: b('cp', 1100), key: 'ArrowDown' },
  { at: b('cp', 1450), text: 'd' },
  { at: b('cp', 1550), text: 'o' },
  { at: b('cp', 1650), text: 'c' },
  { at: b('cp', 2250), key: 'Backspace' },
  { at: b('cp', 2350), key: 'Backspace' },
  { at: b('cp', 2450), key: 'Backspace' },
];
/** Clicks made with the cursor hidden, during the all-at-once moment. */
const ALL_CLICKS: { at: number; target: Point }[] = [
  { at: ALL + 250, target: on(LP_CARD, 0.5, 0.5, 2) }, // close Team
  { at: ALL + 600, target: on(LENS, 0.5, 0.5) }, // back to day
];

function islandMode(t: number): DynamicIslandMode {
  const s = beatStart('di');
  if (t >= ALL) return t < ALL + 1600 ? 'timer' : 'compact';
  if (t < s + 300) return 'compact';
  if (t < s + 1050) return 'timer';
  if (t < s + 1850) return 'call';
  return 'player';
}
function tickerValues(t: number): [number, number, number] {
  const s = beatStart('nt');
  if (t >= ALL + 300) return [61840, 18420, 99.99];
  if (t >= s + 1500) return [92315, 24106, 99.97];
  if (t >= s + 400) return [74920, 15730, 99.95];
  return [48290, 12840, 99.98];
}
const EXTRA: ToastItem[] = [
  { id: 't4', title: 'Release published', description: 'Live across all edge regions', tone: 'success' },
  { id: 't5', title: 'Copied to clipboard', description: 'Share link ready to paste', tone: 'default' },
];
function toastCount(t: number) {
  if (t >= ALL + 400) return 5;
  if (t >= beatStart('ts') + 250) return 4;
  return 3;
}

function pointer(t: number) {
  let i = 0;
  while (i < PATH.length - 2 && PATH[i + 1].at <= t) i++;
  const a = PATH[i];
  const b = PATH[i + 1];
  const p = a.to();
  const q = b.to();
  const u = easeInOut((t - a.at) / Math.max(1, b.at - a.at));
  const down = PRESSES.some(([d, up]) => t >= d && t < up);
  return { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u, down, visible: t > ENTER - 400 && t < ALL + 400 };
}

/* ------------------------------------------------------------------ Pieces */

/** One tile: the same dark ground and hairline everywhere, the component centred and scaled to sit well inside. */
function Tile({ id, scale = 1, children, ground }: { id: TileId; scale?: number; children: ReactNode; ground?: ReactNode }) {
  const r = TILES[id];
  return (
    <div
      data-tile={id}
      className="absolute overflow-hidden rounded-[26px] bg-[#141416] will-change-transform"
      style={{ left: r.x, top: r.y, width: r.w, height: r.h, opacity: 0, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.07)' }}
    >
      {ground}
      <div className="absolute inset-0 grid place-items-center">
        <div style={{ transform: `scale(${scale})` }}>{children}</div>
      </div>
    </div>
  );
}

function Cursor({ ref }: { ref: React.Ref<HTMLDivElement> }) {
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute top-0 left-0 z-50" style={{ opacity: 0 }}>
      <svg width="30" height="30" viewBox="0 0 24 24" className="drop-shadow-[0_6px_10px_rgba(0,0,0,0.45)]">
        <path d="M5 3.2v15.6c0 .5.6.7.9.3l3.7-4.1 2.6 5.7c.2.4.6.5 1 .4l1.9-.9c.4-.2.5-.6.4-1l-2.6-5.6h5.6c.5 0 .7-.6.4-.9L5.9 2.9c-.3-.3-.9-.1-.9.3z" fill="#fff" stroke="#17141a" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ Reel */

declare global {
  interface Window {
    __reel?: {
      duration: number;
      ready: boolean;
      now: () => number;
      pointer: () => { x: number; y: number; down: boolean; visible: boolean };
      keys: (from: number, to: number) => { key?: string; text?: string }[];
      clicks: (from: number, to: number) => { x: number; y: number }[];
    };
    __reelStart?: () => void;
  }
}

export function Reel() {
  const stage = useRef<HTMLDivElement>(null);
  const cursor = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLDivElement>(null);
  const dtGround = useRef<HTMLDivElement>(null);
  const start = useRef<number | null>(null);
  const [mode, setMode] = useState<DynamicIslandMode>('compact');
  const [values, setValues] = useState<[number, number, number]>([48290, 12840, 99.98]);
  const [fit, setFit] = useState(1);
  const [toasts, setToasts] = useState(3);

  // Watching in a normal window: fit the stage to the screen. Recording: the viewport is exactly the stage.
  useEffect(() => {
    const onResize = () => setFit(Math.min(1, window.innerWidth / W, window.innerHeight / H));
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const now = () => (start.current === null ? 0 : performance.now() - start.current);
    window.__reel = {
      duration: DURATION,
      ready: true,
      now,
      pointer: () => pointer(now()),
      keys: (a, b) => KEYS.filter((k) => k.at > a && k.at <= b),
      clicks: (a, b) => ALL_CLICKS.filter((c) => c.at > a && c.at <= b).map((c) => c.target()),
    };
    const begin = () => {
      start.current = performance.now();
    };
    window.__reelStart = begin;
    if (!new URLSearchParams(window.location.search).has('record')) {
      const id = window.setTimeout(begin, 500);
      return () => window.clearTimeout(id);
    }
  }, []);

  // One frame of the script.
  useEffect(() => {
    let raf = 0;
    let lastMode: DynamicIslandMode = 'compact';
    let lastValues = '';
    let lastToasts = 3;
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const t = start.current === null ? 0 : performance.now() - start.current;

      const spot = ramp(t, ENTER, ENTER + 400) * (1 - ramp(t, SPOT_END, ALL + 100));
      ORDER.forEach((id, i) => {
        const el = stage.current?.querySelector<HTMLElement>(`[data-tile=${id}]`);
        if (!el) return;
        const enter = easeOut((t - 250 - i * 110) / 950);
        const s = beatStart(id);
        const lit = ramp(t, s - 150, s + 350) * (1 - ramp(t, s + BEAT - 350, s + BEAT + 150));
        const leave = easeOut((t - EXIT - i * 70) / 750);
        const opacity = enter * (1 - spot * 0.42 * (1 - lit)) * (1 - leave);
        const scale = (0.955 + 0.045 * enter) * (1 + 0.018 * lit * spot) * (1 - 0.06 * leave);
        const blur = 8 * (1 - enter) + 6 * leave;
        el.style.opacity = String(opacity);
        el.style.transform = `translateY(${26 * (1 - enter)}px) scale(${scale})`;
        el.style.filter = blur > 0.05 ? `blur(${blur}px)` : 'none';
        el.style.boxShadow = `inset 0 0 0 1px rgba(255,255,255,${0.07 + 0.13 * lit * spot})`;
      });

      const p = pointer(t);
      if (cursor.current) {
        cursor.current.style.opacity = String(p.visible ? 1 : 0);
        cursor.current.style.transform = `translate(${p.x - 6}px, ${p.y - 3}px) scale(${p.down ? 0.86 : 1})`;
      }

      if (word.current) {
        const w = easeOut((t - EXIT - 500) / 1100);
        word.current.style.opacity = String(w);
        word.current.style.transform = `translateY(${30 * (1 - w)}px)`;
        word.current.style.filter = w < 0.99 ? `blur(${10 * (1 - w)}px)` : 'none';
      }

      const m = islandMode(t);
      if (m !== lastMode) {
        lastMode = m;
        setMode(m);
      }
      const n = toastCount(t);
      if (n !== lastToasts) {
        lastToasts = n;
        setToasts(n);
      }
      const v = tickerValues(t);
      if (v.join() !== lastValues) {
        lastValues = v.join();
        setValues(v);
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const onPhase = (phase: number) => {
    const c = pageColors(phase);
    const el = dtGround.current;
    if (el) el.style.background = `radial-gradient(ellipse at 50% 45%, ${c.glow}, ${c.bg} 72%)`;
  };

  return (
    <div className="night fixed inset-0 overflow-hidden bg-[#0b0b0c]">
      <div
        ref={stage}
        data-reel-stage
        className="relative origin-top-left overflow-hidden bg-[#0b0b0c]"
        style={{ width: W, height: H, transform: fit < 1 ? `scale(${fit})` : undefined }}
      >
        <Tile id="lp" scale={0.7}>
          <div className="w-[1040px]">
            <LiftPricing plans={PLANS} className="bg-transparent" />
          </div>
        </Tile>

        <Tile id="cp" scale={0.84}>
          <div className="dark w-[480px]">
            <CommandPalette mode="inline" items={COMMANDS} sound={false} />
          </div>
        </Tile>

        <Tile id="nt" scale={0.86}>
          <div data-stats className="dark grid w-[460px] grid-cols-1 gap-3">
            {[
              { label: 'Monthly revenue', value: values[0], prefix: '$' },
              { label: 'Active teams', value: values[1] },
              { label: 'Uptime', value: values[2], decimals: 2, suffix: '%' },
            ].map((s) => (
              <div key={s.label} className="flex items-baseline justify-between rounded-2xl border border-white/10 bg-zinc-900 px-5 py-3.5">
                <span className="text-[13px] text-zinc-400">{s.label}</span>
                <NumberTicker value={s.value} prefix={s.prefix} suffix={s.suffix} decimals={s.decimals} className="text-[30px] font-semibold text-white" />
              </div>
            ))}
          </div>
        </Tile>

        <Tile
          id="dt"
          scale={0.92}
          ground={<div ref={dtGround} className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 50% 45%, #fbf4e2, #efe5cf 72%)' }} />}
        >
          <div className="w-[440px]">
            <DaylightToggle onPhase={onPhase} label="Night mode" />
          </div>
        </Tile>

        <Tile id="di" scale={1.12}>
          <div className="dark grid h-[120px] w-[360px] place-items-center" data-island>
            <DynamicIsland mode={mode} sound={false} />
          </div>
        </Tile>

        <Tile id="ts" scale={0.98}>
          <div className="dark flex h-[240px] w-[380px] items-center">
            <ToastStack toasts={[...TOASTS, ...EXTRA].slice(0, toasts)} onDismiss={() => {}} maxVisible={3} sound={false} />
          </div>
        </Tile>

        <Tile id="md" scale={1.3}>
          <div className="dark flex h-[120px] items-end pb-3" data-dock>
            <MagneticDock items={DOCK} defaultActiveId="home" sound={false} />
          </div>
        </Tile>

        <Tile id="sc" scale={1.3}>
          <div className="dark w-[380px]" data-slide-wrap>
            <SlideConfirm
              label="Slide to publish"
              releaseLabel="Release to publish"
              loadingLabel="Publishing…"
              confirmedLabel="Published"
              sound={false}
              onConfirm={() => new Promise((r) => setTimeout(r, 650))}
            />
          </div>
        </Tile>

        <div ref={word} className="pointer-events-none absolute inset-0 grid place-items-center" style={{ opacity: 0 }}>
          <p className="font-display text-[150px] leading-none font-semibold tracking-[-0.045em] text-white">Bender UI</p>
        </div>

        <Cursor ref={cursor} />
      </div>
    </div>
  );
}
