"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Hand,
  Pause,
  Play,
  Plus,
} from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Whorl — Editorial creative studio template with a 3D figure-8 interwoven ribbon,
 * per-character blur-up display typography, tilted sticky print stack, horizontal
 * discipline accordion, flickable client card pile, and curtain-reveal footer with
 * cursor photo trail and infinity text knot.
 *
 * Page structure: skip link, scroll-aware navbar (active section, mobile menu), hero with a
 * headline and two calls to action, client strip, numbers, selected work, services, process,
 * kind words, FAQ and the curtain footer with a full sitemap.
 *
 * Every studio name, project, number and quote is fictional; photography is from Unsplash.
 */

const img = (id: string, w = 900, h = 900) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&h=${h}&q=78`;

const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * True when the reader asked for less motion, but only after the page has mounted. The server cannot know the
 * preference, so the first client render must match what the server sent; the calmer version swaps in right after.
 * (Animations themselves are handled by <MotionConfig reducedMotion="user"> around the page.)
 */
function useStill() {
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return !!reduce && mounted;
}

const TOKENS = {
  canvas: "#EFEDE8",
  stone: "#E6E3DC",
  ink: "#111111",
  muted: "#59554F",
  vermilion: "#FF4D1A",
  vermilionDeep: "#D93D12",
  lime: "#CFF35E",
  blush: "#F4B9C4",
  cobalt: "#2140E8",
  pine: "#24553A",
  hairline: "rgba(17, 17, 17, 0.12)",
} as const;

const RIBBON_TILES: readonly { id: string; tint: string }[] = [
  { id: "1617690032703-f991ed0e0ee6", tint: "#F29BB2" },
  { id: "1776890476418-8b7f4c71c201", tint: "#8CC0E8" },
  { id: "1597011769896-d355e2afcbab", tint: "#B8D4A8" },
  { id: "1694639645181-5349aeee2481", tint: "#2E54C8" },
  { id: "1631248622332-3c49488a8d2f", tint: "#E6B596" },
  { id: "1696254500521-2ab55813c61d", tint: "#D8E06B" },
  { id: "1737706109840-be64e6bbc4b0", tint: "#E87A48" },
  { id: "1524235110797-5a56fe5539af", tint: "#A9C89A" },
  { id: "1653443683319-7b324542f067", tint: "#E598B0" },
  { id: "1481016570479-9eab6349fde7", tint: "#3A5FD9" },
  { id: "1577594955964-d50df414b8ff", tint: "#F08C52" },
  { id: "1733683321694-458cefa326f7", tint: "#C5D19B" },
  { id: "1599137936867-394dff2501a7", tint: "#C7B5E8" },
  { id: "1595550422119-eb1785a44daa", tint: "#E9A785" },
  { id: "1643116713931-a9577d6e0b9b", tint: "#89B9D9" },
  { id: "1653443658457-f78c48564f80", tint: "#DF92A8" },
  { id: "1737706109831-18c4ea1e64fc", tint: "#E4C86E" },
  { id: "1716471330463-f475b00f0506", tint: "#629D7A" },
];

const PROJECTS = [
  {
    no: "01",
    year: "2024",
    title: "Neon Hours",
    body: "A beauty campaign shot after midnight and cut for vertical screens.",
    tag: "Beauty",
    image: "1653443658457-f78c48564f80",
    thumb: "1653443683319-7b324542f067",
    bg: TOKENS.lime,
    fg: TOKENS.ink,
    pillBg: TOKENS.ink,
    pillFg: TOKENS.lime,
    tilt: -1.15,
  },
  {
    no: "02",
    year: "2025",
    title: "Maison Vermeil",
    body: "Packaging and still life for a ceramic house that glazes exclusively in scarlet.",
    tag: "Ceramics",
    image: "1694639645181-5349aeee2481",
    thumb: "1776890476418-8b7f4c71c201",
    bg: TOKENS.blush,
    fg: TOKENS.ink,
    pillBg: TOKENS.ink,
    pillFg: TOKENS.blush,
    tilt: 0.95,
  },
  {
    no: "03",
    year: "2025",
    title: "Desert Rally",
    body: "A launch film, custom type and paddock kit for an independent motorsport club.",
    tag: "Motorsport",
    image: "1737706109840-be64e6bbc4b0",
    thumb: "1737706109831-18c4ea1e64fc",
    bg: TOKENS.vermilionDeep,
    fg: "#FFFFFF",
    pillBg: "#FFFFFF",
    pillFg: TOKENS.vermilionDeep,
    tilt: -1.05,
  },
  {
    no: "04",
    year: "2026",
    title: "Lumen & Co",
    body: "A full rebrand that turned a quiet botanical skincare line into a cobalt icon.",
    tag: "Skincare",
    image: "1524235110797-5a56fe5539af",
    thumb: "1599137936867-394dff2501a7",
    bg: TOKENS.cobalt,
    fg: "#FFFFFF",
    pillBg: "#FFFFFF",
    pillFg: TOKENS.cobalt,
    tilt: 0.85,
  },
] as const;

const DISCIPLINES = [
  {
    no: "01",
    title: "Brand identity",
    body: "Names, marks and full visual systems with a bend you can spot from across the street.",
    tags: ["Naming", "Logo", "Guidelines", "Packaging"],
    image: "1577594955964-d50df414b8ff",
    bg: TOKENS.ink,
  },
  {
    no: "02",
    title: "Motion & film",
    body: "Launch films, idents and kinetic loops that make people stop scrolling mid-thumb.",
    tags: ["Direction", "3D", "Edit", "Sound"],
    image: "1595550422119-eb1785a44daa",
    bg: TOKENS.cobalt,
  },
  {
    no: "03",
    title: "Websites",
    body: "Expressive, tactile digital flagships your team can actually ship and update in-house.",
    tags: ["Design", "Motion", "Build", "CMS"],
    image: "1643116713931-a9577d6e0b9b",
    bg: TOKENS.vermilionDeep,
  },
  {
    no: "04",
    title: "Campaigns",
    body: "One unmistakable idea carried across stills, film and social so it lands everywhere at once.",
    tags: ["Art direction", "Stills", "Social", "Launch"],
    image: "1716471330463-f475b00f0506",
    bg: TOKENS.pine,
  },
] as const;

const TESTIMONIALS = [
  {
    quote:
      "They turned a sleepy swimwear label into the brand everyone screenshots. Sales doubled before summer even started.",
    name: "Inès Carvalho",
    role: "Brand Director, Maré Swim",
    image: "1597175848600-5ef8d4d15c30",
    bg: TOKENS.lime,
    fg: TOKENS.ink,
  },
  {
    quote:
      "Bold without ever being loud for the sake of it. Every single twist came with a commercial reason behind it.",
    name: "Marco Bellini",
    role: "CMO, Desert Rally",
    image: "1737706109831-18c4ea1e64fc",
    bg: TOKENS.blush,
    fg: TOKENS.ink,
  },
  {
    quote:
      "Our launch film did more in seven days than our paid social ads managed all of last quarter.",
    name: "Aiko Tanaka",
    role: "Head of Brand, Lumen & Co",
    image: "1618481212122-7ddab34f8453",
    bg: TOKENS.cobalt,
    fg: "#FFFFFF",
  },
  {
    quote:
      "Fast, sharp and completely fearless. Their directors felt like part of our own studio from day one.",
    name: "Rosa Mendes",
    role: "Founder, Maison Vermeil",
    image: "1696254500521-2ab55813c61d",
    bg: TOKENS.vermilionDeep,
    fg: "#FFFFFF",
  },
  {
    quote:
      "People still write to ask who built our site six months after launch. Best creative investment we have made.",
    name: "Henrik Lindqvist",
    role: "Creative Lead, Nord Press",
    image: "1481016570479-9eab6349fde7",
    bg: TOKENS.pine,
    fg: "#FFFFFF",
  },
] as const;

/* ------------------------------------------- micro-interaction primitives */

function DiagonalArrow({ className }: { className?: string }) {
  return (
    <span className={cn("relative inline-grid overflow-hidden", className)}>
      <ArrowUpRight className="h-full w-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-full group-hover:-translate-y-full" />
      <ArrowUpRight className="absolute inset-0 h-full w-full -translate-x-full translate-y-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0 group-hover:translate-y-0" />
    </span>
  );
}

/** A small numbered label that opens a section, so every section starts the same way. */
function Eyebrow({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <p
      className="mb-5 flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.16em]"
      style={{ color: TOKENS.muted }}
    >
      <span className="tabular-nums text-[#111111]">{n}</span>
      <span aria-hidden="true" className="h-px w-8 bg-[#111111]/30" />
      {children}
    </p>
  );
}

/** Per-character blur-up heading reveal matching Framer's appear choreography. */
function BlurHeading({
  text,
  as: Tag = "h2",
  className,
}: {
  text: string;
  as?: "h1" | "h2" | "h3";
  className?: string;
}) {
  const reduce = useStill();
  const words = text.split(" ");
  let charCounter = 0;

  if (reduce) {
    return <Tag className={className}>{text}</Tag>;
  }

  return (
    <Tag aria-label={text} className={className}>
      {words.map((word, wi) => (
        <span key={wi} className="inline-block whitespace-nowrap">
          {Array.from(word).map((ch, ci) => {
            const idx = charCounter++;
            return (
              <motion.span
                key={ci}
                aria-hidden="true"
                initial={{ opacity: 0.001, y: 36, filter: "blur(8px)" }}
                whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                viewport={{ once: true, amount: 0.35 }}
                transition={{
                  duration: 0.72,
                  delay: idx * 0.02,
                  ease: EASE_OUT,
                }}
                className="inline-block will-change-[transform,opacity,filter]"
              >
                {ch}
              </motion.span>
            );
          })}
          {wi < words.length - 1 && "\u00A0"}
        </span>
      ))}
    </Tag>
  );
}

/* ------------------------------------------------------------- navigation */

const NAV_LINKS = [
  { id: "about", label: "Studio" },
  { id: "work", label: "Work" },
  { id: "services", label: "Services" },
  { id: "process", label: "Process" },
  { id: "faq", label: "FAQ" },
] as const;

const SECTION_IDS = ["top", ...NAV_LINKS.map((l) => l.id)] as const;

/** Which section the reader is in, so the navbar can show it. The footer ("contact") counts once you reach the bottom. */
function useActiveSection(ids: readonly string[]) {
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    const els = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries
          .filter((e) => e.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          )[0];
        if (hit) setActive(hit.target.id);
      },
      { rootMargin: "-38% 0px -56% 0px" },
    );
    els.forEach((el) => io.observe(el));
    const nearEnd = () => {
      if (
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 120
      )
        setActive("contact");
    };
    window.addEventListener("scroll", nearEnd, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", nearEnd);
    };
  }, [ids]);
  return active;
}

function NavLink({
  id,
  label,
  active,
}: {
  id: string;
  label: string;
  active: boolean;
}) {
  return (
    <a
      href={`#${id}`}
      aria-current={active ? "true" : undefined}
      className="group relative inline-flex h-10 items-center rounded-full px-4 text-[14px] font-medium text-[#111111] outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
    >
      {active && (
        <motion.span
          layoutId="whorl-nav-pill"
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
          className="absolute inset-0 rounded-full bg-[#111111]/[0.07]"
        />
      )}
      <span className="relative inline-flex h-5 overflow-hidden">
        <span className="inline-block transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full">
          {label}
        </span>
        <span
          aria-hidden="true"
          className="absolute inset-x-0 top-full inline-block text-[#D93D12] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-full"
        >
          {label}
        </span>
      </span>
    </a>
  );
}

