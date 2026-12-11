// Templates: whole pages built from the library's components. Each lives in registry/templates/<name>/
// with its page component and a meta.json. Add a new one here and in TEMPLATE_PAGES below.
import whorl from '@registry/templates/whorl/meta.json';

export interface Template {
  name: string;
  title: string;
  category: string;
  description: string;
  blurb: string;
  pages: string[];
  /** Library components the template is built from. */
  components: string[];
  dependencies: string[];
  /** Display font the template expects, if any. */
  font?: string;
  files: string[];
}

export const TEMPLATES: Template[] = [whorl].sort((a, b) => a.order - b.order);

export const getTemplate = (name: string) => TEMPLATES.find((t) => t.name === name);

/** A still of the template, for lists. */
export const templatePreviewSrc = (name: string) => `/templates/${name}.webp`;

export const templateHref = (name: string) => `/templates/${name}`;
export const templateLiveHref = (name: string) => `/templates/${name}/live`;

/** One lazy loader per template page, so a page only pays for the template it shows. */
export const TEMPLATE_PAGES: Record<string, () => Promise<{ default: React.ComponentType }>> = {
  whorl: () => import('@registry/templates/whorl/whorl'),
};
