import type { Metadata } from 'next';
import { ComponentsDirectory } from '@/components/components-directory';
import { PageTransition } from '@/components/page-transition';
import { COMPONENTS } from '@/lib/catalog';

export const metadata: Metadata = {
  title: 'Components',
  description: 'Every Bender UI component, live. Open one to try it, then take its code, its props or a prompt for your AI.',
};

export default function ComponentsPage() {
  return (
    <PageTransition transitionKey="components-index">
      <ComponentsDirectory components={COMPONENTS} />
    </PageTransition>
  );
}
