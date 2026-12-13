import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { COMPONENTS, getComponent } from '@/lib/catalog';
import { DEMOS } from '@/lib/demos';
import { SITE, componentHref } from '@/lib/site';
import { CN_UTILS, CODE_PALETTE, getSource } from '@/lib/source';
import { Showcase } from '@/components/showcase';
import { Install } from '@/components/install';
import { ApiTables } from '@/components/api-tables';
import { PromptButton } from '@/components/prompt-button';
import { JumpLink } from '@/components/jump-link';
import { PageTransition } from '@/components/page-transition';

type Props = PageProps<'/components/[name]'>;

export function generateStaticParams() {
  return COMPONENTS.map(({ name }) => ({ name }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await params;
  const c = getComponent(name);
  if (!c) return { title: 'Component not found' };
  const card = { url: `/og/${c.name}.jpg`, width: 1200, height: 630, alt: `${c.title}, a Bender UI component` };
  return {
    title: c.title,
    description: c.description,
    openGraph: { siteName: SITE.name, type: 'website', images: [card] },
    twitter: { card: 'summary_large_image', images: [card.url] },
  };
}

export default async function ComponentPage({ params }: Props) {
  const { name } = await params;
  const at = COMPONENTS.findIndex((c) => c.name === name);
  const c = COMPONENTS[at];
  const source = getSource(name);
  const loadDemo = DEMOS[name];
  if (!c || !source || !loadDemo) notFound();
  const { default: Demo } = await loadDemo();
  const prev = COMPONENTS[at - 1];
  const next = COMPONENTS[at + 1];

  return (
    <PageTransition transitionKey={c.name}>
      <article>
        <div className="pb-(--band-y)">
          <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <div className="min-w-0">
              <nav aria-label="Breadcrumb" className="mb-1 flex items-center gap-1.5 text-[12px] text-ink-3">
                <Link href="/components" transitionTypes={['nav-back']} className="transition-colors hover:text-ink">
                  Components
                </Link>
                <span aria-hidden>/</span>
                <span className="text-ink-2">{c.category}</span>
              </nav>
              <h1 className="display text-[clamp(1.65rem,2.8vw,2.2rem)]">{c.title}</h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <PromptButton
                name={c.name}
                title={c.title}
                description={c.description}
                dependencies={c.dependencies}
                usesCn={source.usesCn}
                files={source.files}
                demo={source.demo}
                api={source.api}
              />

              <JumpLink
                to="install"
                className="group inline-flex h-8.5 items-center gap-1 rounded-[10px] border border-line bg-surface px-2.5 text-[12.5px] font-medium text-ink-2 transition-colors hover:border-line-2 hover:text-ink"
              >
                Install
                <ArrowDown size={13} aria-hidden className="transition-transform duration-200 group-hover:translate-y-0.5" />
              </JumpLink>

              <JumpLink
                to="props"
                className="group inline-flex h-8.5 items-center gap-1 rounded-[10px] border border-line bg-surface px-2.5 text-[12.5px] font-medium text-ink-2 transition-colors hover:border-line-2 hover:text-ink"
              >
                Props
                <ArrowDown size={13} aria-hidden className="transition-transform duration-200 group-hover:translate-y-0.5" />
              </JumpLink>

              {/* Compact top Prev / Next controls */}
              <nav aria-label="Adjacent components" className="inline-flex items-center overflow-hidden rounded-[10px] border border-line bg-surface">
                {prev ? (
                  <Link
                    href={componentHref(prev.name)}
                    transitionTypes={['nav-back']}
                    aria-label={`Previous: ${prev.title}`}
                    title={`Previous: ${prev.title}`}
                    className="grid size-8.5 place-items-center text-ink-2 transition-colors hover:bg-white/[0.06] hover:text-ink"
                  >
                    <ChevronLeft size={15} aria-hidden />
                  </Link>
                ) : (
                  <span aria-disabled className="grid size-8.5 place-items-center text-ink-3/35">
                    <ChevronLeft size={15} aria-hidden />
                  </span>
                )}
                <span aria-hidden className="h-4 w-px bg-line" />
                {next ? (
                  <Link
                    href={componentHref(next.name)}
                    transitionTypes={['nav-forward']}
                    aria-label={`Next: ${next.title}`}
                    title={`Next: ${next.title}`}
                    className="grid size-8.5 place-items-center text-ink-2 transition-colors hover:bg-white/[0.06] hover:text-ink"
                  >
                    <ChevronRight size={15} aria-hidden />
                  </Link>
                ) : (
                  <span aria-disabled className="grid size-8.5 place-items-center text-ink-3/35">
                    <ChevronRight size={15} aria-hidden />
                  </span>
                )}
              </nav>
            </div>
          </header>

          <div className="mt-4">
            <Showcase note={c.note} demo={source.demo} palette={CODE_PALETTE}>
              <Demo />
            </Showcase>
          </div>

          <p className="mt-4 max-w-[68ch] text-[14px] leading-relaxed text-ink-3">
            {c.description}
          </p>
        </div>

        <section id="install" aria-labelledby="install-title" className="border-t border-line-2 py-(--band-y)">
          <h2 id="install-title" className="display mb-5 text-[1.9rem]">
            Install
          </h2>
          <Install name={c.name} dependencies={c.dependencies} usesCn={source.usesCn} files={source.files} utils={CN_UTILS} palette={CODE_PALETTE} />
        </section>

        <section id="props" aria-labelledby="props-title" className="border-t border-line-2 py-(--band-y)">
          <h2 id="props-title" className="display mb-5 text-[1.9rem]">
            Props
          </h2>
          <ApiTables api={source.api} />
        </section>
      </article>
    </PageTransition>
  );
}
