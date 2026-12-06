/* eslint-disable @next/next/no-img-element -- fixed local stills with known sizes */
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { previewSrc, type Component } from '@/lib/catalog';
import { componentHref } from '@/lib/site';

/** Compact framed bento card: tight preview + flush title bar. */
export function ComponentCard({ c, wide = false, position, priority = false }: { c: Component; wide?: boolean; position?: string; priority?: boolean }) {
  return (
    <Link
      href={componentHref(c.name)}
      transitionTypes={['nav-forward']}
      className={`group flex min-w-0 flex-col overflow-hidden rounded-[14px] border border-line bg-surface transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-line-2 ${wide ? 'lg:col-span-2' : ''}`}
    >
      <div className={`relative aspect-[16/9] overflow-hidden bg-tile ${wide ? 'lg:aspect-[2.75/1]' : ''}`}>
        <img
          src={previewSrc(c.name)}
          width={1000}
          height={750}
          alt={`${c.title}: ${c.blurb}`}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          className="absolute inset-0 size-full object-cover transition-transform duration-[700ms] ease-[var(--ease-out)] group-hover:scale-[1.03]"
          style={{ objectPosition: position }}
        />
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line px-3.5 py-2.5">
        <h3 className="truncate font-display text-[14.5px] font-semibold tracking-[-0.015em] text-ink">{c.title}</h3>
        <span className="inline-flex shrink-0 items-center gap-1 text-[12px] text-ink-3">
          {c.category}
          <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
        </span>
      </div>
    </Link>
  );
}
