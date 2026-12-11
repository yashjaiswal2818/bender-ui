import type { MetadataRoute } from 'next';
import { COMPONENTS } from '@/lib/catalog';
import { SITE, componentHref } from '@/lib/site';
import { TEMPLATES, templateHref } from '@/lib/templates';

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = ['/', '/components', '/docs', ...COMPONENTS.map((c) => componentHref(c.name)), '/templates', ...TEMPLATES.map((t) => templateHref(t.name))];
  return paths.map((p) => ({ url: `${SITE.url}${p === '/' ? '' : p}` }));
}
