"use client";

import React, { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type VirtualAlign = "start" | "center" | "end" | "auto";

export interface VirtualListHandle {
  /** Scroll so item `index` is in view. Rows are measured as they appear, so it settles over a few frames. */
  scrollToIndex: (index: number, options?: { align?: VirtualAlign; behavior?: "auto" | "smooth" }) => void;
  /** Scroll to the first item */
  scrollToTop: () => void;
  /** Scroll to the last item */
  scrollToEnd: (options?: { behavior?: "auto" | "smooth" }) => void;
  /** The scrolling element */
  readonly element: HTMLDivElement | null;
}

export interface VirtualListRange {
  /** First item in view */
  start: number;
  /** Last item in view */
  end: number;
  /** Number of items in the list */
  total: number;
  /** How many rows are actually mounted, overscan and a focused row included */
  rendered: number;
}

export interface VirtualListProps<T> {
  /** The rows. Pass a stable array: the list rebuilds its size table whenever this changes. */
  items: readonly T[];
  /** Draws one row. Its height can be anything and can change: rows are measured as they appear. */
  renderItem: (item: T, index: number) => React.ReactNode;
  /** Stable key for a row. Measured heights are remembered per key, so give one when rows are added or removed above the viewport. */
  getKey?: (item: T, index: number) => React.Key;
  /** Height in pixels used for a row until it has been measured, or a function of the index */
  estimateSize?: number | ((index: number) => number);
  /** Rows mounted beyond the visible ones on each side */
  overscan?: number;
  /** Height of the list. Give it a real height: the list scrolls inside it. */
  height?: number | string;
  /** Space in pixels after every row */
  gap?: number;
  /** Indexes of rows that pin to the top while their section scrolls, such as day headers. Sorted ascending. */
  stickyIndices?: readonly number[];
  /** Called when the last rows come into view and `hasMore` is true, once per length */
  onEndReached?: () => void;
  /** How many rows from the end count as the end */
  endThreshold?: number;
  /** More rows can be loaded */
  hasMore?: boolean;
  /** Rows are loading, shown as a spinner under the list */
  loading?: boolean;
  /** When rows are added at the end and you are already at the bottom, stay at the bottom, like a log */
  followOutput?: boolean;
  /** Row to show first */
  initialIndex?: number;
  /** Called whenever the visible range changes */
  onRangeChange?: (range: VirtualListRange) => void;
  /** Shown when there are no rows */
  empty?: React.ReactNode;
  /** Accessible name for the list */
  label?: string;
  /** Additional classes for the scrolling element */
  className?: string;
  /** Ref to scroll the list from your own buttons */
  ref?: React.Ref<VirtualListHandle>;
}

// <core>
/** Sizes of every row with fast prefix sums, kept in a Fenwick tree so a changed row costs O(log n). */
export class SizeIndex {
  readonly count: number;
  private sizes: Float64Array;
  private tree: Float64Array;
  private top: number;

  constructor(count: number, sizeOf: (i: number) => number) {
    this.count = count;
    this.sizes = new Float64Array(count);
    this.tree = new Float64Array(count + 1);
    for (let i = 0; i < count; i++) {
      const s = Math.max(0, sizeOf(i));
      this.sizes[i] = s;
      this.tree[i + 1] = s;
    }
    for (let i = 1; i <= count; i++) {
      const j = i + (i & -i);
      if (j <= count) this.tree[j] += this.tree[i];
    }
    this.top = count ? 1 << (31 - Math.clz32(count)) : 0;
  }

  size(i: number) {
    return this.sizes[i];
  }

  /** Distance from the top to the start of row `i`: the sum of every size before it */
  offset(i: number) {
    let s = 0;
    for (let k = Math.min(Math.max(i, 0), this.count); k > 0; k -= k & -k) s += this.tree[k];
    return s;
  }

  total() {
    return this.offset(this.count);
  }

  /** Change a size. Returns false when it was already that size. */
  set(i: number, size: number) {
    const s = Math.max(0, size);
    const d = s - this.sizes[i];
    if (d === 0) return false;
    this.sizes[i] = s;
    for (let k = i + 1; k <= this.count; k += k & -k) this.tree[k] += d;
    return true;
  }

  /** The row that covers `offset`, or the last row when it is past the end */
  indexAt(offset: number) {
    if (!this.count) return 0;
    let pos = 0;
    let rem = Math.max(0, offset);
    for (let pw = this.top; pw > 0; pw >>= 1) {
      const next = pos + pw;
      if (next <= this.count && this.tree[next] <= rem) {
        pos = next;
        rem -= this.tree[next];
      }
    }
    return Math.min(pos, this.count - 1);
  }
}

/** First and last row that are at least partly in view. `end` is -1 for an empty list. */
export function visibleRange(idx: SizeIndex, scrollTop: number, viewport: number) {
  if (!idx.count) return { start: 0, end: -1 };
  const start = idx.indexAt(scrollTop);
  const bottom = scrollTop + viewport;
  let end = idx.indexAt(bottom);
  if (end > start && idx.offset(end) >= bottom) end--;
  return { start, end: Math.max(start, end) };
}

/** The scroll position that brings row `i` into view the way `align` asks, kept inside the scrollable range */
export function scrollTarget(idx: SizeIndex, i: number, align: VirtualAlign, scrollTop: number, viewport: number) {
  const top = idx.offset(i);
  const size = idx.size(i);
  const bottom = top + size;
  const max = Math.max(0, idx.total() - viewport);
  let t: number;
  if (align === "start") t = top;
  else if (align === "end") t = bottom - viewport;
  else if (align === "center") t = top + size / 2 - viewport / 2;
  else if (top < scrollTop) t = top;
  else if (bottom > scrollTop + viewport) t = bottom - viewport;
  else t = scrollTop;
  return Math.min(max, Math.max(0, t));
}

/** Which sticky row is pinned right now, and how far the next sticky row has pushed it up */
export function stickyState(idx: SizeIndex, sticky: readonly number[], scrollTop: number) {
  let lo = 0;
  let hi = sticky.length - 1;
  let found = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (idx.offset(sticky[mid]) <= scrollTop) {
      found = mid;
      lo = mid + 1;
    } else hi = mid - 1;
  }
  if (found < 0) return null;
  const index = sticky[found];
  const next = sticky[found + 1];
  const shift = next === undefined ? 0 : Math.min(0, idx.offset(next) - scrollTop - idx.size(index));
  return { index, shift };
}
// </core>

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function Row({
  index,
  total,
  offset,
  gap,
  observe,
  children,
}: {
  index: number;
  total: number;
  offset: number;
  gap: number;
  observe: (el: HTMLElement, on: boolean) => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    observe(el, true);
    return () => observe(el, false);
  }, [observe]);
  return (
    <div
      ref={ref}
      role="listitem"
      data-index={index}
      aria-posinset={index + 1}
      aria-setsize={total}
      style={{ position: "absolute", top: 0, left: 0, right: 0, transform: `translateY(${offset}px)`, paddingBottom: gap || undefined }}
    >
      {children}
    </div>
  );
}

