'use client';

import { useMemo, useState } from 'react';
import type { Component } from '@/lib/catalog';
import { ComponentCard } from './component-card';

const CATEGORY_ORDER = ['All', 'Controls', 'Navigation', 'Sections', 'Feedback & Data'];

export function ComponentsDirectory({ components }: { components: Component[] }) {
  const [category, setCategory] = useState<string>('All');

  const categories = useMemo(() => {
    const present = new Set(components.map((c) => c.category));
    const ordered = CATEGORY_ORDER.filter((cat) => cat === 'All' || present.has(cat));
    for (const c of present) if (!ordered.includes(c)) ordered.push(c);
    return ordered;
  }, [components]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { All: components.length };
    for (const c of components) map[c.category] = (map[c.category] ?? 0) + 1;
    return map;
  }, [components]);

  const visible = useMemo(
    () => (category === 'All' ? components : components.filter((c) => c.category === category)),
    [category, components],
  );

  return (
    <div>
      <header className="flex flex-wrap items-center justify-between gap-3 pb-4">
        <h1 className="display text-[clamp(1.65rem,2.8vw,2.15rem)]">Components</h1>

        <div role="group" aria-label="Filter by category" className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(cat)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12.5px] font-medium transition-colors ${
                  active
                    ? 'bg-ink text-bg'
                    : 'bg-tile text-ink-2 ring-1 ring-line hover:text-ink'
                }`}
              >
                <span>{cat}</span>
                <span className={`tabular text-[11px] ${active ? 'opacity-70' : 'text-ink-3'}`}>
                  {counts[cat] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-4 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((c, i) => (
          <ComponentCard key={c.name} c={c} priority={i < 9} />
        ))}
      </div>
    </div>
  );
}
