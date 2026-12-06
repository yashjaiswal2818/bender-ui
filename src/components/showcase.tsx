'use client';

import { useState, type ReactNode } from 'react';
import type { CodeLine } from '@/lib/source';
import { CodeBlock } from './code-block';
import { Segmented } from './segmented';

const TABS = [
  { value: 'preview', label: 'Preview' },
  { value: 'code', label: 'Code' },
] as const;

/** Unified studio canvas: toolbar + dot-grid live stage, with source one tab over. */
export function Showcase({
  note,
  demo,
  palette,
  children,
}: {
  note?: string;
  demo: { file: string; lines: CodeLine[] };
  palette: string[];
  children: ReactNode;
}) {
  const [tab, setTab] = useState<'preview' | 'code'>('preview');
  const [readCode, setReadCode] = useState(false);

  return (
    <div className="overflow-hidden rounded-[22px] border border-line-2 bg-surface shadow-[0_14px_40px_rgba(0,0,0,0.28)]">
      <div className="flex items-center justify-between gap-4 border-b border-line bg-bg-2/55 px-3.5 py-2.5">
        <Segmented
          label="Show"
          value={tab}
          options={TABS}
          onChange={(t) => {
            setTab(t);
            if (t === 'code') setReadCode(true);
          }}
        />
        {note && (
          <p
            className={`max-w-[44ch] truncate text-right text-[12.5px] text-ink-3 transition-opacity duration-200 max-sm:hidden ${
              tab === 'preview' ? '' : 'opacity-0'
            }`}
          >
            {note}
          </p>
        )}
      </div>

      <div
        role="tabpanel"
        aria-label="Preview"
        hidden={tab !== 'preview'}
        className="relative flex min-h-[400px] w-full items-center justify-center bg-[radial-gradient(rgba(255,255,255,0.055)_1px,transparent_1px)] [background-size:20px_20px] p-5 sm:min-h-[460px] sm:p-8"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_55%_at_50%_0%,rgba(255,255,255,0.04),transparent_70%)]"
        />
        <div className="relative z-10 w-full">{children}</div>
      </div>

      {readCode && (
        <div role="tabpanel" aria-label="Code" hidden={tab !== 'code'} className="p-2.5 sm:p-3">
          <CodeBlock lines={demo.lines} palette={palette} file={demo.file} />
        </div>
      )}
    </div>
  );
}
