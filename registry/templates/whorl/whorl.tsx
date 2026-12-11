"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useTransform,
  type MotionValue,
} from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Hand, MoveDown } from "lucide-react";
import { cn } from "@/lib/utils";

/*
 * Whorl: a loud one-page site for an independent creative studio.
 * Every name, project, quote and number is made up. Photos are from Unsplash (free licence).
 * Fonts: the page uses the site's display face through the `font-display` class; swap in your own.
 */

const img = (id: string, w = 800, h = 800) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&h=${h}&q=72`;

const C = {
  bone: "#f1ede6",
  ink: "#141313",
  violet: "#6d5cff",
  butter: "#ffd65c",
  coral: "#ff6a45",
  teal: "#0e8a7d",
  blush: "#ffb8d0",
};

const RING = [
  "1617690032703-f991ed0e0ee6",
  "1776890476418-8b7f4c71c201",
  "1597011769896-d355e2afcbab",
  "1694639645181-5349aeee2481",
  "1631248622332-3c49488a8d2f",
  "1696254500521-2ab55813c61d",
  "1737706109840-be64e6bbc4b0",
  "1524235110797-5a56fe5539af",
  "1653443683319-7b324542f067",
  "1481016570479-9eab6349fde7",
  "1557053910-d9eadeed1c58",
  "1577594955964-d50df414b8ff",
  "1733683321694-458cefa326f7",
  "1599137936867-394dff2501a7",
  "1595550422119-eb1785a44daa",
  "1643116713931-a9577d6e0b9b",
];

const WORK = [
  {
    no: "01",
    year: "2026",
    title: "Afterglow",
    body: "A beauty campaign lit entirely by neon, shot in one night and cut for vertical screens.",
    tag: "Beauty",
    image: "1653443658457-f78c48564f80",
    thumb: "1653443683319-7b324542f067",
    bg: C.violet,
    fg: "#fff",
  },
  {
    no: "02",
    year: "2025",
    title: "Kiln & Co.",
    body: "Packaging and still life for a ceramics studio that glazes everything in one bold colour.",
    tag: "Packaging",
    image: "1694639645181-5349aeee2481",
    thumb: "1776890476418-8b7f4c71c201",
    bg: C.butter,
    fg: C.ink,
  },
  {
    no: "03",
    year: "2025",
    title: "Saturday Club",
    body: "Launch identity and lookbook for a menswear label that refuses to dress quietly.",
    tag: "Fashion",
    image: "1737706109840-be64e6bbc4b0",
    thumb: "1737706109831-18c4ea1e64fc",
    bg: C.coral,
    fg: C.ink,
  },
  {
    no: "04",
    year: "2024",
    title: "Fizz Lab",
    body: "A drinks brand with a lab-coat sense of humour: name, bottles, and a site that bubbles.",
    tag: "Identity",
    image: "1524235110797-5a56fe5539af",
    thumb: "1599137936867-394dff2501a7",
    bg: C.teal,
    fg: "#fff",
  },
];

const SERVICES = [
  {
    title: "Brand identity",
    body: "Names, marks and whole systems with a twist people notice from across the street.",
    tags: ["Naming", "Logo", "Type", "Guidelines"],
    image: "1577594955964-d50df414b8ff",
    bg: C.ink,
  },
  {
    title: "Motion & film",
    body: "Launch films, loops and brand motion that make people stop scrolling.",
    tags: ["Launch films", "Loops", "3D"],
    image: "1595550422119-eb1785a44daa",
    bg: C.violet,
  },
  {
    title: "Websites",
    body: "Fast, playful sites your team can actually update, designed and built in-house.",
    tags: ["Design", "Build", "CMS"],
    image: "1643116713931-a9577d6e0b9b",
    bg: C.coral,
  },
  {
    title: "Campaigns",
    body: "One loud idea carried across print, film and the feed so it lands everywhere at once.",
    tags: ["Concept", "Art direction", "Social"],
    image: "1716471330463-f475b00f0506",
    bg: C.teal,
  },
];

const QUOTES = [
  { quote: "They took a sleepy swimwear label and made it the thing everyone screenshotted that summer.", name: "Lena Okafor", role: "Founder, Tidepool", image: "1597175848600-5ef8d4d15c30", bg: C.butter },
  { quote: "Bold without being loud for the sake of it. Every decision came with a reason.", name: "Marco Bellini", role: "CMO, Saturday Club", image: "1737706109831-18c4ea1e64fc", bg: C.blush },
  { quote: "Our launch film did more in a week than our ads did all quarter.", name: "Aiko Tanaka", role: "Head of Brand, Fizz Lab", image: "1618481212122-7ddab34f8453", bg: "#b9f0d8" },
  { quote: "Fast, funny and fearless. The team felt like ours from day one.", name: "Rosa Mendes", role: "Director, Kiln & Co.", image: "1557053910-d9eadeed1c58", bg: "#c9c2ff" },
];

/* ------------------------------------------------------------------ nav */

function Nav() {
  return (
    <header className="fixed inset-x-0 top-3 z-50 px-3 sm:top-4 sm:px-5">
      <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between rounded-full bg-white/75 pl-5 pr-2 shadow-[0_0_0_1px_rgba(20,19,19,0.06),0_10px_30px_-18px_rgba(20,19,19,0.35)] backdrop-blur-xl">
        <a href="#top" className="font-display text-[20px] font-bold tracking-[-0.05em] text-[#141313]">
          whorl<span style={{ color: C.coral }}>°</span>
        </a>
        <nav className="hidden items-center gap-7 text-[14px] text-[#141313]/75 md:flex">
          {["Work", "Services", "Studio", "Contact"].map((l) => (
            <a key={l} href={`#${l.toLowerCase()}`} className="transition-colors hover:text-[#141313]">
              {l}
            </a>
          ))}
        </nav>
        <a
          href="#contact"
          className="group inline-flex h-10 items-center gap-2 rounded-full bg-[#141313] pl-4 pr-1.5 text-[13.5px] font-semibold text-white transition-transform active:scale-[0.97]"
        >
          Start a project
          <span className="grid h-7 w-7 place-items-center rounded-full transition-transform duration-300 group-hover:rotate-45" style={{ background: C.coral }}>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </span>
        </a>
      </div>
    </header>
  );
}