export function VirtualList<T>({
  items,
  renderItem,
  getKey,
  estimateSize = 56,
  overscan = 6,
  height = 400,
  gap = 0,
  stickyIndices,
  onEndReached,
  endThreshold = 8,
  hasMore = false,
  loading = false,
  followOutput = false,
  initialIndex,
  onRangeChange,
  empty,
  label,
  className,
  ref,
}: VirtualListProps<T>) {
  const n = items.length;
  const scrollRef = useRef<HTMLDivElement>(null);
  const measured = useRef(new Map<React.Key, number>());
  const getKeyRef = useRef(getKey);
  getKeyRef.current = getKey;
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const onEndRef = useRef(onEndReached);
  onEndRef.current = onEndReached;
  const onRangeRef = useRef(onRangeChange);
  onRangeRef.current = onRangeChange;

  const fixedEstimate = typeof estimateSize === "number" ? estimateSize : null;
  const estimateRef = useRef(estimateSize);
  estimateRef.current = estimateSize;

  const index = useMemo(() => {
    const est = estimateRef.current;
    const keyOf = getKeyRef.current;
    const list = itemsRef.current;
    return new SizeIndex(list.length, (i) => {
      const known = measured.current.get(keyOf ? keyOf(list[i], i) : i);
      return known ?? (typeof est === "number" ? est : est(i)) + gap;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, fixedEstimate, gap]);
  const indexRef = useRef(index);
  indexRef.current = index;

  const [scrollTop, setScrollTop] = useState(0);
  const [viewport, setViewport] = useState(typeof height === "number" ? height : 400);
  const [, setTick] = useState(0);
  const focused = useRef(-1);
  const cancel = useRef(0);
  const roRef = useRef<ResizeObserver | null>(null);

  const onResize = useCallback((entries: ResizeObserverEntry[]) => {
    const el = scrollRef.current;
    const idx = indexRef.current;
    const keyOf = getKeyRef.current;
    const list = itemsRef.current;
    let changed = false;
    for (const e of entries) {
      const target = e.target as HTMLElement;
      const i = Number(target.dataset.index);
      if (!(i >= 0 && i < idx.count)) continue;
      const size = e.borderBoxSize?.[0]?.blockSize ?? target.offsetHeight;
      const old = idx.size(i);
      if (Math.abs(size - old) < 0.5) continue;
      // a row that starts above the viewport changed height, so everything below it moves: shift the scroll position by the same
      // amount and what you are reading stays put. That includes a row that starts above the top edge and reaches into view.
      if (el && idx.offset(i) < el.scrollTop) el.scrollTop += size - old;
      idx.set(i, size);
      measured.current.set(keyOf ? keyOf(list[i], i) : i, size);
      changed = true;
    }
    if (changed) flushSync(() => setTick((t) => t + 1));
  }, []);

  const observe = useCallback(
    (el: HTMLElement, on: boolean) => {
      if (!roRef.current) roRef.current = new ResizeObserver(onResize);
      if (on) roRef.current.observe(el);
      else roRef.current.unobserve(el);
    },
    [onResize],
  );

  useEffect(
    () => () => {
      roRef.current?.disconnect();
      roRef.current = null;
    },
    [],
  );

  // the height of the scrolling element itself
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    setViewport(el.clientHeight);
    const ro = new ResizeObserver(() => setViewport(el.clientHeight));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scrollToIndex = useCallback((i: number, opts: { align?: VirtualAlign; behavior?: "auto" | "smooth" } = {}) => {
    const el = scrollRef.current;
    const count = indexRef.current.count;
    if (!el || !count) return;
    const target = clamp(Math.round(i), 0, count - 1);
    const align = opts.align ?? "auto";
    const token = ++cancel.current;
    const want = () => scrollTarget(indexRef.current, target, align, el.scrollTop, el.clientHeight);
    const first = want();
    const near = Math.abs(first - el.scrollTop) < el.clientHeight * 2;
    const smooth = opts.behavior === "smooth" && near && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (smooth) el.scrollTo({ top: first, behavior: "smooth" });
    else el.scrollTop = first;
    // rows far from the top are only estimates until they are measured, so aim again a few times
    let frames = 0;
    const settle = () => {
      if (token !== cancel.current) return;
      const t = want();
      if (Math.abs(t - el.scrollTop) > 1) el.scrollTop = t;
      if (++frames < 8) requestAnimationFrame(settle);
    };
    if (smooth) window.setTimeout(() => token === cancel.current && settle(), 500);
    else requestAnimationFrame(settle);
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      scrollToIndex,
      scrollToTop: () => scrollToIndex(0, { align: "start" }),
      scrollToEnd: (o) => scrollToIndex(indexRef.current.count - 1, { align: "end", behavior: o?.behavior }),
      get element() {
        return scrollRef.current;
      },
    }),
    [scrollToIndex],
  );

  useLayoutEffect(() => {
    if (initialIndex !== undefined) scrollToIndex(initialIndex, { align: "start", behavior: "auto" });
    // only on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Stay at the bottom only if you were at the bottom a moment ago. That is judged from the live scroll position against the height
  // before this update, so a scroll that has not fired its event yet still counts as you leaving the bottom.
  const prevN = useRef(n);
  const lastHeight = useRef(0);
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (followOutput && el && n > prevN.current && lastHeight.current - el.scrollTop - el.clientHeight < 24) {
      scrollToIndex(n - 1, { align: "end", behavior: "auto" });
    }
    prevN.current = n;
  }, [n, followOutput, scrollToIndex]);
  useLayoutEffect(() => {
    if (scrollRef.current) lastHeight.current = scrollRef.current.scrollHeight;
  });

  const { start, end } = visibleRange(index, scrollTop, viewport);
  const from = Math.max(0, start - overscan);
  const to = Math.min(n - 1, end + overscan);
  const sticky = stickyIndices?.length && n ? stickyState(index, stickyIndices, scrollTop) : null;

  const rendered: number[] = [];
  const f = focused.current;
  const keepFocused = f >= 0 && f < n && (f < from || f > to) && f !== sticky?.index;
  if (keepFocused && f < from) rendered.push(f);
  for (let i = from; i <= to; i++) if (i !== sticky?.index) rendered.push(i);
  if (keepFocused && f > to) rendered.push(f);

  const renderedCount = rendered.length + (sticky ? 1 : 0);
  useEffect(() => {
    if (n) onRangeRef.current?.({ start, end, total: n, rendered: renderedCount });
  }, [start, end, n, renderedCount]);

  const endReachedFor = useRef(-1);
  useEffect(() => {
    if (!hasMore || loading || !n || end < n - 1 - endThreshold || endReachedFor.current === n) return;
    endReachedFor.current = n;
    onEndRef.current?.();
  }, [hasMore, loading, n, end, endThreshold]);

  return (
    <div
      ref={scrollRef}
      role="list"
      aria-label={label}
      aria-busy={loading || undefined}
      tabIndex={0}
      onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
      onWheel={() => cancel.current++}
      onTouchStart={() => cancel.current++}
      onKeyDown={() => cancel.current++}
      onFocus={(e) => {
        const row = (e.target as HTMLElement).closest<HTMLElement>("[data-index]");
        focused.current = row ? Number(row.dataset.index) : -1;
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) focused.current = -1;
      }}
      style={{ height, overflowAnchor: "none" }}
      className={cn(
        "relative overflow-y-auto overscroll-contain outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/70 focus-visible:ring-inset",
        className,
      )}
    >
      {n === 0 ? (
        empty
      ) : (
        <>
          {sticky ? (
            <div className="sticky top-0 z-10 h-0">
              <Row key={sticky.index} index={sticky.index} total={n} offset={sticky.shift} gap={gap} observe={observe}>
                {renderItem(items[sticky.index], sticky.index)}
              </Row>
            </div>
          ) : null}
          <div className="relative w-full" style={{ height: index.total() }}>
            {rendered.map((i) => (
              <Row key={getKey ? getKey(items[i], i) : i} index={i} total={n} offset={index.offset(i)} gap={gap} observe={observe}>
                {renderItem(items[i], i)}
              </Row>
            ))}
          </div>
          {loading ? (
            <div role="status" className="flex items-center justify-center gap-2 py-4 text-[12.5px] text-zinc-500 dark:text-zinc-400">
              <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />
              Loading more
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
