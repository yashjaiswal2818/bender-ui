'use client';

import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Monitor, RotateCw, Smartphone, Tablet } from 'lucide-react';
import { Segmented } from './segmented';

const DEVICES = [
  { value: 'desktop', label: 'Desktop', width: 1440, icon: Monitor },
  { value: 'tablet', label: 'Tablet', width: 834, icon: Tablet },
  { value: 'mobile', label: 'Mobile', width: 390, icon: Smartphone },
] as const;
type Device = (typeof DEVICES)[number]['value'];

/**
 * The template running live in a frame, at a real device width, scaled down to fit the column.
 * The frame is the template's own route, so it scrolls, animates and responds exactly as it would on its own.
 */
export function TemplatePreview({ src, title }: { src: string; title: string }) {
  const [device, setDevice] = useState<Device>('desktop');
  const [box, setBox] = useState(0);
  const [key, setKey] = useState(0);
  const wrap = useRef<HTMLDivElement>(null);
  const d = DEVICES.find((x) => x.value === device)!;

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setBox(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Fit the device width into the column, leaving a margin around the frame.
  const scale = box ? Math.min(1, (box - 32) / d.width) : 1;
  const height = device === 'mobile' ? 760 : 820;

  return (
    <div className="overflow-hidden rounded-[22px] border border-line-2 bg-surface shadow-[0_14px_40px_rgba(0,0,0,0.28)]">
      <div className="flex items-center justify-between gap-3 border-b border-line bg-bg-2/55 px-3.5 py-2.5">
        <Segmented
          label="Device"
          value={device}
          options={DEVICES.map(({ value, label }) => ({ value, label }))}
          onChange={(v) => setDevice(v as Device)}
        />
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setKey((k) => k + 1)}
            aria-label="Reload preview"
            className="grid h-8 w-8 place-items-center rounded-lg text-ink-3 transition-colors hover:bg-tile hover:text-ink"
          >
            <RotateCw size={15} />
          </button>
          <a
            href={src}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] text-ink-2 transition-colors hover:bg-tile hover:text-ink"
          >
            <ExternalLink size={14} />
            <span className="max-sm:hidden">Open full page</span>
          </a>
        </div>
      </div>
      <div ref={wrap} className="relative flex justify-center bg-tile" style={{ height: height * scale + 32 }}>
        <div
          className="mt-4 shrink-0 origin-top overflow-hidden rounded-[10px] shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_20px_50px_-20px_rgba(0,0,0,0.7)]"
          style={{ width: d.width, height, transform: `scale(${scale})` }}
        >
          <iframe key={key} src={src} title={`${title} template preview`} className="h-full w-full border-0 bg-white" loading="lazy" />
        </div>
      </div>
    </div>
  );
}