/* ----------------------------------------------------------- hero wheel */

function RingTile({ id, index, count, radius, spin }: { id: string; index: number; count: number; radius: number; spin: MotionValue<number> }) {
  const base = (index / count) * 360;
  const w = index % 3 === 0 ? 0.34 : index % 3 === 1 ? 0.28 : 0.31;
  const size = Math.round(radius * w * 1.55);
  // Each tile hangs off the rim, pointing outward, and turns with the wheel.
  const rotate = useTransform(spin, (s) => base + s);
  return (
    <motion.div
      style={{ rotate, width: 0, height: 0 }}
      className="absolute left-1/2 top-1/2"
    >
      <div
        className="absolute overflow-hidden rounded-[22%] shadow-[0_14px_30px_-14px_rgba(20,19,19,0.45)]"
        style={{ width: size, height: size * 1.18, left: -size / 2, top: -radius - (size * 1.18) / 2 }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={img(id, 360, 420)} alt="" draggable={false} className="h-full w-full object-cover" />
      </div>
    </motion.div>
  );
}

function Wheel() {
  const reduce = useReducedMotion();
  const box = useRef<HTMLDivElement>(null);
  const [radius, setRadius] = useState(260);
  const spin = useMotionValue(0);
  const vel = useRef(-6); // degrees per second, the idle drift
  const drag = useRef<{ a: number; s: number; t: number; last: number } | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setRadius(Math.min(e.contentRect.width, e.contentRect.height) * 0.36));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useAnimationFrame((_, dt) => {
    if (reduce || drag.current) return;
    // Coast after a flick, then settle back to the slow idle drift.
    vel.current += (-6 - vel.current) * Math.min(1, (dt / 1000) * 1.4);
    spin.set(spin.get() + vel.current * (dt / 1000));
  });

  const angle = (e: React.PointerEvent) => {
    const r = box.current!.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  };

  return (
    <div
      ref={box}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        const a = angle(e);
        drag.current = { a, s: spin.get(), t: performance.now(), last: a };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        const a = angle(e);
        let delta = a - d.last;
        if (delta > 180) delta -= 360;
        if (delta < -180) delta += 360;
        const now = performance.now();
        vel.current = (delta / Math.max(1, now - d.t)) * 1000;
        d.t = now;
        d.last = a;
        spin.set(spin.get() + delta);
      }}
      onPointerUp={() => {
        drag.current = null;
        vel.current = Math.max(-900, Math.min(900, vel.current));
      }}
      onPointerCancel={() => (drag.current = null)}
      className="relative h-full w-full cursor-grab touch-none select-none active:cursor-grabbing"
      aria-label="A wheel of recent work. Drag to spin it."
      role="img"
    >
      {RING.map((id, i) => (
        <RingTile key={id} id={id} index={i} count={RING.length} radius={radius} spin={spin} />
      ))}
    </div>
  );
}

