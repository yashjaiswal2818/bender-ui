'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  ChevronDown,
  ChevronsDownUp,
  ChevronsUpDown,
  LayoutGrid,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { ComponentGroup } from '@/lib/catalog';
import { componentHref } from '@/lib/site';

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const SLIDE = { type: 'spring', stiffness: 520, damping: 40, mass: 0.8 } as const;
const CURRENT = 'bg-white/[0.09] ring-1 ring-inset ring-white/[0.14] shadow-[0_1px_2px_rgba(0,0,0,0.25)]';

/** Which component's page this is (null on the index). */
function useCurrent() {
  const path = usePathname();
  const m = path.match(/^\/components\/([^/]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

/** Moves a scroll box just enough to show `el`, with a little air, and only when it isn't already in view. */
function reveal(box: HTMLElement, el: HTMLElement, smooth: boolean) {
  const b = box.getBoundingClientRect();
  const r = el.getBoundingClientRect();
  const pad = 40;
  if (r.top >= b.top + pad && r.bottom <= b.bottom - pad) return;
  box.scrollBy({ top: r.top - b.top - (b.height - r.height) / 2, behavior: smooth ? 'smooth' : 'auto' });
}

/* ------------------------------------------------------------------ The rail */

export function Sidebar({
  groups,
  total,
  collapsed = false,
  onToggleCollapse,
}: {
  groups: ComponentGroup[];
  total: number;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}) {
  const current = useCurrent();
  const [hover, setHover] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [closed, setClosed] = useState<Set<string>>(() => new Set());
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const q = query.trim().toLowerCase();
  const shown = useMemo(
    () =>
      q
        ? groups
            .map((g) => ({ ...g, items: g.items.filter((i) => `${i.title} ${g.category} ${i.blurb}`.toLowerCase().includes(q)) }))
            .filter((g) => g.items.length)
        : groups,
    [groups, q],
  );
  const count = shown.reduce((n, g) => n + g.items.length, 0);
  const allClosed = groups.length > 0 && groups.every((g) => closed.has(g.category));

  const toggleAllGroups = () => {
    if (allClosed) {
      setClosed(new Set());
    } else {
      setClosed(new Set(groups.map((g) => g.category)));
    }
  };

  // "/" jumps to the filter, expanding the rail if collapsed.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      if (collapsed && onToggleCollapse) {
        onToggleCollapse();
        window.setTimeout(() => input.current?.focus(), 60);
      } else {
        input.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [collapsed, onToggleCollapse]);

  // Bring active item into view.
  useEffect(() => {
    if (collapsed) return;
    const el = box.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (box.current && el) reveal(box.current, el, !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, [collapsed, current]);

  const rows = () => [input.current, ...(box.current?.querySelectorAll<HTMLElement>('[data-row]') ?? [])].filter((e): e is HTMLElement => !!e);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && query) {
      setQuery('');
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const list = rows();
    const at = list.indexOf(document.activeElement as HTMLElement);
    if (at === -1) return;
    e.preventDefault();
    list[Math.min(list.length - 1, Math.max(0, at + (e.key === 'ArrowDown' ? 1 : -1)))]?.focus();
  };

  const toggle = (category: string) =>
    setClosed((prev) => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category);
      else next.add(category);
      return next;
    });

  const indexOf = useMemo(() => {
    const map = new Map<string, number>();
    let idx = 0;
    for (const g of groups) for (const it of g.items) map.set(it.name, idx++);
    return map;
  }, [groups]);
  const currentIdx = current ? (indexOf.get(current) ?? -1) : -1;

  const transitionFor = (id: string) => {
    if (id === 'all') return ['nav-back'];
    if (currentIdx === -1) return ['nav-forward'];
    const targetIdx = indexOf.get(id) ?? -1;
    if (targetIdx > currentIdx) return ['nav-down'];
    if (targetIdx < currentIdx) return ['nav-up'];
    return ['nav-fade'];
  };

  /** One row: its label, and the active/hover pill. */
  const row = (id: string, href: string, on: boolean, inner: ReactNode, indent = false) => (
    <Link
      href={href}
      transitionTypes={transitionFor(id)}
      data-row
      aria-current={on ? 'page' : undefined}
      onPointerEnter={() => setHover(id)}
      onFocus={() => setHover(id)}
      className={`group/row relative flex items-center gap-2 rounded-[9px] py-[7px] pr-2.5 text-[13.5px] leading-none outline-none transition-colors duration-200 ${
        indent ? 'pl-3' : 'pl-2.5'
      } ${on ? 'font-medium text-ink' : 'text-ink-2 hover:text-ink focus-visible:text-ink'}`}
    >
      {hover === id && !on && (
        <motion.span layoutId="rail-hover" transition={SLIDE} aria-hidden className="absolute inset-0 rounded-[9px] bg-white/[0.05]" />
      )}
      {on && (
        <motion.span layoutId="rail-current" transition={SLIDE} aria-hidden className={`absolute inset-0 rounded-[9px] ${CURRENT}`} />
      )}
      {on && indent && (
        <span aria-hidden className="relative z-10 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
      )}
      {inner}
    </Link>
  );

  // Compressed icon rail on desktop
  if (collapsed) {
    return (
      <aside
        aria-label="Collapsed components rail"
        className="vt-rail sticky top-[5.25rem] hidden h-fit flex-col items-center gap-1.5 rounded-2xl border border-line bg-surface/85 p-1.5 lg:flex"
      >
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Expand sidebar"
          title="Expand sidebar"
          className="grid size-8 place-items-center rounded-xl text-ink-2 transition-colors hover:bg-white/[0.07] hover:text-ink"
        >
          <PanelLeftOpen size={16} aria-hidden />
        </button>
        <Link
          href="/components"
          aria-label="All components"
          title="All components"
          aria-current={current === null ? 'page' : undefined}
          className={`grid size-8 place-items-center rounded-xl transition-colors ${
            current === null ? 'bg-white/[0.1] text-ink ring-1 ring-white/15' : 'text-ink-3 hover:bg-white/[0.06] hover:text-ink'
          }`}
        >
          <LayoutGrid size={15} aria-hidden />
        </Link>
        <button
          type="button"
          aria-label="Search components"
          title="Search components (/)"
          onClick={() => {
            onToggleCollapse?.();
            window.setTimeout(() => input.current?.focus(), 60);
          }}
          className="grid size-8 place-items-center rounded-xl text-ink-3 transition-colors hover:bg-white/[0.06] hover:text-ink"
        >
          <Search size={15} aria-hidden />
        </button>
      </aside>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <nav
        aria-label="Components"
        onPointerLeave={() => setHover(null)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHover(null);
        }}
        onKeyDown={onKeyDown}
        className="vt-rail sticky top-[5.25rem] hidden max-h-[calc(100dvh-6.75rem)] flex-col rounded-2xl border border-line bg-surface/85 p-2.5 shadow-[0_8px_28px_rgba(0,0,0,0.22)] lg:flex"
      >
        {/* Top bar: filter + collapse all dropdowns + collapse sidebar */}
        <div className="mb-2.5 flex shrink-0 items-center gap-1.5">
          <label className="group/filter relative block min-w-0 flex-1">
            <span className="sr-only">Filter components</span>
            <Search size={14} aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-ink-3 transition-colors group-focus-within/filter:text-ink-2" />
            <input
              ref={input}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter"
              autoComplete="off"
              spellCheck={false}
              className="h-8.5 w-full rounded-[10px] bg-bg/70 pr-7 pl-8 text-[13px] text-ink ring-1 ring-line outline-none transition-[background-color,box-shadow] duration-200 ring-inset placeholder:text-ink-3 hover:bg-bg focus:bg-bg focus:ring-primary/60"
            />
            <span className="absolute top-1/2 right-1.5 grid -translate-y-1/2 place-items-center">
              {query ? (
                <button
                  type="button"
                  aria-label="Clear filter"
                  onClick={() => {
                    setQuery('');
                    input.current?.focus();
                  }}
                  className="grid size-5 place-items-center rounded text-ink-3 transition-colors hover:bg-white/10 hover:text-ink"
                >
                  <X size={13} aria-hidden />
                </button>
              ) : (
                <kbd className="rounded px-1 py-0.5 font-mono text-[10px] text-ink-3 ring-1 ring-line">
                  /
                </kbd>
              )}
            </span>
          </label>

          <button
            type="button"
            onClick={toggleAllGroups}
            disabled={!!q}
            aria-label={allClosed ? 'Expand all categories' : 'Collapse all categories'}
            title={allClosed ? 'Expand all categories' : 'Collapse all categories'}
            className="grid size-8.5 shrink-0 place-items-center rounded-[10px] border border-line bg-bg/50 text-ink-3 transition-colors hover:border-line-2 hover:text-ink disabled:opacity-40"
          >
            {allClosed ? <ChevronsUpDown size={14} aria-hidden /> : <ChevronsDownUp size={14} aria-hidden />}
          </button>

          {onToggleCollapse && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="grid size-8.5 shrink-0 place-items-center rounded-[10px] border border-line bg-bg/50 text-ink-3 transition-colors hover:border-line-2 hover:text-ink"
            >
              <PanelLeftClose size={14} aria-hidden />
            </button>
          )}
        </div>

        <div
          ref={box}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {row(
            'all',
            '/components',
            current === null,
            <>
              <span className="relative z-10 grid size-4.5 place-items-center text-ink-3 transition-colors group-hover/row:text-ink">
                <LayoutGrid size={14} strokeWidth={1.75} aria-hidden />
              </span>
              <span className="relative z-10">All components</span>
              <span className="tabular relative z-10 ml-auto rounded-full bg-white/[0.06] px-1.5 py-0.5 text-[11px] font-medium text-ink-2">
                {q ? count : total}
              </span>
            </>,
          )}

          {shown.map(({ category, items }) => {
            const isOpen = q ? true : !closed.has(category);
            return (
              <div key={category} className="mt-3.5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggle(category)}
                  disabled={!!q}
                  className="group/cat flex w-full items-center gap-1.5 rounded-[8px] px-2 py-1.5 text-left text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-2 transition-colors hover:bg-white/[0.04] hover:text-ink disabled:cursor-default disabled:hover:bg-transparent"
                >
                  <motion.span
                    initial={false}
                    animate={{ rotate: isOpen ? 0 : -90 }}
                    transition={{ duration: 0.28, ease: EASE }}
                    className="grid text-ink-3 group-hover/cat:text-ink"
                  >
                    <ChevronDown size={13} aria-hidden />
                  </motion.span>
                  <span>{category}</span>
                  <span className="tabular ml-auto rounded-full bg-white/[0.05] px-1.5 py-0.5 text-[10.5px] font-medium text-ink-3">
                    {items.length}
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.ul
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ height: { duration: 0.3, ease: EASE }, opacity: { duration: 0.2 } }}
                      className="ml-3 overflow-hidden border-l border-line pl-2"
                    >
                      {items.map(({ name, title }) => (
                        <li key={name} className="pt-0.5">
                          {row(
                            name,
                            componentHref(name),
                            current === name,
                            <span className="relative z-10 truncate">{title}</span>,
                            true,
                          )}
                        </li>
                      ))}
                    </motion.ul>
                  )}
                </AnimatePresence>
              </div>
            );
          })}

          {shown.length === 0 && (
            <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: EASE }} className="px-2.5 pt-3 text-[13px] leading-relaxed text-ink-3">
              Nothing called “{query.trim()}”.{' '}
              <button type="button" onClick={() => setQuery('')} className="text-ink-2 underline decoration-line-2 underline-offset-4 transition-colors hover:text-ink">
                Clear
              </button>
            </motion.p>
          )}
        </div>
      </nav>
    </MotionConfig>
  );
}

