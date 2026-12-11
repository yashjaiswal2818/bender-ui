import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { TEMPLATES, TEMPLATE_PAGES, getTemplate } from '@/lib/templates';

type Props = PageProps<'/templates/[name]/live'>;

export function generateStaticParams() {
  return TEMPLATES.map(({ name }) => ({ name }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { name } = await params;
  const t = getTemplate(name);
  return { title: t ? `${t.title} template, live` : 'Template not found', robots: { index: false } };
}

/** The template on its own, with none of the site around it. The preview frame loads this page. */
export default async function TemplateLivePage({ params }: Props) {
  const { name } = await params;
  const load = TEMPLATE_PAGES[name];
  if (!getTemplate(name) || !load) notFound();
  const { default: Page } = await load();
  return <Page />;
}