function Navbar() {
  const { scrollY, scrollYProgress } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstRef = useRef<HTMLAnchorElement>(null);
  const active = useActiveSection(SECTION_IDS);
  const barOn = scrolled || open;

  useMotionValueEvent(scrollY, "change", (v) => setScrolled(v > 24));
  useEffect(() => setScrolled(window.scrollY > 24), []);

  // the menu: lock the page behind it, move focus into it, close with Escape or by growing the window
  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    firstRef.current?.focus();
    const mq = window.matchMedia("(min-width: 768px)");
    const grow = () => mq.matches && setOpen(false);
    mq.addEventListener("change", grow);
    return () => {
      html.style.overflow = prev;
      mq.removeEventListener("change", grow);
    };
  }, [open]);

  const close = (refocus = false) => {
    setOpen(false);
    if (refocus) toggleRef.current?.focus();
  };

  return (
    <motion.header
      initial={{ opacity: 0, y: -18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.8, delay: 0.2, ease: EASE_OUT }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) close(true);
      }}
      className="fixed inset-x-0 top-0 z-50"
    >
      <div
        className="relative border-b transition-[background-color,border-color] duration-300"
        style={{
          backgroundColor: barOn
            ? "rgba(239, 237, 232, 0.92)"
            : "rgba(239, 237, 232, 0)",
          borderColor: barOn ? TOKENS.hairline : "transparent",
          backdropFilter: barOn ? "blur(18px) saturate(1.25)" : "none",
          WebkitBackdropFilter: barOn ? "blur(18px) saturate(1.25)" : "none",
        }}
      >
        <div
          className={cn(
            "mx-auto flex max-w-[1360px] items-center justify-between gap-4 px-4 transition-[height] duration-300 sm:px-8",
            scrolled ? "h-[60px]" : "h-[76px]",
          )}
        >
          <a
            href="#top"
            className="font-display text-[24px] font-bold tracking-[-0.04em] text-[#111111] outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-4 focus-visible:ring-offset-[#EFEDE8]"
          >
            whorl<sup className="ml-0.5 text-[12px] font-semibold">®</sup>
          </a>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 md:flex"
          >
            {NAV_LINKS.map((l) => (
              <NavLink
                key={l.id}
                id={l.id}
                label={l.label}
                active={active === l.id}
              />
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href="#contact"
              className="group hidden h-[46px] items-center gap-3 rounded-full bg-[#111111] pl-5 pr-1.5 text-[14px] font-medium text-white outline-none transition-transform duration-200 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EFEDE8] sm:inline-flex"
            >
              <span>Start a project</span>
              <span
                className="grid h-8 w-8 place-items-center rounded-full text-white transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110"
                style={{ backgroundColor: TOKENS.vermilion }}
              >
                <DiagonalArrow className="h-3.5 w-3.5" />
              </span>
            </a>

            <button
              ref={toggleRef}
              type="button"
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
              aria-controls="whorl-mobile-menu"
              onClick={() => setOpen((o) => !o)}
              className="grid size-11 place-items-center rounded-full border text-[#111111] outline-none transition-colors hover:bg-white/60 focus-visible:ring-2 focus-visible:ring-[#111111] md:hidden"
              style={{ borderColor: TOKENS.hairline }}
            >
              <span className="relative block h-3 w-5">
                <span
                  className={cn(
                    "absolute left-0 top-0 h-[2px] w-full rounded bg-[#111111] transition-transform duration-300",
                    open && "translate-y-[5px] rotate-45",
                  )}
                />
                <span
                  className={cn(
                    "absolute bottom-0 left-0 h-[2px] w-full rounded bg-[#111111] transition-transform duration-300",
                    open && "-translate-y-[5px] -rotate-45",
                  )}
                />
              </span>
            </button>
          </div>
        </div>

        {scrolled && (
          <motion.div
            aria-hidden="true"
            style={{
              scaleX: scrollYProgress,
              backgroundColor: TOKENS.vermilion,
            }}
            className="absolute inset-x-0 -bottom-px h-[2px] origin-left"
          />
        )}

        <AnimatePresence>
          {open && (
            <motion.div
              key="scrim"
              aria-hidden="true"
              onClick={() => close()}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="fixed inset-0 -z-10 bg-[#111111]/35 md:hidden"
            />
          )}
          {open && (
            <motion.nav
              key="sheet"
              id="whorl-mobile-menu"
              aria-label="Menu"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28, ease: EASE_OUT }}
              className="absolute inset-x-0 top-full border-b px-4 pb-7 pt-2 md:hidden"
              style={{
                backgroundColor: TOKENS.canvas,
                borderColor: TOKENS.hairline,
              }}
            >
              {NAV_LINKS.map((l, i) => (
                <a
                  key={l.id}
                  ref={i === 0 ? firstRef : undefined}
                  href={`#${l.id}`}
                  onClick={() => close()}
                  aria-current={active === l.id ? "true" : undefined}
                  className="flex items-baseline justify-between border-b py-4 font-display text-[32px] font-semibold tracking-[-0.03em] text-[#111111] outline-none focus-visible:text-[#D93D12]"
                  style={{ borderColor: TOKENS.hairline }}
                >
                  <span>{l.label}</span>
                  <span
                    className="text-[13px] font-medium tabular-nums"
                    style={{ color: TOKENS.muted }}
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </a>
              ))}
              <a
                href="#contact"
                onClick={() => close()}
                className="mt-6 flex h-14 items-center justify-between rounded-full bg-[#111111] pl-6 pr-2 text-[16px] font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2"
              >
                Start a project
                <span
                  className="grid size-10 place-items-center rounded-full text-white"
                  style={{ backgroundColor: TOKENS.vermilion }}
                >
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </a>
              <p className="mt-5 text-[13px]" style={{ color: TOKENS.muted }}>
                hello@whorl.studio
              </p>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </motion.header>
  );
}

/* ---------------------------------- hero: 3D figure-8 interwoven ribbon */

function sampleLemniscate(u: number, rx: number, ry: number) {
  const sinU = Math.sin(u);
  const cosU = Math.cos(u);
  const sin2U = Math.sin(2 * u);

  // Base infinity curve before -8.5deg editorial pretzel tilt
  const x0 = rx * sinU;
  const y0 = -ry * sin2U;

  const tilt = -0.148;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  const x = x0 * ct - y0 * st;
  const y = x0 * st + y0 * ct;

  // z > 0 on the front bottom-left -> top-right crossover; z < 0 on the back crossover
  const z = cosU + 0.24 * (y0 / Math.max(1, ry));
  return { x, y, z, sinU, sin2U };
}

function FigureEightRibbon({ paused }: { paused: boolean }) {
  const reduce = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const shadeRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const phaseRef = useRef(0);
  const velRef = useRef(0.22); // radians/sec steady drift
  const stretchRef = useRef(0);
  const dragRef = useRef<{
    x: number;
    y: number;
    t: number;
  } | null>(null);
  const sizeRef = useRef({ w: 1200, h: 680 });

  const layoutCards = useCallback(() => {
    const { w, h } = sizeRef.current;
    const isNarrow = w < 640;
    let rx = Math.min(w * (isNarrow ? 0.43 : 0.39), 535);
    let ry = Math.min(h * (isNarrow ? 0.29 : 0.33), rx * 0.52);
    let baseW = Math.max(62, Math.min(132, rx * 0.245));
    // The tilt lifts the outer bends, so the ribbon is taller than ry alone. When the stage is short (a laptop with
    // a hero headline under it), shrink the whole ribbon evenly so no tile is ever cut off at the top or bottom.
    const reach = ry + rx * 0.148 + baseW * 1.18 * 0.56;
    const fit = Math.min(1, (h / 2 - 6) / reach);
    rx *= fit;
    ry *= fit;
    baseW *= fit;
    const baseH = baseW * 1.18;

    const count = RIBBON_TILES.length;
    const eps = 0.025;
    const stretch = 1 + stretchRef.current * 0.05;

    for (let i = 0; i < count; i++) {
      const el = cardRefs.current[i];
      if (!el) continue;

      const u = (i / count) * Math.PI * 2 + phaseRef.current;
      const p = sampleLemniscate(u, rx * stretch, ry);
      const pNext = sampleLemniscate(u + eps, rx * stretch, ry);
      const pPrev = sampleLemniscate(u - eps, rx * stretch, ry);

      const tx = pNext.x - pPrev.x;
      const ty = pNext.y - pPrev.y;
      const rotZ = (Math.atan2(ty, tx) * 180) / Math.PI;

      // 3D ribbon twist & foreshortening around the outer lobes
      const rotX = p.sinU * 26;
      const rotY = -p.sin2U * 20;
      const scale = 0.88 + p.z * 0.22;

      // Wordmark sits at z-index 50; front strand (z > 0.08) weaves OVER it, back strand UNDER it
      const zIdx = Math.max(10, Math.min(90, Math.round(50 + p.z * 28)));

      el.style.width = `${baseW}px`;
      el.style.height = `${baseH}px`;
      el.style.zIndex = String(zIdx);
      el.style.transform = `translate3d(${p.x - baseW / 2}px, ${p.y - baseH / 2}px, 0px) perspective(900px) rotateZ(${rotZ.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) scale(${scale.toFixed(3)})`;

      const shade = shadeRefs.current[i];
      if (shade) {
        const dim = Math.max(0, Math.min(0.32, (0.25 - p.z) * 0.22));
        shade.style.opacity = dim.toFixed(3);
      }
    }
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      sizeRef.current = {
        w: rect.width || 1200,
        h: rect.height || 680,
      };
      layoutCards();
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [layoutCards]);

  useAnimationFrame((_, dt) => {
    const sec = Math.min(0.05, dt / 1000);
    if (!dragRef.current) {
      const targetVel = reduce || paused ? 0 : 0.22;
      velRef.current += (targetVel - velRef.current) * Math.min(1, sec * 3.2);
      phaseRef.current += velRef.current * sec;
      stretchRef.current += (0 - stretchRef.current) * Math.min(1, sec * 7);
    }
    layoutCards();
  });

  return (
    <div
      ref={stageRef}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragRef.current = { x: e.clientX, y: e.clientY, t: performance.now() };
      }}
      onPointerMove={(e) => {
        const d = dragRef.current;
        if (!d) return;
        const dx = e.clientX - d.x;
        const dy = e.clientY - d.y;
        const now = performance.now();
        const dtMs = Math.max(8, now - d.t);
        const deltaPhase = dx * 0.0042 - dy * 0.0022;
        phaseRef.current += deltaPhase;
        velRef.current = Math.max(
          -3.2,
          Math.min(3.2, (deltaPhase / dtMs) * 1000),
        );
        stretchRef.current = Math.max(
          -1,
          Math.min(1, stretchRef.current * 0.7 + Math.hypot(dx, dy) * 0.015),
        );
        d.x = e.clientX;
        d.y = e.clientY;
        d.t = now;
      }}
      onPointerUp={() => {
        dragRef.current = null;
      }}
      onPointerCancel={() => {
        dragRef.current = null;
      }}
      role="img"
      aria-label="Interactive figure-eight ribbon of studio portraits weaving around the whorl wordmark. Drag to pull the ribbon."
      className="relative flex h-full w-full cursor-grab items-center justify-center overflow-hidden touch-none select-none active:cursor-grabbing"
    >
      {/* Mid-depth giant wordmark (z-index 50 so front ribbon passes over & back ribbon passes under) */}
      <motion.p
        aria-hidden="true"
        initial={{ opacity: 0, scale: 0.94, filter: "blur(10px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 1.0, ease: EASE_OUT }}
        style={{ zIndex: 50 }}
        className="pointer-events-none relative font-display text-[clamp(76px,18vw,248px)] font-bold leading-[0.86] tracking-[-0.04em] text-[#111111]"
      >
        whorl
      </motion.p>

      {/* 3D ribbon cards centered on (0,0) of stage */}
      <motion.div
        initial={{ opacity: 0, scale: 0.88 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.15, delay: 0.08, ease: EASE_OUT }}
        className="pointer-events-none absolute inset-0"
      >
        <div className="absolute top-1/2 left-1/2 h-0 w-0">
          {RIBBON_TILES.map((tile, i) => (
            <div
              key={tile.id}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              style={{ backgroundColor: tile.tint }}
              className="absolute top-0 left-0 overflow-hidden rounded-[16px] shadow-[0_16px_34px_-14px_rgba(17,17,17,0.34)] will-change-transform"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img(tile.id, 340, 400)}
                alt=""
                draggable={false}
                className="h-full w-full object-cover"
              />
              <span
                ref={(el) => {
                  shadeRefs.current[i] = el;
                }}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[#111111] opacity-0"
              />
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

function Hero() {
  const [paused, setPaused] = useState(false);

  return (
    <section
      id="top"
      className="relative flex h-[100svh] min-h-[720px] max-h-[1060px] flex-col justify-between overflow-hidden pt-[76px] pb-8 sm:pb-10"
    >
      <div className="relative min-h-0 flex-1">
        <FigureEightRibbon paused={paused} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, delay: 0.45, ease: EASE_OUT }}
        className="relative z-30 mx-auto w-full max-w-[1360px] px-4 sm:px-8"
      >
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-[680px]">
            <p
              className="mb-4 inline-flex items-center gap-2.5 rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium text-[#111111]"
              style={{
                backgroundColor: "rgba(255, 255, 255, 0.6)",
                borderColor: TOKENS.hairline,
              }}
            >
              <span className="relative flex size-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500/60 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-600" />
              </span>
              Booking new projects
            </p>
            <h1 className="text-balance font-display text-[clamp(28px,3.3vw,46px)] font-semibold leading-[1.08] tracking-[-0.03em] text-[#111111]">
              Brand, motion and digital for companies that refuse to be
              forgettable.
            </h1>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <a
                href="#contact"
                className="group inline-flex h-[52px] items-center gap-3.5 rounded-full bg-[#111111] pl-6 pr-1.5 text-[15px] font-medium text-white outline-none transition-transform duration-200 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EFEDE8]"
              >
                Start a project
                <span
                  className="grid size-10 place-items-center rounded-full text-white transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110"
                  style={{ backgroundColor: TOKENS.vermilion }}
                >
                  <DiagonalArrow className="h-4 w-4" />
                </span>
              </a>
              <a
                href="#work"
                className="inline-flex h-[52px] items-center rounded-full border px-6 text-[15px] font-medium text-[#111111] outline-none transition-colors hover:bg-white/70 focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-2 focus-visible:ring-offset-[#EFEDE8]"
                style={{ borderColor: "rgba(17, 17, 17, 0.2)" }}
              >
                See our work
              </a>
            </div>
          </div>

          <div className="hidden flex-col items-end gap-5 lg:flex">
            <div className="flex items-center gap-2">
              <span
                className="inline-flex items-center gap-2 rounded-full border px-4 py-2.5 text-[13px] font-medium text-[#111111] backdrop-blur-sm"
                style={{
                  backgroundColor: "rgba(255, 255, 255, 0.76)",
                  borderColor: "rgba(17, 17, 17, 0.08)",
                }}
              >
                <Hand className="h-3.5 w-3.5" />
                Drag to pull the ribbon
              </span>
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                aria-label={
                  paused ? "Play ribbon motion" : "Pause ribbon motion"
                }
                className="grid h-10 w-10 cursor-pointer place-items-center rounded-full border text-[#111111] outline-none backdrop-blur-sm transition-colors hover:bg-white focus-visible:ring-2 focus-visible:ring-[#111111]"
                style={{
                  backgroundColor: "rgba(255, 255, 255, 0.76)",
                  borderColor: "rgba(17, 17, 17, 0.08)",
                }}
              >
                {paused ? (
                  <Play className="h-3.5 w-3.5" />
                ) : (
                  <Pause className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
            <a
              href="#about"
              className="group inline-flex items-center gap-2.5 text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
              style={{ color: TOKENS.muted }}
            >
              <span className="transition-colors group-hover:text-[#111111]">
                Scroll to explore
              </span>
              <span
                className="grid h-10 w-10 place-items-center rounded-full border text-[#111111] transition-transform duration-300 group-hover:translate-y-0.5"
                style={{ borderColor: "rgba(17, 17, 17, 0.16)" }}
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </span>
            </a>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

/* ------------------------------------------------ clients and the numbers */

const CLIENTS = [
  { name: "Maré Swim", style: "text-[26px] font-bold tracking-[-0.045em]" },
  { name: "DESERT RALLY", style: "text-[17px] font-semibold tracking-[0.2em]" },
  {
    name: "Lumen & Co",
    style: "text-[26px] font-semibold italic tracking-[-0.025em]",
  },
  {
    name: "Maison Vermeil",
    style: "text-[24px] font-medium tracking-[-0.01em]",
  },
  { name: "NORD PRESS", style: "text-[17px] font-bold tracking-[0.14em]" },
  {
    name: "halcyon",
    style: "text-[28px] font-bold lowercase tracking-[-0.06em]",
  },
  {
    name: "Fable & Sons",
    style: "text-[24px] font-semibold tracking-[-0.035em]",
  },
  { name: "ORBIT AUDIO", style: "text-[16px] font-medium tracking-[0.24em]" },
] as const;

function ClientStrip() {
  const reduce = useStill();
  const row = (hidden: boolean) =>
    CLIENTS.map((c) => (
      <li
        key={c.name + (hidden ? "-b" : "")}
        aria-hidden={hidden || undefined}
        className={cn(
          "shrink-0 whitespace-nowrap font-display text-[#111111]/70",
          c.style,
        )}
      >
        {c.name}
      </li>
    ));

  return (
    <section
      aria-label="Clients"
      className="border-y py-8 sm:py-10"
      style={{ borderColor: TOKENS.hairline }}
    >
      <div className="mx-auto flex max-w-[1360px] flex-col gap-6 px-4 sm:px-8 lg:flex-row lg:items-center lg:gap-14">
        <p
          className="shrink-0 text-[13px] font-medium"
          style={{ color: TOKENS.muted }}
        >
          Trusted by teams at
        </p>
        {reduce ? (
          <ul className="flex flex-wrap items-center gap-x-10 gap-y-4">
            {row(false)}
          </ul>
        ) : (
          <div className="relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
            <motion.ul
              animate={{ x: ["0%", "-50%"] }}
              transition={{ duration: 42, ease: "linear", repeat: Infinity }}
              className="flex w-max items-center gap-14 pr-14"
            >
              {row(false)}
              {row(true)}
            </motion.ul>
          </div>
        )}
      </div>
    </section>
  );
}

function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const reduce = useReducedMotion();
  const [n, setN] = useState(to);
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (reduce) return;
    setN(0);
    setArmed(true);
  }, [reduce]);
  useEffect(() => {
    if (!armed || !inView) return;
    const c = animate(0, to, {
      duration: 1.7,
      ease: EASE_OUT,
      onUpdate: (v) => setN(Math.round(v)),
    });
    return () => c.stop();
  }, [armed, inView, to]);
  return (
    <span ref={ref} aria-label={`${to}${suffix}`}>
      <span aria-hidden="true" className="tabular-nums">
        {n}
        {suffix}
      </span>
    </span>
  );
}

const STATS = [
  {
    value: 140,
    suffix: "+",
    label: "Brands launched",
    note: "since we started in 2017",
  },
  {
    value: 32,
    suffix: "",
    label: "Awards won",
    note: "across design and film juries",
  },
  {
    value: 9,
    suffix: " yrs",
    label: "Independent",
    note: "no holding company, no layers",
  },
  {
    value: 96,
    suffix: "%",
    label: "Clients return",
    note: "for a second project",
  },
] as const;

function Stats() {
  return (
    <section
      aria-label="The studio in numbers"
      className="mx-auto max-w-[1360px] px-4 pb-28 sm:px-8 sm:pb-36"
    >
      <ul
        className="grid grid-cols-2 border-y lg:grid-cols-4"
        style={{ borderColor: TOKENS.hairline }}
      >
        {STATS.map((st, i) => (
          <li
            key={st.label}
            className={cn(
              "px-3 py-9 sm:px-8 sm:py-12",
              i % 2 === 1 && "border-l",
              i > 0 && "lg:border-l",
              i >= 2 && "border-t lg:border-t-0",
            )}
            style={{ borderColor: TOKENS.hairline }}
          >
            <p className="font-display text-[clamp(44px,5.6vw,84px)] font-bold leading-none tracking-[-0.045em] text-[#111111]">
              <CountUp to={st.value} suffix={st.suffix} />
            </p>
            <p className="mt-4 text-[15px] font-semibold text-[#111111]">
              {st.label}
            </p>
            <p
              className="mt-1 text-[14px] leading-[1.45]"
              style={{ color: TOKENS.muted }}
            >
              {st.note}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ----------------------------------------- section 2: studio manifesto */

function InlineVisualPill({
  id,
  tint,
  delay,
}: {
  id: string;
  tint: string;
  delay: number;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.span
      initial={{ opacity: 0, scale: 0.38, rotate: -10 }}
      whileInView={{ opacity: 1, scale: 1, rotate: 0 }}
      whileHover={reduce ? undefined : { scale: 1.08, rotate: 3 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{
        type: "spring",
        stiffness: 260,
        damping: 18,
        delay,
      }}
      style={{ backgroundColor: tint }}
      className="mx-1.5 inline-block h-[0.82em] w-[1.75em] translate-y-[0.1em] overflow-hidden rounded-full align-baseline shadow-[0_10px_24px_-10px_rgba(17,17,17,0.35)]"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={img(id, 280, 140)}
        alt=""
        className="h-full w-full object-cover"
      />
    </motion.span>
  );
}

function ManifestoWord({ word, startIdx }: { word: string; startIdx: number }) {
  const reduce = useStill();
  if (reduce) return <span className="inline-block">{word}</span>;
  return (
    <span className="inline-block whitespace-nowrap">
      {Array.from(word).map((ch, i) => (
        <motion.span
          key={i}
          aria-hidden="true"
          initial={{ opacity: 0.001, y: 36, filter: "blur(8px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{
            duration: 0.72,
            delay: (startIdx + i) * 0.017,
            ease: EASE_OUT,
          }}
          className="inline-block"
        >
          {ch}
        </motion.span>
      ))}
    </span>
  );
}

function Manifesto() {
  return (
    <section
      id="about"
      className="mx-auto max-w-[1180px] px-5 pt-32 pb-28 sm:px-8 sm:pt-44 sm:pb-36"
    >
      <div className="mb-8 flex justify-center">
        <Eyebrow n="01">Studio</Eyebrow>
      </div>
      <h2
        aria-label="We twist ideas into brands that people can’t stop talking about."
        className="text-balance text-center font-display text-[clamp(36px,4.9vw,68px)] font-semibold leading-[1.13] tracking-[-0.035em] text-[#111111]"
      >
        <ManifestoWord word="We" startIdx={0} />{" "}
        <InlineVisualPill
          id="1653443683319-7b324542f067"
          tint="#F4B9C4"
          delay={0.08}
        />{" "}
        <ManifestoWord word="twist" startIdx={3} />{" "}
        <ManifestoWord word="ideas" startIdx={8} />{" "}
        <ManifestoWord word="into" startIdx={13} />{" "}
        <ManifestoWord word="brands" startIdx={17} />{" "}
        <InlineVisualPill
          id="1694639645181-5349aeee2481"
          tint="#2140E8"
          delay={0.28}
        />{" "}
        <ManifestoWord word="that" startIdx={23} />{" "}
        <ManifestoWord word="people" startIdx={27} />{" "}
        <ManifestoWord word="can’t" startIdx={33} />{" "}
        <ManifestoWord word="stop" startIdx={38} />{" "}
        <InlineVisualPill
          id="1599137936867-394dff2501a7"
          tint="#D7C8F2"
          delay={0.48}
        />{" "}
        <ManifestoWord word="talking" startIdx={42} />{" "}
        <ManifestoWord word="about." startIdx={49} />
      </h2>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.8, delay: 0.2, ease: EASE_OUT }}
        className="mt-20 flex flex-col justify-between gap-8 sm:mt-24 sm:flex-row sm:items-end"
      >
        <p
          className="max-w-[470px] text-[17px] leading-[1.55] tracking-[-0.01em]"
          style={{ color: TOKENS.muted }}
        >
          Whorl is an independent studio of designers, directors and developers.
          We build identities, films and websites with a little bend in them —
          the kind people screenshot and send to a friend.
        </p>

        <a
          href="#contact"
          className="group inline-flex items-center gap-3.5 font-display text-[20px] font-semibold tracking-[-0.02em] text-[#111111] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
        >
          <span>Meet the studio</span>
          <span className="grid h-11 w-11 place-items-center rounded-full bg-[#111111] text-white transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-106">
            <DiagonalArrow className="h-4 w-4" />
          </span>
        </a>
      </motion.div>
    </section>
  );
}

/* -------------------------- section 3: tilted sticky selected work stack */

function ProjectCard({
  project,
  index,
  total,
  progress,
}: {
  project: (typeof PROJECTS)[number];
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const reduce = useStill();
  const start = index / total;
  const scale = useTransform(
    progress,
    [start, 1],
    [1, 1 - (total - 1 - index) * 0.028],
  );

  return (
    <div
      className="mb-14 last:mb-0 md:sticky md:mb-20"
      style={{ top: 96 + index * 10 }}
    >
      <motion.article
        style={{
          backgroundColor: project.bg,
          color: project.fg,
          scale: reduce ? 1 : scale,
          rotate: reduce ? 0 : project.tilt,
        }}
        className="group mx-auto grid origin-top overflow-hidden rounded-[32px] p-3.5 shadow-[0_26px_64px_-22px_rgba(17,17,17,0.2)] md:h-[620px] md:grid-cols-[1.85fr_1fr] md:gap-5"
      >
        {/* Left full-bleed editorial image */}
        <div className="relative min-h-[280px] overflow-hidden rounded-[22px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img(project.image, 1280, 960)}
            alt={`${project.title} — ${project.tag}`}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.035]"
          />
          <span
            className="absolute top-4 left-4 rounded-full px-3.5 py-1.5 text-[13px] font-medium tabular-nums text-[#111111] backdrop-blur-md"
            style={{ backgroundColor: "rgba(239, 237, 232, 0.88)" }}
          >
            {project.year}
          </span>
        </div>

        {/* Right editorial metadata column */}
        <div className="flex flex-col justify-between p-4 sm:p-6 md:py-5 md:pr-6 md:pl-2">
          <div className="flex items-start justify-between">
            <span className="font-display text-[20px] font-semibold tabular-nums">
              {project.no}
            </span>
            <span className="h-[98px] w-[78px] overflow-hidden rounded-[14px] shadow-[0_12px_26px_-10px_rgba(0,0,0,0.36)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] [transform:rotate(5deg)] group-hover:scale-105 group-hover:[transform:rotate(9deg)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img(project.thumb, 220, 280)}
                alt=""
                className="h-full w-full object-cover"
              />
            </span>
          </div>

          <div className="my-8 md:my-0">
            <h3 className="font-display text-[clamp(36px,4.2vw,54px)] font-bold leading-[1.0] tracking-[-0.035em]">
              {project.title}
            </h3>
            <p className="mt-3.5 max-w-[330px] text-[15.5px] leading-[1.5] opacity-85">
              {project.body}
            </p>
          </div>

          <div className="flex items-center justify-between">
            <span
              style={{
                backgroundColor: project.pillBg,
                color: project.pillFg,
              }}
              className="rounded-full px-4 py-1.5 text-[13px] font-medium"
            >
              {project.tag}
            </span>

            <a
              href="#contact"
              aria-label={`Inspect ${project.title}`}
              style={{
                backgroundColor: project.pillBg,
                color: project.pillFg,
              }}
              className="grid h-12 w-12 place-items-center rounded-full transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-106 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
            >
              <DiagonalArrow className="h-4.5 w-4.5" />
            </a>
          </div>
        </div>
      </motion.article>
    </div>
  );
}

function SelectedWork() {
  const stackRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: stackRef,
    offset: ["start start", "end end"],
  });

  return (
    <section
      id="work"
      className="mx-auto max-w-[1360px] px-4 pt-10 pb-32 sm:px-8 sm:pb-44"
    >
      <div
        className="mb-14 flex flex-wrap items-end justify-between gap-6 border-b pb-7 sm:mb-16"
        style={{ borderColor: TOKENS.hairline }}
      >
        <div>
          <Eyebrow n="02">Work</Eyebrow>
          <BlurHeading
            text="Selected work"
            className="font-display text-[clamp(48px,7.2vw,100px)] font-bold leading-[0.94] tracking-[-0.04em] text-[#111111]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <p
            className="max-w-[210px] text-[14px] leading-[1.45]"
            style={{ color: TOKENS.muted }}
          >
            Four of our favourite twists from the last two years.
          </p>
          <a
            href="#contact"
            style={{ borderColor: "rgba(17, 17, 17, 0.18)" }}
            className="inline-flex h-11 items-center rounded-full border px-5 text-[14px] font-medium text-[#111111] transition-colors hover:bg-[#111111] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
          >
            All projects
          </a>
        </div>
      </div>

      <div ref={stackRef}>
        {PROJECTS.map((p, i) => (
          <ProjectCard
            key={p.no}
            project={p}
            index={i}
            total={PROJECTS.length}
            progress={scrollYProgress}
          />
        ))}
      </div>
    </section>
  );
}

/* --------------------- section 4: horizontal color-pillar accordion */

function Services() {
  const [active, setActive] = useState(0);
  const reduce = useReducedMotion();

  return (
    <section
      id="services"
      className="mx-auto max-w-[1360px] px-4 pt-8 pb-32 sm:px-8 sm:pb-44"
    >
      <div className="mb-12 flex flex-wrap items-end justify-between gap-6 sm:mb-14">
        <div>
          <Eyebrow n="03">Services</Eyebrow>
          <BlurHeading
            text="Things we twist"
            className="font-display text-[clamp(48px,7.2vw,100px)] font-bold leading-[0.94] tracking-[-0.04em] text-[#111111]"
          />
        </div>
        <p
          className="max-w-[280px] text-[15px] leading-[1.5]"
          style={{ color: TOKENS.muted }}
        >
          Four disciplines under one roof, so your brand, film and website
          finally speak the same language.
        </p>
      </div>

      <div className="flex flex-col gap-3 md:h-[550px] md:flex-row">
        {DISCIPLINES.map((item, i) => {
          const isOpen = active === i;
          return (
            <motion.button
              key={item.no}
              type="button"
              layout={!reduce}
              onClick={() => setActive(i)}
              onMouseEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              aria-expanded={isOpen}
              transition={{
                type: "spring",
                stiffness: 220,
                damping: 26,
                mass: 1,
              }}
              style={{
                backgroundColor: item.bg,
                flexGrow: isOpen ? 4.35 : 1,
              }}
              className="relative min-h-[112px] cursor-pointer overflow-hidden rounded-[28px] text-left text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111] md:min-h-0 md:basis-0"
            >
              {/* Underlying editorial photograph */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img(item.image, 1100, 900)}
                alt=""
                className={cn(
                  "absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
                  isOpen ? "scale-100" : "scale-105",
                )}
              />

              {/* Dark readability scrim when expanded */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/78 via-black/22 to-black/15"
              />

              {/* Solid pillar color fill that fades out smoothly when expanded */}
              <span
                aria-hidden="true"
                style={{ backgroundColor: item.bg }}
                className={cn(
                  "pointer-events-none absolute inset-0 transition-opacity duration-400",
                  isOpen ? "opacity-0" : "opacity-100",
                )}
              />

              {/* Foreground content */}
              <span className="relative z-10 flex h-full flex-col justify-between p-6 sm:p-7">
                <span className="flex w-full items-center justify-between">
                  <span className="font-display text-[20px] font-semibold tabular-nums">
                    {item.no}
                  </span>
                  <span className="grid h-9.5 w-9.5 place-items-center rounded-full border border-white/35">
                    <Plus
                      className={cn(
                        "h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                        isOpen && "rotate-45",
                      )}
                    />
                  </span>
                </span>

                <span className="mt-6 block">
                  <span
                    className={cn(
                      "block font-display font-semibold tracking-[-0.03em] transition-all duration-300",
                      isOpen
                        ? "text-[clamp(28px,3.2vw,42px)] leading-[1.04]"
                        : "max-w-[9ch] text-[21px] leading-[1.14]",
                    )}
                  >
                    {item.title}
                  </span>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.span
                        initial={{ opacity: 0, y: 12 }}
                        animate={{
                          opacity: 1,
                          y: 0,
                          transition: {
                            duration: 0.35,
                            delay: 0.12,
                            ease: EASE_OUT,
                          },
                        }}
                        exit={{ opacity: 0, transition: { duration: 0.15 } }}
                        className="block max-w-[440px]"
                      >
                        <span className="mt-2.5 block text-[15px] leading-[1.5] text-white/88">
                          {item.body}
                        </span>
                        <span className="mt-4 flex flex-wrap gap-2">
                          {item.tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full border border-white/30 bg-white/12 px-3.5 py-1.5 text-[12.5px] font-medium backdrop-blur-md"
                            >
                              {tag}
                            </span>
                          ))}
                        </span>
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
              </span>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}

/* --------------------- section 5: warm stone flickable testimonial pile */

const PILE_OFFSETS = [
  { x: 0, y: 0, rotate: 0, scale: 1 },
  { x: 14, y: 14, rotate: 2.6, scale: 0.965 },
  { x: -10, y: 26, rotate: -2.8, scale: 0.93 },
  { x: 8, y: 36, rotate: 3.6, scale: 0.895 },
] as const;

function KindWords() {
  const [deck, setDeck] = useState<number[]>(() =>
    TESTIMONIALS.map((_, i) => i),
  );
  const reduce = useStill();
  const dragX = useMotionValue(0);
  const dragRotate = useTransform(dragX, [-220, 0, 220], [-11, 0, 11]);

  const topIdx = deck[0];

  const cycleNext = () => {
    setDeck((d) => [...d.slice(1), d[0]]);
  };
  const cyclePrev = () => {
    setDeck((d) => [d[d.length - 1], ...d.slice(0, -1)]);
  };

  return (
    <section
      style={{ backgroundColor: TOKENS.stone }}
      className="relative py-28 sm:py-36"
    >
      <div className="mx-auto grid max-w-[1280px] items-center gap-14 px-5 sm:px-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
        {/* Left editorial intro & pagination */}
        <div>
          <Eyebrow n="05">Clients</Eyebrow>
          <BlurHeading
            text="Kind words, said loudly."
            className="font-display text-[clamp(42px,5vw,64px)] font-bold leading-[0.98] tracking-[-0.035em] text-[#111111]"
          />
          <p
            className="mt-5 max-w-[380px] text-[16px] leading-[1.55]"
            style={{ color: TOKENS.muted }}
          >
            Every client gets a colour, a card and the last word. Flick one off
            the pile to read the next.
          </p>

          <div className="mt-9 flex items-center gap-4">
            <button
              type="button"
              onClick={cyclePrev}
              aria-label="Previous testimonial"
              style={{ borderColor: "rgba(17, 17, 17, 0.18)" }}
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border text-[#111111] transition-colors hover:bg-[#111111] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>

            <span className="min-w-[64px] text-center text-[14px] font-medium tabular-nums text-[#111111]">
              {String(topIdx + 1).padStart(2, "0")}
              <span style={{ color: TOKENS.muted }}>
                {" "}
                / {String(TESTIMONIALS.length).padStart(2, "0")}
              </span>
            </span>

            <button
              type="button"
              onClick={cycleNext}
              aria-label="Next testimonial"
              style={{ borderColor: "rgba(17, 17, 17, 0.18)" }}
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border text-[#111111] transition-colors hover:bg-[#111111] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#111111]"
            >
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Right draggable 5-card colored stack */}
        <div aria-live="polite" className="relative h-[430px] sm:h-[360px]">
          {deck
            .slice(0, 4)
            .reverse()
            .map((cardIdx) => {
              const item = TESTIMONIALS[cardIdx];
              const depth = deck.indexOf(cardIdx);
              const pose = PILE_OFFSETS[depth];
              const isTop = depth === 0;

              return (
                <motion.figure
                  key={cardIdx}
                  layout={!reduce}
                  initial={false}
                  animate={{
                    x: pose.x,
                    y: pose.y,
                    rotate: pose.rotate,
                    scale: pose.scale,
                    zIndex: 10 - depth,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 290,
                    damping: 25,
                  }}
                  style={{
                    backgroundColor: item.bg,
                    color: item.fg,
                    ...(isTop && !reduce
                      ? { x: dragX, rotate: dragRotate }
                      : {}),
                  }}
                  drag={isTop && !reduce ? "x" : false}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.85}
                  onDragEnd={(_, info) => {
                    dragX.set(0);
                    if (info.offset.x < -95 || info.velocity.x < -380) {
                      cycleNext();
                    } else if (info.offset.x > 95 || info.velocity.x > 380) {
                      cyclePrev();
                    }
                  }}
                  className={cn(
                    "absolute inset-x-0 top-0 grid gap-6 rounded-[28px] p-5 shadow-[0_24px_54px_-22px_rgba(17,17,17,0.32)] select-none sm:h-[328px] sm:grid-cols-[195px_1fr] sm:p-6",
                    isTop
                      ? "cursor-grab active:cursor-grabbing"
                      : "pointer-events-none",
                  )}
                >
                  <span className="block h-[155px] overflow-hidden rounded-[18px] sm:h-full">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img(item.image, 420, 540)}
                      alt={item.name}
                      draggable={false}
                      className="h-full w-full object-cover"
                    />
                  </span>

                  <span className="flex flex-col justify-between py-1">
                    <blockquote className="font-display text-[clamp(19px,2.05vw,26px)] font-semibold leading-[1.18] tracking-[-0.025em]">
                      <span
                        aria-hidden="true"
                        className="mr-1 font-display text-[1.35em] leading-none opacity-65"
                      >
                        “
                      </span>
                      {item.quote}
                    </blockquote>

                    <figcaption className="mt-5 text-[14px]">
                      <span className="block font-semibold">{item.name}</span>
                      <span className="block opacity-75">{item.role}</span>
                    </figcaption>
                  </span>
                </motion.figure>
              );
            })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------- how we work */

const STEPS = [
  {
    no: "01",
    title: "Discover",
    when: "Week 1",
    body: "A working session with the people who know the business best. We listen, audit what exists and agree on what success looks like before anyone opens a design tool.",
    outputs: ["Workshop", "Audit", "Brief"],
  },
  {
    no: "02",
    title: "Define",
    when: "Weeks 2–3",
    body: "We turn what we heard into a point of view: who you are for, what you sound like and the one idea everything else hangs from.",
    outputs: ["Positioning", "Mood", "Roadmap"],
  },
  {
    no: "03",
    title: "Design",
    when: "Weeks 4–8",
    body: "The making. You see work early and often, in rounds small enough to steer, so nothing arrives as a surprise at the end.",
    outputs: ["Identity", "Motion", "Prototype"],
  },
  {
    no: "04",
    title: "Deliver",
    when: "Weeks 9–10",
    body: "Launch, handover and the tools to keep it consistent. We stay on call for the first month, because launches never go exactly to plan.",
    outputs: ["Launch kit", "Handover", "Support"],
  },
] as const;

function Process() {
  return (
    <section
      id="process"
      className="mx-auto max-w-[1360px] px-4 py-28 sm:px-8 sm:py-40"
    >
      <div className="grid gap-14 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-28">
            <Eyebrow n="04">Process</Eyebrow>
            <BlurHeading
              text="How a project unfolds"
              className="font-display text-[clamp(40px,5.2vw,72px)] font-bold leading-[0.98] tracking-[-0.04em] text-[#111111]"
            />
            <p
              className="mt-6 max-w-[400px] text-[17px] leading-[1.55]"
              style={{ color: TOKENS.muted }}
            >
              Four clear stages, one team from first call to launch. Most
              projects take about ten weeks from start to finish.
            </p>
            <a
              href="#contact"
              className="group mt-8 inline-flex items-center gap-3.5 font-display text-[18px] font-semibold tracking-[-0.02em] text-[#111111] outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-4 focus-visible:ring-offset-[#EFEDE8]"
            >
              <span>Book a discovery call</span>
              <span className="grid size-11 place-items-center rounded-full bg-[#111111] text-white transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105">
                <DiagonalArrow className="h-4 w-4" />
              </span>
            </a>
          </div>
        </div>

        <ol className="lg:col-span-7">
          {STEPS.map((st, i) => (
            <motion.li
              key={st.no}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={{ duration: 0.7, delay: i * 0.04, ease: EASE_OUT }}
              className={cn(
                "group border-t py-8 sm:py-10",
                i === STEPS.length - 1 && "border-b",
              )}
              style={{ borderColor: TOKENS.hairline }}
            >
              <div className="grid grid-cols-[48px_1fr] gap-x-4 sm:grid-cols-[72px_1fr_auto] sm:gap-x-6">
                <span
                  className="pt-2 font-display text-[15px] font-semibold tabular-nums"
                  style={{ color: TOKENS.muted }}
                >
                  {st.no}
                </span>
                <div>
                  <h3 className="font-display text-[clamp(30px,3.6vw,46px)] font-semibold leading-[1.02] tracking-[-0.035em] text-[#111111] transition-colors duration-300 group-hover:text-[#D93D12]">
                    {st.title}
                  </h3>
                  <p
                    className="mt-3 max-w-[540px] text-[16px] leading-[1.6]"
                    style={{ color: TOKENS.muted }}
                  >
                    {st.body}
                  </p>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {st.outputs.map((o) => (
                      <li
                        key={o}
                        className="rounded-full border px-3.5 py-1.5 text-[12.5px] font-medium text-[#111111]"
                        style={{ borderColor: "rgba(17, 17, 17, 0.16)" }}
                      >
                        {o}
                      </li>
                    ))}
                  </ul>
                </div>
                <span className="mt-1 hidden self-start whitespace-nowrap rounded-full bg-[#111111] px-3.5 py-1.5 text-[12.5px] font-medium tabular-nums text-white sm:block">
                  {st.when}
                </span>
              </div>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- the FAQ */

const FAQS = [
  {
    q: "How much does a project cost?",
    a: "Identity projects usually start around $25k and full websites around $40k. After a free thirty-minute call we send a fixed quote with the scope and the schedule, so the number you see is the number you pay.",
  },
  {
    q: "How long does a project take?",
    a: "A brand identity takes six to eight weeks, a website eight to twelve and a campaign four to six. If you have a hard date, tell us first and we will work backwards from it.",
  },
  {
    q: "Do you work with early-stage companies?",
    a: "Yes. About a third of our clients are pre-launch. We offer a compact two-week sprint (name, mark and a one-page site) for teams who need to look credible quickly and will grow into the rest.",
  },
  {
    q: "Who will I actually work with?",
    a: "The people you meet on the first call are the people who do the work. Every project has one lead who is your single point of contact from the first workshop to the last handover.",
  },
  {
    q: "Can we hire you for just one thing?",
    a: "Of course. A film, a site or a packaging range can each stand alone. We will tell you honestly if we think another piece would make it work harder.",
  },
  {
    q: "What happens after launch?",
    a: "You get the files, the guidelines and a recorded walkthrough for your team. We stay on call for thirty days, and many clients move to a light monthly retainer once the new work is live.",
  },
] as const;

function Faq() {
  const reduce = useReducedMotion();
  const uid = useId().replace(/:/g, "");
  const [open, setOpen] = useState(0);
  return (
    <section
      id="faq"
      className="mx-auto max-w-[1360px] px-4 pb-36 pt-28 sm:px-8 sm:pb-48 sm:pt-36"
    >
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <Eyebrow n="06">FAQ</Eyebrow>
          <BlurHeading
            text="Good questions"
            className="font-display text-[clamp(40px,5.2vw,72px)] font-bold leading-[0.98] tracking-[-0.04em] text-[#111111]"
          />
          <p
            className="mt-6 max-w-[360px] text-[17px] leading-[1.55]"
            style={{ color: TOKENS.muted }}
          >
            Not here? Write to{" "}
            <a
              href="mailto:hello@whorl.studio"
              className="font-medium text-[#111111] underline decoration-[#111111]/30 underline-offset-4 transition-colors hover:decoration-[#D93D12] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111]"
            >
              hello@whorl.studio
            </a>{" "}
            and we will answer within one working day.
          </p>
        </div>

        <div className="lg:col-span-7">
          {FAQS.map((f, i) => {
            const isOpen = open === i;
            return (
              <div
                key={f.q}
                className={cn("border-t", i === FAQS.length - 1 && "border-b")}
                style={{ borderColor: TOKENS.hairline }}
              >
                <h3>
                  <button
                    type="button"
                    id={`${uid}-q${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`${uid}-a${i}`}
                    onClick={() => setOpen(isOpen ? -1 : i)}
                    className="group flex w-full items-center justify-between gap-6 py-6 text-left font-display text-[clamp(19px,2vw,24px)] font-semibold leading-[1.2] tracking-[-0.02em] text-[#111111] outline-none focus-visible:ring-2 focus-visible:ring-[#111111] focus-visible:ring-offset-4 focus-visible:ring-offset-[#EFEDE8]"
                  >
                    <span className="transition-colors duration-300 group-hover:text-[#D93D12]">
                      {f.q}
                    </span>
                    <span
                      className={cn(
                        "grid size-10 shrink-0 place-items-center rounded-full border transition-colors duration-300",
                        isOpen
                          ? "border-[#111111] bg-[#111111] text-white"
                          : "text-[#111111] group-hover:bg-[#111111] group-hover:text-white",
                      )}
                      style={
                        isOpen
                          ? undefined
                          : { borderColor: "rgba(17, 17, 17, 0.2)" }
                      }
                    >
                      <Plus
                        className={cn(
                          "h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
                          isOpen && "rotate-45",
                        )}
                      />
                    </span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={`${uid}-a${i}`}
                      role="region"
                      aria-labelledby={`${uid}-q${i}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={
                        reduce
                          ? { opacity: 0, transition: { duration: 0 } }
                          : { height: 0, opacity: 0 }
                      }
                      transition={{ duration: 0.38, ease: EASE_OUT }}
                      className="overflow-hidden"
                    >
                      <p
                        className="max-w-[620px] pb-7 pr-14 text-[16px] leading-[1.65]"
                        style={{ color: TOKENS.muted }}
                      >
                        {f.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------ section 6: curtain-reveal dark footer + cursor trail + knot loop */

interface TrailPhoto {
  key: number;
  x: number;
  y: number;
  rotate: number;
  photoId: string;
}

function InfinityTextKnot() {
  const uid = useId().replace(/:/g, "");
  const pathId = `knot-${uid}`;
  const textRef = useRef<SVGTextPathElement | null>(null);
  const reduce = useReducedMotion();
  const offsetRef = useRef(0);

  useAnimationFrame((_, dt) => {
    if (reduce || !textRef.current) return;
    offsetRef.current = (offsetRef.current + (dt / 1000) * 3.2) % 50;
    textRef.current.setAttribute(
      "startOffset",
      `${-offsetRef.current.toFixed(2)}%`,
    );
  });

  const phrase =
    "Let’s twist something new ✦ hello@whorl.studio ✦ Let’s twist something new ✦ hello@whorl.studio ✦ Let’s twist something new ✦ hello@whorl.studio ✦ ";

  // Smooth closed lemniscate figure-8 Bezier loop across 1200x440
  const knotD =
    "M 600,220 C 760,36 1120,36 1120,220 C 1120,404 760,404 600,220 C 440,36 80,36 80,220 C 80,404 440,404 600,220 Z";

  return (
    <div className="relative mx-auto my-6 flex w-full max-w-[1160px] items-center justify-center py-4">
      <svg
        viewBox="0 0 1200 440"
        aria-hidden="true"
        className="h-auto w-full max-h-[min(380px,32svh)] select-none"
      >
        <defs>
          <path id={pathId} d={knotD} />
        </defs>

        {/* Thick twisted figure-8 ribbon band */}
        <use
          href={`#${pathId}`}
          fill="none"
          stroke="#FF4D1A"
          strokeWidth="54"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <text
          fill="#111111"
          fontSize="26"
          fontWeight="700"
          letterSpacing="1.2"
          dominantBaseline="central"
          className="font-display"
        >
          <textPath ref={textRef} href={`#${pathId}`} startOffset="0%">
            {phrase}
          </textPath>
        </text>
      </svg>

      {/* Center CTA anchored over the infinity crossover */}
      <a
        href="mailto:hello@whorl.studio"
        className="group absolute inline-flex h-[54px] items-center gap-3.5 rounded-full bg-[#EFEDE8] pl-6 pr-2 text-[15px] font-semibold text-[#111111] shadow-[0_18px_44px_rgba(0,0,0,0.55)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
      >
        <span>Start a project</span>
        <span
          style={{ backgroundColor: TOKENS.vermilion }}
          className="grid h-10 w-10 place-items-center rounded-full text-white"
        >
          <DiagonalArrow className="h-4 w-4" />
        </span>
      </a>
    </div>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: readonly (readonly [string, string])[];
}) {
  return (
    <div>
      <p className="mb-3.5 text-[12px] font-semibold uppercase tracking-[0.14em] text-white/45">
        {title}
      </p>
      <ul className="space-y-2.5 text-[14px] text-white/80">
        {links.map(([label, href]) => (
          <li key={label}>
            <a
              href={href}
              className="transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              {label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CurtainFooter() {
  const reduce = useReducedMotion();
  const footerRef = useRef<HTMLElement>(null);
  const lastPosRef = useRef<{ x: number; y: number }>({ x: -999, y: -999 });
  const seqRef = useRef(0);
  const [trail, setTrail] = useState<TrailPhoto[]>([]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const dist = Math.hypot(x - lastPosRef.current.x, y - lastPosRef.current.y);
    if (dist < 72) return;

    lastPosRef.current = { x, y };
    const key = ++seqRef.current;
    const tile = RIBBON_TILES[key % RIBBON_TILES.length];
    const rotate = ((key * 37) % 18) - 9;

    setTrail((prev) => [
      ...prev.slice(-6),
      { key, x, y, rotate, photoId: tile.id },
    ]);
    window.setTimeout(() => {
      setTrail((prev) => prev.filter((item) => item.key !== key));
    }, 760);
  };

  return (
    <footer
      id="contact"
      ref={footerRef}
      onPointerMove={handlePointerMove}
      style={{ backgroundColor: TOKENS.ink }}
      className="relative overflow-hidden text-white lg:fixed lg:inset-x-0 lg:bottom-0 lg:z-0 lg:flex lg:h-[100svh] lg:min-h-[640px] lg:flex-col lg:justify-between"
    >
      {/* Interactive cursor image trail */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
      >
        <AnimatePresence>
          {trail.map((t) => (
            <motion.div
              key={t.key}
              initial={{ opacity: 0, scale: 0.55, rotate: t.rotate - 4 }}
              animate={{ opacity: 0.92, scale: 1, rotate: t.rotate }}
              exit={{ opacity: 0, scale: 0.72 }}
              transition={{ duration: 0.32, ease: EASE_OUT }}
              style={{ left: t.x - 54, top: t.y - 68 }}
              className="absolute h-[136px] w-[108px] overflow-hidden rounded-[14px] shadow-[0_18px_38px_rgba(0,0,0,0.55)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img(t.photoId, 240, 300)}
                alt=""
                className="h-full w-full object-cover"
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Contact and sitemap */}
      <div className="relative z-20 mx-auto grid w-full max-w-[1360px] gap-10 px-5 pt-24 sm:px-8 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:pt-28">
        <div>
          <p className="text-[14px] text-white/60">Got an idea?</p>
          <a
            href="mailto:hello@whorl.studio"
            className="mt-1 inline-block font-display text-[clamp(26px,3vw,40px)] font-bold tracking-[-0.03em] text-white transition-colors hover:text-[#FF4D1A] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            hello@whorl.studio
          </a>
          <p className="mt-3 max-w-[360px] text-[14px] leading-[1.55] text-white/55">
            Tell us what you are making and when it has to exist. We reply
            within one working day.
          </p>
        </div>

        <nav
          aria-label="Footer"
          className="grid grid-cols-2 gap-x-8 gap-y-8 sm:grid-cols-3"
        >
          <FooterColumn
            title="Explore"
            links={[
              ["Studio", "#about"],
              ["Work", "#work"],
              ["Services", "#services"],
              ["Process", "#process"],
              ["FAQ", "#faq"],
            ]}
          />
          <FooterColumn
            title="Studio"
            links={[
              ["Careers", "#contact"],
              ["Journal", "#contact"],
              ["Press kit", "#contact"],
            ]}
          />
          <FooterColumn
            title="Follow"
            links={[
              ["Instagram", "#contact"],
              ["LinkedIn", "#contact"],
              ["Behance", "#contact"],
              ["Dribbble", "#contact"],
            ]}
          />
        </nav>
      </div>

      {/* Center figure-8 infinity text knot */}
      <div className="relative z-20 px-4 sm:px-8">
        <InfinityTextKnot />
      </div>

      {/* Small print */}
      <div className="relative z-20 mx-auto flex w-full max-w-[1360px] flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-white/10 px-5 py-6 text-[13px] text-white/60 sm:px-8">
        <span>© 2026 Whorl Studio</span>

        <div className="flex flex-wrap items-center gap-6">
          {["Privacy", "Terms", "Cookies"].map((label) => (
            <a
              key={label}
              href="#contact"
              className="transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              {label}
            </a>
          ))}
        </div>

        <a
          href="#top"
          className="font-medium text-white/80 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          Back to top ↑
        </a>
      </div>
    </footer>
  );
}

/* --------------------------------------------------------- full template */

export default function WhorlTemplate() {
  useEffect(() => {
    const html = document.documentElement;
    const prevBehavior = html.style.scrollBehavior;
    const prevPadding = html.style.scrollPaddingTop;
    html.style.scrollBehavior = "smooth";
    html.style.scrollPaddingTop = "72px"; // anchors stop below the navbar, not under it
    return () => {
      html.style.scrollBehavior = prevBehavior;
      html.style.scrollPaddingTop = prevPadding;
    };
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div
        style={{ backgroundColor: TOKENS.canvas }}
        className="min-h-screen overflow-x-clip text-[#111111] selection:bg-[#FF4D1A] selection:text-white"
      >
        <a
          href="#whorl-main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-[#111111] focus:px-5 focus:py-3 focus:text-[14px] focus:font-medium focus:text-white"
        >
          Skip to content
        </a>
        <Navbar />

        {/* Main opaque stage slides up like a theater curtain to reveal the fixed dark footer on desktop */}
        <main
          id="whorl-main"
          tabIndex={-1}
          style={{ backgroundColor: TOKENS.canvas }}
          className="relative z-10 shadow-[0_28px_70px_rgba(0,0,0,0.38)] outline-none"
        >
          <Hero />
          <ClientStrip />
          <Manifesto />
          <Stats />
          <SelectedWork />
          <Services />
          <Process />
          <KindWords />
          <Faq />
        </main>

        {/* Curtain reveal spacer matching the fixed footer height on large screens */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden lg:block lg:h-[100svh] lg:min-h-[640px]"
        />

        <CurtainFooter />
      </div>
    </MotionConfig>
  );
}