/* ---------------------------------------------------------------- The phone bar */

export function SidebarBar({ groups, total }: { groups: ComponentGroup[]; total: number }) {
  const current = useCurrent();
  const row = useRef<HTMLUListElement>(null);
  const items = groups.flatMap((g) => g.items);

  useEffect(() => {
    const r = row.current;
    const on = r?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!r || !on) return;
    const a = r.getBoundingClientRect();
    const b = on.getBoundingClientRect();
    r.scrollTo({ left: r.scrollLeft + b.left - a.left - (a.width - b.width) / 2, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [current]);

  const currentIdx = current ? items.findIndex((it) => it.name === current) : -1;

  const pill = (href: string, on: boolean, label: ReactNode, types: string[]) => (
    <li key={href} className="shrink-0">
      <Link
        href={href}
        transitionTypes={types}
        aria-current={on ? 'page' : undefined}
        className={`relative flex items-center gap-2 rounded-full px-3.5 py-[7px] text-[13.5px] leading-none whitespace-nowrap transition-colors duration-300 ${on ? 'font-medium text-ink' : 'text-ink-2 hover:text-ink'}`}
      >
        {on && <motion.span layoutId="bar-current" transition={SLIDE} aria-hidden className={`absolute inset-0 rounded-full ${CURRENT}`} />}
        <span className="relative">{label}</span>
      </Link>
    </li>
  );

  return (
    <MotionConfig reducedMotion="user">
      <nav aria-label="Components" className="vt-bar sticky top-16 z-30 -mx-4 border-b border-line bg-bg/85 backdrop-blur-md sm:-mx-6 lg:hidden">
        <ul
          ref={row}
          className="flex gap-1 overflow-x-auto px-4 py-2.5 [mask-image:linear-gradient(90deg,transparent,#000_24px,#000_calc(100%-24px),transparent)] [scrollbar-width:none] sm:px-6"
        >
          {pill(
            '/components',
            current === null,
            <>
              All <span className="tabular ml-1.5 text-[12px] font-normal text-ink-3">{total}</span>
            </>,
            ['nav-back'],
          )}
          {items.map(({ name, title }, i) =>
            pill(
              componentHref(name),
              current === name,
              title,
              [currentIdx === -1 || i > currentIdx ? 'nav-forward' : 'nav-back'],
            ),
          )}
        </ul>
      </nav>
    </MotionConfig>
  );
}
