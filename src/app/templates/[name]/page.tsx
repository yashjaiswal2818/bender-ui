import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowUpRight } from 'lucide-react';
import { PageTransition } from '@/components/page-transition';
import { TemplatePreview } from '@/components/template-preview';
import { getComponent } from '@/lib/catalog';
import { SITE, componentHref } from '@/lib/site';
import { TEMPLATES, getTemplate, templateLiveHref } from '@/lib/templates';

type Props = PageProps<'/templates/[name]'>;

export function generateStaticParams() {
  return TEMPLATES.map(({ name }) => ({ name }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await params;
  const t = getTemplate(name);
  if (!t) return { title: 'Template not found' };
  return { title: `${t.title} template`, description: t.description };
}

export default async function TemplatePage({ params }: Props) {
  const { name } = await params;
  const t = getTemplate(name);
  if (!t) notFound();
  const source = `${SITE.github}/tree/main/registry/templates/${t.name}`;

  return (
    <PageTransition transitionKey={`template-${t.name}`}>
      <article className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6">
        <header className="flex flex-wrap items-end justify-between gap-4 pb-5">
          <div className="min-w-0">
            <nav aria-label="Breadcrumb" className="mb-1 flex items-center gap-1.5 text-[12px] text-ink-3">
              <Link href="/templates" transitionTypes={['nav-back']} className="transition-colors hover:text-ink">
                Templates
              </Link>
              <span aria-hidden>/</span>
              <span className="text-ink-2">{t.category}</span>
            </nav>
            <h1 className="display text-[clamp(1.65rem,2.8vw,2.2rem)]">{t.title}</h1>
          </div>
          <a
            href={source}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line-2 px-3 text-[13.5px] font-medium text-ink transition-colors hover:bg-tile"
          >
            Get the code
            <ArrowUpRight size={15} />
          </a>
        </header>

        <TemplatePreview src={templateLiveHref(t.name)} title={t.title} />

        <div className="mt-10 grid gap-10 md:grid-cols-[1.4fr_1fr]">
          <p className="max-w-[62ch] text-[15px] leading-[1.7] text-ink-2">{t.description}</p>
          <dl className="space-y-5 text-[14px]">
            {t.components.length > 0 && (
            <div>
              <dt className="mb-2 text-[12px] uppercase tracking-[0.08em] text-ink-3">Built from</dt>
              <dd className="flex flex-wrap gap-1.5">
                {t.components.map((c) => (
                  <Link
                    key={c}
                    href={componentHref(c)}
                    className="rounded-full bg-tile px-2.5 py-1 text-[12.5px] text-ink-2 ring-1 ring-line transition-colors hover:text-ink"
                  >
                    {getComponent(c)?.title ?? c}
                  </Link>
                ))}
              </dd>
            </div>
            )}
            <div>
              <dt className="mb-1 text-[12px] uppercase tracking-[0.08em] text-ink-3">Pages</dt>
              <dd className="text-ink-2">{t.pages.join(', ')}</dd>
            </div>
            <div>
              <dt className="mb-1 text-[12px] uppercase tracking-[0.08em] text-ink-3">Needs</dt>
              <dd className="text-ink-2">
                {t.dependencies.join(', ')}
              </dd>
            </div>
          </dl>
        </div>
      </article>
    </PageTransition>
  );
}
