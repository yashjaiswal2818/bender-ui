import { ComponentsShell } from '@/components/components-shell';
import { COMPONENTS, GROUPS } from '@/lib/catalog';

/** The rail lives here, so it stays put (and keeps its filter, collapsed state, and open categories) as you move between components. */
export default function ComponentsLayout({ children }: LayoutProps<'/components'>) {
  return (
    <ComponentsShell groups={GROUPS} total={COMPONENTS.length}>
      {children}
    </ComponentsShell>
  );
}