function Hero() {
  const reduce = useReducedMotion();
  return (
    <section id="top" className="relative flex min-h-[100svh] flex-col overflow-hidden pt-20">
      <div className="relative min-h-[560px] flex-1">
        <motion.div
          initial={reduce ? false : { opacity: 0, scale: 0.86, rotate: -25 }}
          animate={{ opacity: 1, scale: 1, rotate: 0 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0"
        >
          <Wheel />
        </motion.div>
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <motion.h1
            initial={reduce ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-[clamp(44px,min(10vw,13vh),150px)] font-bold leading-none tracking-[-0.07em] text-[#141313]"
          >
            whorl<span style={{ color: C.coral }}>°</span>
          </motion.h1>
        </div>
      </div>
      <div className="relative mx-auto flex w-full max-w-[1280px] items-end justify-between gap-6 px-5 pb-6 sm:px-8">
        <p className="max-w-[260px] text-[15px] leading-snug text-[#141313]/80">Brand, motion and digital for companies that would rather be talked about.</p>
        <span className="hidden items-center gap-2 rounded-full bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#141313] shadow-[0_0_0_1px_rgba(20,19,19,0.06)] sm:inline-flex">
          <Hand className="h-3.5 w-3.5" /> Drag to spin the wheel
        </span>
        <a href="#studio" className="inline-flex items-center gap-1.5 text-[13px] text-[#141313]/70">
          Scroll <MoveDown className="h-3.5 w-3.5" />
        </a>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------- statement */

function Pill({ id, bg }: { id: string; bg: string }) {
  return (
    <span
      className="mx-[0.12em] inline-block h-[0.78em] w-[1.55em] translate-y-[0.08em] overflow-hidden rounded-full align-baseline shadow-[0_6px_16px_-8px_rgba(20,19,19,0.5)]"
      style={{ background: bg }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={img(id, 220, 110)} alt="" className="h-full w-full object-cover" />
    </span>
  );
}

function Statement() {
  return (
    <section id="studio" className="mx-auto max-w-[1180px] px-5 py-28 sm:px-8 sm:py-36">
      <motion.h2
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-15%" }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="text-balance text-center font-display text-[clamp(34px,5.4vw,76px)] font-semibold leading-[1.08] tracking-[-0.045em] text-[#141313]"
      >
        We <Pill id="1653443683319-7b324542f067" bg={C.violet} /> turn sharp ideas into brands <Pill id="1696254500521-2ab55813c61d" bg={C.butter} /> people keep{" "}
        <Pill id="1617690032703-f991ed0e0ee6" bg={C.blush} /> talking about.
      </motion.h2>
      <div className="mt-16 grid gap-8 sm:grid-cols-[1fr_auto] sm:items-end">
        <p className="max-w-[440px] text-[15.5px] leading-relaxed text-[#141313]/70">
          Whorl is an independent studio of designers, directors and developers in Lisbon. We make identities, films and websites with a little spin in
          them: the kind people screenshot and send to a friend.
        </p>
        <a href="#contact" className="group inline-flex items-center gap-3 text-[15px] font-semibold text-[#141313]">
          Meet the studio
          <span className="grid h-10 w-10 place-items-center rounded-full bg-[#141313] text-white transition-transform duration-300 group-hover:rotate-45">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </a>
      </div>
    </section>
  );
}

/* ---------------------------------------------------- stacked work cards */

function WorkCard({ w, i, total, progress }: { w: (typeof WORK)[number]; i: number; total: number; progress: MotionValue<number> }) {
  const reduce = useReducedMotion();
  // Each card shrinks a touch as the ones after it slide over.
  const start = i / total;
  const scale = useTransform(progress, [start, 1], [1, 1 - (total - i) * 0.035]);
  return (
    <div className="md:sticky" style={{ top: 96 + i * 16 }}>
      <motion.article
        style={reduce ? undefined : { scale, background: w.bg, color: w.fg }}
        className="mx-auto mb-10 grid origin-top overflow-hidden rounded-[30px] p-3 shadow-[0_30px_60px_-30px_rgba(20,19,19,0.45)] md:min-h-[520px] md:grid-cols-[1.45fr_1fr]"
      >
        <div className="relative min-h-[280px] overflow-hidden rounded-[22px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img(w.image, 1200, 900)} alt={`${w.title}, ${w.tag.toLowerCase()} project`} className="absolute inset-0 h-full w-full object-cover" />
          <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[12px] font-semibold text-[#141313] backdrop-blur">{w.year}</span>
        </div>
        <div className="relative flex flex-col p-6 md:p-8">
          <div className="flex items-start justify-between">
            <span className="font-mono text-[13px] opacity-70">{w.no}</span>
            <span className="h-[72px] w-[60px] overflow-hidden rounded-xl shadow-[0_10px_24px_-12px_rgba(0,0,0,0.6)] [transform:rotate(6deg)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img(w.thumb, 160, 200)} alt="" className="h-full w-full object-cover" />
            </span>
          </div>
          <h3 className="mt-auto font-display text-[clamp(40px,5vw,72px)] font-bold leading-[0.92] tracking-[-0.055em]">{w.title}</h3>
          <p className="mt-4 max-w-[340px] text-[14.5px] leading-relaxed opacity-80">{w.body}</p>
          <div className="mt-8 flex items-center justify-between">
            <span className="rounded-full px-3 py-1 text-[12px] font-semibold ring-1 ring-current/30">{w.tag}</span>
            <a
              href="#work"
              aria-label={`Open ${w.title}`}
              className="grid h-12 w-12 place-items-center rounded-full bg-[#141313] text-white transition-transform duration-300 hover:rotate-45"
            >
              <ArrowUpRight className="h-5 w-5" />
            </a>
          </div>
        </div>
      </motion.article>
    </div>
  );
}

function Work() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return (
    <section id="work" className="mx-auto max-w-[1280px] px-4 sm:px-8">
      <div className="mb-10 flex items-end justify-between gap-6">
        <h2 className="font-display text-[clamp(52px,8.5vw,128px)] font-bold leading-[0.88] tracking-[-0.06em] text-[#141313]">
          Selected
          <br />
          work
        </h2>
        <p className="max-w-[220px] pb-2 text-[14px] leading-snug text-[#141313]/60">Four favourites from the last two years. Scroll to flip through.</p>
      </div>
      <div ref={ref}>
        {WORK.map((w, i) => (
          <WorkCard key={w.title} w={w} i={i} total={WORK.length} progress={scrollYProgress} />
        ))}
      </div>
    </section>
  );
}

/* --------------------------------------------------- service columns */

function Services() {
  const [open, setOpen] = useState(0);
  const reduce = useReducedMotion();
  return (
    <section id="services" className="mx-auto max-w-[1280px] px-4 py-28 sm:px-8 sm:py-36">
      <div className="mb-10 flex items-end justify-between gap-6">
        <h2 className="font-display text-[clamp(48px,7vw,104px)] font-bold leading-[0.9] tracking-[-0.06em] text-[#141313]">
          Things we
          <br />
          make <span style={{ color: C.coral }}>loud</span>
        </h2>
        <p className="max-w-[240px] pb-2 text-[14px] leading-snug text-[#141313]/60">Four disciplines under one roof, so your brand, film and website speak the same language.</p>
      </div>
      <div className="flex flex-col gap-2.5 md:h-[480px] md:flex-row">
        {SERVICES.map((s, i) => {
          const on = open === i;
          return (
            <motion.button
              key={s.title}
              type="button"
              layout={!reduce}
              onMouseEnter={() => setOpen(i)}
              onFocus={() => setOpen(i)}
              onClick={() => setOpen(i)}
              aria-expanded={on}
              transition={{ type: "spring", bounce: 0.12, visualDuration: 0.5 }}
              style={{ background: s.bg, flexGrow: on ? 3.4 : 1 }}
              className="relative min-h-[88px] cursor-pointer overflow-hidden rounded-[26px] text-left text-white md:min-h-0 md:basis-0"
            >
              <AnimatePresence>
                {on && (
                  <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} className="absolute inset-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={img(s.image, 1000, 800)} alt="" className="h-full w-full object-cover" />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                  </motion.span>
                )}
              </AnimatePresence>
              <span className="relative flex h-full flex-col justify-end p-6">
                <span className="font-display text-[clamp(24px,2.4vw,36px)] font-bold leading-[0.95] tracking-[-0.04em]">{s.title}</span>
                <AnimatePresence initial={false}>
                  {on && (
                    <motion.span
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0, transition: { delay: 0.15 } }}
                      exit={{ opacity: 0 }}
                      className="block max-w-[440px]"
                    >
                      <span className="mt-2 block text-[14.5px] leading-relaxed text-white/85">{s.body}</span>
                      <span className="mt-4 flex flex-wrap gap-1.5">
                        {s.tags.map((t) => (
                          <span key={t} className="rounded-full bg-white/15 px-2.5 py-1 text-[12px] font-medium backdrop-blur">
                            {t}
                          </span>
                        ))}
                      </span>
                    </motion.span>
                  )}
                </AnimatePresence>
              </span>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}

/* ---------------------------------------------------- quote card stack */

function Quotes() {
  const [order, setOrder] = useState(QUOTES.map((_, i) => i));
  const reduce = useReducedMotion();
  const top = order[0];
  const next = () => {
    setOrder((o) => [...o.slice(1), o[0]]);
  };
  const prev = () => {
    setOrder((o) => [o[o.length - 1], ...o.slice(0, -1)]);
  };
  return (
    <section className="mx-auto grid max-w-[1280px] items-center gap-14 px-5 pb-32 sm:px-8 lg:grid-cols-[0.9fr_1.1fr]">
      <div>
        <h2 className="font-display text-[clamp(48px,6.5vw,96px)] font-bold leading-[0.9] tracking-[-0.06em] text-[#141313]">
          Kind words,
          <br />
          said loudly.
        </h2>
        <p className="mt-6 max-w-[340px] text-[15px] leading-relaxed text-[#141313]/65">Every client gets a colour, a card and the last word. Flick through the pile.</p>
        <div className="mt-8 flex items-center gap-3">
          <button type="button" onClick={prev} aria-label="Previous quote" className="grid h-11 w-11 cursor-pointer place-items-center rounded-full ring-1 ring-[#141313]/20 transition-colors hover:bg-[#141313] hover:text-white">
            <ArrowLeft className="h-4 w-4" />
          </button>
          <span className="w-14 text-center font-mono text-[13px] tabular-nums text-[#141313]/70">
            {String(top + 1).padStart(2, "0")} / {String(QUOTES.length).padStart(2, "0")}
          </span>
          <button type="button" onClick={next} aria-label="Next quote" className="grid h-11 w-11 cursor-pointer place-items-center rounded-full text-white transition-transform active:scale-95" style={{ background: C.coral }}>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="relative h-[380px] sm:h-[340px]" aria-live="polite">
        {order
          .slice(0, 3)
          .reverse()
          .map((qi) => {
            const q = QUOTES[qi];
            const depth = order.indexOf(qi);
            return (
              <motion.figure
                key={qi}
                layout={!reduce}
                initial={false}
                animate={{ y: depth * 18, x: depth * 14, rotate: depth === 0 ? 0 : depth % 2 ? 3 : -3, scale: 1 - depth * 0.04, zIndex: 3 - depth }}
                transition={{ type: "spring", bounce: 0.2, visualDuration: 0.45 }}
                drag={depth === 0 && !reduce ? "x" : false}
                dragSnapToOrigin
                onDragEnd={(_, info) => {
                  if (info.offset.x < -90) next();
                  else if (info.offset.x > 90) prev();
                }}
                className={cn("absolute inset-x-0 top-0 grid cursor-grab gap-5 rounded-[26px] p-5 shadow-[0_24px_50px_-26px_rgba(20,19,19,0.5)] active:cursor-grabbing sm:grid-cols-[180px_1fr]", depth > 0 && "pointer-events-none")}
                style={{ background: q.bg }}
              >
                <span className="block h-[160px] overflow-hidden rounded-[18px] sm:h-full">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img(q.image, 360, 440)} alt="" draggable={false} className="h-full w-full object-cover" />
                </span>
                <span className="flex flex-col justify-between py-1 text-[#141313]">
                  <blockquote className="font-display text-[clamp(20px,2.1vw,28px)] font-semibold leading-[1.15] tracking-[-0.03em]">
                    <span className="mr-1 text-[1.4em] leading-none">“</span>
                    {q.quote}
                  </blockquote>
                  <figcaption className="mt-5 text-[13.5px]">
                    <span className="font-semibold">{q.name}</span>
                    <span className="block opacity-65">{q.role}</span>
                  </figcaption>
                </span>
              </motion.figure>
            );
          })}
        <span className="sr-only">{`${QUOTES[top].quote} ${QUOTES[top].name}, ${QUOTES[top].role}`}</span>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------- footer */

function TextRing({ text, radius, size, speed, color, reverse }: { text: string; radius: number; size: number; speed: number; color: string; reverse?: boolean }) {
  const reduce = useReducedMotion();
  const id = `ring-${radius}`;
  return (
    <motion.svg
      viewBox="0 0 1000 1000"
      className="absolute inset-0 h-full w-full"
      animate={reduce ? undefined : { rotate: reverse ? -360 : 360 }}
      transition={{ duration: speed, ease: "linear", repeat: Infinity }}
      aria-hidden
    >
      <defs>
        <path id={id} d={`M500,500 m-${radius},0 a${radius},${radius} 0 1,1 ${radius * 2},0 a${radius},${radius} 0 1,1 -${radius * 2},0`} />
      </defs>
      <circle cx="500" cy="500" r={radius} fill="none" stroke={color} strokeWidth={size * 1.5} />
      <text fill={C.ink} fontSize={size} fontWeight={700} letterSpacing="2" dominantBaseline="central" className="font-display">
        <textPath href={`#${id}`}>{text}</textPath>
      </text>
    </motion.svg>
  );
}

function Footer() {
  const big = "Let’s make something loud ✦ hello@whorl.studio ✦ Let’s make something loud ✦ hello@whorl.studio ✦ ";
  const small = "Now booking spring 2027 ✦ Lisbon & remote ✦ Now booking spring 2027 ✦ Lisbon & remote ✦ ";
  return (
    <footer id="contact" className="bg-[#141313] text-white">
      <div className="mx-auto max-w-[1280px] px-5 pt-16 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-[13px] text-white/50">Got an idea?</p>
            <a href="mailto:hello@whorl.studio" className="font-display text-[clamp(26px,3vw,40px)] font-bold tracking-[-0.04em] transition-colors hover:text-[#ff6a45]">
              hello@whorl.studio
            </a>
          </div>
          <nav className="flex flex-wrap gap-5 text-[14px] text-white/70">
            {["Instagram", "LinkedIn", "Behance", "Vimeo"].map((s) => (
              <a key={s} href="#" className="transition-colors hover:text-white">
                {s}
              </a>
            ))}
          </nav>
        </div>
        <div className="relative mx-auto my-10 aspect-square w-full max-w-[640px]">
          <TextRing text={big} radius={420} size={38} speed={46} color={C.coral} />
          <TextRing text={small} radius={300} size={26} speed={34} color={C.butter} reverse />
          <a
            href="mailto:hello@whorl.studio"
            className="group absolute left-1/2 top-1/2 grid h-[30%] w-[30%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#f1ede6] text-center text-[#141313] transition-transform duration-500 hover:scale-105"
          >
            <span>
              <ArrowUpRight className="mx-auto mb-1 h-6 w-6 transition-transform duration-300 group-hover:rotate-45" />
              <span className="font-display text-[clamp(14px,1.6vw,20px)] font-bold tracking-[-0.02em]">Start a project</span>
            </span>
          </a>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 py-6 text-[12.5px] text-white/50">
          <span>© 2026 Whorl Studio, Lisbon</span>
          <span className="flex gap-5">
            {["Work", "Services", "Studio", "Contact"].map((l) => (
              <a key={l} href={`#${l.toLowerCase()}`} className="transition-colors hover:text-white">
                {l}
              </a>
            ))}
          </span>
        </div>
      </div>
    </footer>
  );
}

/** The whole Whorl studio site as one page. */
export default function WhorlTemplate() {
  // Smooth scrolling for the in-page links, only while this page is mounted.
  useEffect(() => {
    const html = document.documentElement;
    const prev = html.style.scrollBehavior;
    html.style.scrollBehavior = "smooth";
    return () => {
      html.style.scrollBehavior = prev;
    };
  }, []);
  return (
    <div className="min-h-screen overflow-x-clip text-[#141313]" style={{ background: C.bone }}>
      <Nav />
      <Hero />
      <Statement />
      <Work />
      <Services />
      <Quotes />
      <Footer />
    </div>
  );
}

