/* eslint-disable @next/next/no-img-element -- fixed local stills with known sizes */
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { PageTransition } from '@/components/page-transition';
import { TEMPLATES, templateHref, templatePreviewSrc } from '@/lib/templates';

export const metadata: Metadata = {
  title: 'Templates',
  description: 'Whole pages built from Bender UI components. Preview them live at any screen size, then take the code.',
};

export default function TemplatesPage() {
  return (
    <PageTransition transitionKey="templates-index">
      <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-5">
          <div>
            <h1 className="display text-[clamp(1.65rem,2.8vw,2.15rem)]">Templates</h1>
            <p className="mt-1.5 max-w-[56ch] text-[14.5px] text-ink-2">
              Whole pages built from the components in this library. Open one to try it live at desktop, tablet and phone sizes.
            </p>
          </div>
          <span className="text-[13px] text-ink-3">
            {TEMPLATES.length} {TEMPLATES.length === 1 ? 'template' : 'templates'}, more on the way
          </span>
        </header>

        <div className="grid grid-cols-1 gap-5 pt-6 md:grid-cols-2">
          {TEMPLATES.map((t) => (
            <Link
              key={t.name}
              href={templateHref(t.name)}
              transitionTypes={['nav-forward']}
              className="group flex flex-col overflow-hidden rounded-[16px] border border-line bg-surface transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-line-2"
            >
              <div className="relative aspect-[16/10] overflow-hidden bg-tile">
                <img
                  src={templatePreviewSrc(t.name)}
                  width={1600}
                  height={1000}
                  alt={`${t.title}: ${t.blurb}`}
                  className="absolute inset-0 size-full object-cover object-top transition-transform duration-[900ms] ease-[var(--ease-out)] group-hover:scale-[1.015]"
                />
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
                <div className="min-w-0">
                  <h2 className="truncate font-display text-[16px] font-semibold tracking-[-0.015em] text-ink">{t.title}</h2>
                  <p className="truncate text-[13px] text-ink-3">{t.blurb}</p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-[12.5px] text-ink-3">
                  {t.category}
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </PageTransition>
  );
}
