'use client';

import { useState, type ReactNode } from 'react';
import type { ComponentGroup } from '@/lib/catalog';
import { Sidebar, SidebarBar } from './sidebar';

export function ComponentsShell({
  groups,
  total,
  children,
}: {
  groups: ComponentGroup[];
  total: number;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div
      className={`mx-auto max-w-[1280px] px-4 sm:px-6 lg:grid lg:items-start lg:gap-8 lg:transition-[grid-template-columns] lg:duration-300 ${
        collapsed
          ? 'lg:grid-cols-[46px_minmax(0,1fr)]'
          : 'lg:grid-cols-[248px_minmax(0,1fr)]'
      }`}
    >
      <SidebarBar groups={groups} total={total} />
      <Sidebar
        groups={groups}
        total={total}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
      />
      <div className="min-w-0 py-6 lg:py-7">{children}</div>
    </div>
  );
}
