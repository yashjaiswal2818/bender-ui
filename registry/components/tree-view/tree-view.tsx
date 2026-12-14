"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronRight, File, FileCode2, FileJson, FileText, Folder, FolderOpen, Image as ImageIcon, Minus } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TreeNode {
  /** Unique across the whole tree */
  id: string;
  /** Text shown for the row, and what typeahead and the filter match against */
  label: string;
  /** Rows with a `children` array are folders, even when it is empty */
  children?: TreeNode[];
  /** Greyed out: it cannot be selected, ticked or renamed, but folders still open */
  disabled?: boolean;
}

export interface TreeViewProps {
  /** The tree, as nested data */
  nodes: TreeNode[];
  /** How rows are selected: one, many (Ctrl/⌘-click and Shift-click, Shift+arrows) or none */
  selectionMode?: "single" | "multiple" | "none";
  /** Selected ids, when you control them */
  selected?: string[];
  /** Selected ids to start with */
  defaultSelected?: string[];
  /** Called with the selected ids whenever they change */
  onSelectedChange?: (ids: string[]) => void;
  /** Open folders, when you control them */
  expanded?: string[];
  /** Folders open at the start */
  defaultExpanded?: string[];
  /** Called with the open folders whenever they change */
  onExpandedChange?: (ids: string[]) => void;
  /** Show a checkbox on every row. A folder shows a dash when only some of what is inside it is ticked. */
  checkable?: boolean;
  /** Ticked ids, when you control them. Only rows without children count; folders are worked out from them. */
  checked?: string[];
  /** Ticked ids to start with */
  defaultChecked?: string[];
  /** Called with the ticked rows (those without children) whenever they change */
  onCheckedChange?: (ids: string[]) => void;
  /** Let a row be renamed with F2 or a double-click. The new name shows at once; keep your own data in step with `onRename`. */
  renameable?: boolean;
  /** Called with the row's id and its new name */
  onRename?: (id: string, label: string) => void;
  /** Show only rows whose label contains this text, with their parents, and open the folders that hold them */
  filter?: string;
  /** Replace the default icon, which follows the file extension */
  renderIcon?: (node: TreeNode, state: { isFolder: boolean; open: boolean }) => React.ReactNode;
  /** Indent per level, in px */
  indent?: number;
  /** Accessible name for the tree */
  label?: string;
  /** Additional classes */
  className?: string;
}

type Row = { id: string; node: TreeNode; level: number; parent: string | null; isFolder: boolean; open: boolean; pos: number; size: number };

const ROW_H = 32;
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

function useControllable<T>(value: T | undefined, initial: T, onChange?: (v: T) => void) {
  const [inner, setInner] = useState(initial);
  const controlled = value !== undefined;
  const set = (next: T) => {
    if (!controlled) setInner(next);
    onChange?.(next);
  };
  return [controlled ? (value as T) : inner, set] as const;
}

const EXT_ICON: Record<string, { icon: React.ElementType; tone: string }> = {
  ts: { icon: FileCode2, tone: "text-sky-500 dark:text-sky-400" },
  tsx: { icon: FileCode2, tone: "text-sky-500 dark:text-sky-400" },
  js: { icon: FileCode2, tone: "text-amber-500 dark:text-amber-400" },
  jsx: { icon: FileCode2, tone: "text-amber-500 dark:text-amber-400" },
  css: { icon: FileCode2, tone: "text-fuchsia-500 dark:text-fuchsia-400" },
  html: { icon: FileCode2, tone: "text-orange-500 dark:text-orange-400" },
  json: { icon: FileJson, tone: "text-yellow-600 dark:text-yellow-400" },
  md: { icon: FileText, tone: "text-zinc-500 dark:text-zinc-400" },
  txt: { icon: FileText, tone: "text-zinc-500 dark:text-zinc-400" },
  png: { icon: ImageIcon, tone: "text-emerald-500 dark:text-emerald-400" },
  jpg: { icon: ImageIcon, tone: "text-emerald-500 dark:text-emerald-400" },
  webp: { icon: ImageIcon, tone: "text-emerald-500 dark:text-emerald-400" },
  svg: { icon: ImageIcon, tone: "text-emerald-500 dark:text-emerald-400" },
};

function defaultIcon(node: TreeNode, isFolder: boolean, open: boolean) {
  if (isFolder) {
    const I = open ? FolderOpen : Folder;
    return <I className="h-4 w-4 text-amber-500 dark:text-amber-300" />;
  }
  const ext = node.label.includes(".") ? node.label.split(".").pop()!.toLowerCase() : "";
  const m = EXT_ICON[ext] ?? { icon: File, tone: "text-zinc-400 dark:text-zinc-500" };
  const I = m.icon;
  return <I className={cn("h-4 w-4", m.tone)} />;
}

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const at = text.toLowerCase().indexOf(q.toLowerCase());
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded-[3px] bg-amber-300/40 px-px text-inherit dark:bg-amber-300/25">{text.slice(at, at + q.length)}</mark>
      {text.slice(at + q.length)}
    </>
  );
}

export function TreeView({
  nodes,
  selectionMode = "single",
  selected: selectedProp,
  defaultSelected = [],
  onSelectedChange,
  expanded: expandedProp,
  defaultExpanded = [],
  onExpandedChange,
  checkable = false,
  checked: checkedProp,
  defaultChecked = [],
  onCheckedChange,
  renameable = false,
  onRename,
  filter = "",
  renderIcon,
  indent = 16,
  label = "Tree",
  className,
}: TreeViewProps) {
  const reduce = Boolean(useReducedMotion());
  const [selectedIds, setSelectedIds] = useControllable(selectedProp, defaultSelected, onSelectedChange);
  const [expandedIds, setExpandedIds] = useControllable(expandedProp, defaultExpanded, onExpandedChange);
  const [checkedIds, setCheckedIds] = useControllable(checkedProp, defaultChecked, onCheckedChange);
  const selected = useMemo(() => new Set(selectedIds), [selectedIds]);
  const expandedSet = useMemo(() => new Set(expandedIds), [expandedIds]);
  const checkedSet = useMemo(() => new Set(checkedIds), [checkedIds]);

  const [names, setNames] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState<string | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const anchor = useRef<string | null>(null);
  const pendingFocus = useRef<string | null>(null);
  const rowEls = useRef(new Map<string, HTMLDivElement>());
  const typed = useRef({ text: "", timer: 0 });

  const nameOf = (n: TreeNode) => names[n.id] ?? n.label;

  /* a map of the whole tree: parents, and the rows without children under each node */
  const info = useMemo(() => {
    const parent = new Map<string, string | null>();
    const leaves = new Map<string, string[]>();
    const nodeById = new Map<string, TreeNode>();
    const folders: string[] = [];
    const walk = (list: TreeNode[], p: string | null) => {
      for (const n of list) {
        parent.set(n.id, p);
        nodeById.set(n.id, n);
        if (n.children) {
          folders.push(n.id);
          walk(n.children, n.id);
          const ls = n.children.length ? n.children.flatMap((c) => leaves.get(c.id) ?? []) : [n.id];
          leaves.set(n.id, ls);
        } else {
          leaves.set(n.id, [n.id]);
        }
      }
    };
    walk(nodes, null);
    return { parent, leaves, nodeById, folders };
  }, [nodes]);

  /* the filter: what shows, and which folders it forces open */
  const q = filter.trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!q) return null;
    const show = new Set<string>();
    const open = new Set<string>();
    const walk = (list: TreeNode[], ancestors: string[], inMatchedFolder: boolean) => {
      for (const n of list) {
        const match = (names[n.id] ?? n.label).toLowerCase().includes(q);
        if (match) {
          show.add(n.id);
          ancestors.forEach((a) => {
            show.add(a);
            open.add(a);
          });
        } else if (inMatchedFolder) {
          show.add(n.id); // inside a folder that matched: shown, but it does not force anything open
        }
        if (n.children) walk(n.children, [...ancestors, n.id], inMatchedFolder || match);
      }
    };
    walk(nodes, [], false);
    return { show, open };
  }, [nodes, q, names]);

  const rows = useMemo(() => {
    const out: Row[] = [];
    const walk = (list: TreeNode[], level: number, parent: string | null) => {
      const sibs = filtered ? list.filter((n) => filtered.show.has(n.id)) : list;
      sibs.forEach((n, i) => {
        const isFolder = Array.isArray(n.children);
        const open = isFolder && (expandedSet.has(n.id) || !!filtered?.open.has(n.id));
        out.push({ id: n.id, node: n, level, parent, isFolder, open, pos: i + 1, size: sibs.length });
        if (isFolder && open) walk(n.children!, level + 1, n.id);
      });
    };
    walk(nodes, 0, null);
    return out;
  }, [nodes, expandedSet, filtered]);

  const ids = rows.map((r) => r.id);
  const tabId = focusId && ids.includes(focusId) ? focusId : (ids.find((id) => selected.has(id)) ?? ids[0] ?? null);

  // after the keyboard moves focus to a row that may only just have appeared
  useEffect(() => {
    const want = pendingFocus.current;
    if (!want) return;
    const el = rowEls.current.get(want);
    if (el) {
      el.focus({ preventScroll: false });
      pendingFocus.current = null;
    }
  });

  const moveTo = (id: string | null) => {
    if (!id) return;
    pendingFocus.current = id;
    setFocusId(id);
  };

  /* ---- checking ---- */
  const enabledLeaves = (id: string) => (info.leaves.get(id) ?? []).filter((l) => !info.nodeById.get(l)?.disabled);
  const checkState = (id: string): "checked" | "unchecked" | "mixed" => {
    const ls = enabledLeaves(id);
    if (ls.length === 0) return "unchecked";
    const n = ls.filter((l) => checkedSet.has(l)).length;
    return n === 0 ? "unchecked" : n === ls.length ? "checked" : "mixed";
  };
  const toggleCheck = (id: string) => {
    const ls = enabledLeaves(id);
    if (ls.length === 0) return;
    const all = ls.every((l) => checkedSet.has(l));
    const next = new Set(checkedSet);
    ls.forEach((l) => (all ? next.delete(l) : next.add(l)));
    setCheckedIds([...next]);
  };

  /* ---- opening ---- */
  const setOpen = (id: string, open: boolean) => {
    if (!open && focusId && focusId !== id) {
      for (let p = info.parent.get(focusId); p; p = info.parent.get(p) ?? null) {
        if (p === id) {
          moveTo(id);
          break;
        }
      }
    }
    const next = new Set(expandedSet);
    if (open) next.add(id);
    else next.delete(id);
    setExpandedIds([...next]);
  };

  /* ---- selecting ---- */
  const select = (id: string, mods: { toggle?: boolean; range?: boolean } = {}) => {
    if (selectionMode === "none" || info.nodeById.get(id)?.disabled) return;
    if (selectionMode === "single") {
      setSelectedIds([id]);
      anchor.current = id;
      return;
    }
    if (mods.range && anchor.current && ids.includes(anchor.current)) {
      const a = ids.indexOf(anchor.current);
      const b = ids.indexOf(id);
      setSelectedIds(ids.slice(Math.min(a, b), Math.max(a, b) + 1).filter((x) => !info.nodeById.get(x)?.disabled));
      return;
    }
    anchor.current = id;
    if (mods.toggle) setSelectedIds(selected.has(id) ? [...selected].filter((x) => x !== id) : [...selected, id]);
    else setSelectedIds([id]);
  };

  const activate = (row: Row, mods: { toggle?: boolean; range?: boolean } = {}) => {
    select(row.id, mods);
    if (row.isFolder && !mods.toggle && !mods.range) setOpen(row.id, !row.open);
  };

  /* ---- renaming ---- */
  const startRename = (id: string) => {
    if (!renameable || info.nodeById.get(id)?.disabled) return;
    setEditing(id);
  };
  const finishRename = (id: string, value: string | null, fromKeyboard: boolean) => {
    setEditing(null);
    if (fromKeyboard) {
      pendingFocus.current = id;
      setFocusId(id);
    }
    const node = info.nodeById.get(id);
    const v = value?.trim();
    if (!node || !v || v === nameOf(node)) return;
    setNames((n) => ({ ...n, [id]: v }));
    onRename?.(id, v);
  };

  /* ---- keyboard ---- */
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (editing || e.altKey) return;
    const id = tabId;
    if (!id) return;
    const i = ids.indexOf(id);
    const row = rows[i];
    if (!row) return;
    const go = (to: number, extend = false) => {
      const t = ids[clamp(to, 0, ids.length - 1)];
      moveTo(t);
      if (extend && selectionMode === "multiple") {
        if (!anchor.current) anchor.current = id;
        select(t, { range: true });
      }
    };
    switch (e.key) {
      case "ArrowDown":
        go(i + 1, e.shiftKey);
        break;
      case "ArrowUp":
        go(i - 1, e.shiftKey);
        break;
      case "Home":
        go(0, e.shiftKey);
        break;
      case "End":
        go(ids.length - 1, e.shiftKey);
        break;
      case "ArrowRight":
        if (row.isFolder && !row.open) setOpen(id, true);
        else if (row.isFolder && row.open && rows[i + 1]?.parent === id) moveTo(rows[i + 1].id);
        break;
      case "ArrowLeft":
        if (row.isFolder && row.open && !filtered?.open.has(id)) setOpen(id, false);
        else if (row.parent) moveTo(row.parent);
        break;
      case "Enter":
        activate(row);
        break;
      case " ":
        if (checkable) {
          if (!row.node.disabled) toggleCheck(id);
        } else select(id, { toggle: selectionMode === "multiple" });
        break;
      case "F2":
        startRename(id);
        break;
      case "*": {
        const sibs = rows.filter((r) => r.parent === row.parent && r.isFolder).map((r) => r.id);
        const next = new Set(expandedSet);
        sibs.forEach((s) => next.add(s));
        setExpandedIds([...next]);
        break;
      }
      case "a":
      case "A":
        if ((e.metaKey || e.ctrlKey) && selectionMode === "multiple") {
          setSelectedIds(ids.filter((x) => !info.nodeById.get(x)?.disabled));
          break;
        }
        return typeahead(e, i);
      default:
        return typeahead(e, i);
    }
    e.preventDefault();
  };

  const typeahead = (e: React.KeyboardEvent, from: number) => {
    if (e.key.length !== 1 || e.ctrlKey || e.metaKey) return;
    window.clearTimeout(typed.current.timer);
    typed.current.text += e.key.toLowerCase();
    typed.current.timer = window.setTimeout(() => (typed.current.text = ""), 700);
    const text = typed.current.text;
    const start = text.length === 1 ? from + 1 : from;
    for (let k = 0; k < rows.length; k++) {
      const r = rows[(start + k) % rows.length];
      if (nameOf(r.node).toLowerCase().startsWith(text)) {
        moveTo(r.id);
        break;
      }
    }
    e.preventDefault();
  };

  const motionOn = mounted && !reduce;
  const animate = motionOn && !q;

  return (
    <div className={cn("w-full text-[13.5px]", className)}>
      <div
        role="tree"
        aria-label={label}
        aria-multiselectable={selectionMode === "multiple" ? true : undefined}
        onKeyDown={onKeyDown}
        className="relative select-none"
      >
        <AnimatePresence initial={false}>
          {rows.map((row) => {
            const isSel = selected.has(row.id);
            const state = checkable ? checkState(row.id) : null;
            const name = nameOf(row.node);
            const disabled = !!row.node.disabled;
            return (
              <motion.div
                key={row.id}
                ref={(el: HTMLDivElement | null) => {
                  if (el) rowEls.current.set(row.id, el);
                  else rowEls.current.delete(row.id);
                }}
                role="treeitem"
                aria-level={row.level + 1}
                aria-setsize={row.size}
                aria-posinset={row.pos}
                aria-expanded={row.isFolder ? row.open : undefined}
                aria-selected={selectionMode !== "none" ? isSel : undefined}
                aria-checked={state ? (state === "mixed" ? "mixed" : state === "checked") : undefined}
                aria-disabled={disabled || undefined}
                tabIndex={row.id === tabId ? 0 : -1}
                onFocus={() => setFocusId(row.id)}
                onClick={(e) => activate(row, { toggle: e.metaKey || e.ctrlKey, range: e.shiftKey })}
                onDoubleClick={() => startRename(row.id)}
                initial={animate ? { height: 0, opacity: 0 } : false}
                animate={{ height: ROW_H, opacity: 1 }}
                exit={animate ? { height: 0, opacity: 0 } : { opacity: 0, transition: { duration: 0 } }}
                transition={{ duration: animate ? 0.18 : 0, ease: [0.22, 1, 0.36, 1] }}
                className={cn(
                  "relative cursor-pointer overflow-hidden rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-400/80",
                  isSel ? "bg-indigo-500/10 text-indigo-800 dark:bg-indigo-400/15 dark:text-indigo-100" : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/[0.05]",
                  disabled && "cursor-default hover:bg-transparent dark:hover:bg-transparent",
                )}
              >
                {Array.from({ length: row.level }, (_, l) => (
                  <span key={l} aria-hidden className="pointer-events-none absolute bottom-0 top-0 w-px bg-zinc-200 dark:bg-white/[0.07]" style={{ left: 8 + l * indent + 8 }} />
                ))}
                <div className={cn("flex items-center gap-1.5 pr-2", disabled && "opacity-45")} style={{ height: ROW_H, paddingLeft: 8 + row.level * indent }}>
                  <span
                    className="grid h-4 w-4 shrink-0 place-items-center text-zinc-400 dark:text-zinc-500"
                    onClick={(e) => {
                      if (!row.isFolder) return;
                      e.stopPropagation();
                      setOpen(row.id, !row.open);
                    }}
                  >
                    {row.isFolder ? <ChevronRight className={cn("h-3.5 w-3.5", motionOn && "transition-transform duration-150", row.open && "rotate-90")} /> : null}
                  </span>
                  {state ? (
                    <span
                      aria-hidden
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!disabled) toggleCheck(row.id);
                      }}
                      className={cn(
                        "grid h-4 w-4 shrink-0 cursor-pointer place-items-center rounded-[5px] ring-1 transition-colors",
                        state === "unchecked" ? "bg-white ring-zinc-300 dark:bg-white/[0.04] dark:ring-white/20" : "bg-indigo-500 text-white ring-indigo-500",
                      )}
                    >
                      {state === "checked" ? <Check className="h-3 w-3" strokeWidth={3} /> : state === "mixed" ? <Minus className="h-3 w-3" strokeWidth={3} /> : null}
                    </span>
                  ) : null}
                  <span className="grid shrink-0 place-items-center">{renderIcon ? renderIcon(row.node, { isFolder: row.isFolder, open: row.open }) : defaultIcon(row.node, row.isFolder, row.open)}</span>
                  {editing === row.id ? (
                    <RenameInput initial={name} isFolder={row.isFolder} onDone={(v, key) => finishRename(row.id, v, key)} />
                  ) : (
                    <span className="min-w-0 flex-1 truncate">
                      <Highlight text={name} query={filter} />
                    </span>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        {rows.length === 0 ? (
          <p role="status" className="px-3 py-6 text-center text-[13px] text-zinc-400 dark:text-zinc-500">
            {q ? `Nothing matches “${filter.trim()}”` : "Nothing here yet"}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function RenameInput({ initial, isFolder, onDone }: { initial: string; isFolder: boolean; onDone: (value: string | null, fromKeyboard: boolean) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const done = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.focus();
    const dot = initial.lastIndexOf(".");
    el.setSelectionRange(0, !isFolder && dot > 0 ? dot : initial.length);
  }, [initial, isFolder]);
  const finish = (v: string | null, fromKeyboard: boolean) => {
    if (done.current) return;
    done.current = true;
    onDone(v, fromKeyboard);
  };
  return (
    <input
      ref={ref}
      defaultValue={initial}
      aria-label="New name"
      spellCheck={false}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") finish(e.currentTarget.value, true);
        else if (e.key === "Escape") finish(null, true);
      }}
      onBlur={(e) => finish(e.currentTarget.value, false)}
      className="h-6 min-w-0 flex-1 rounded-md bg-white px-1.5 text-[13.5px] text-zinc-900 outline-none ring-1 ring-indigo-400/80 dark:bg-zinc-950 dark:text-zinc-100"
    />
  );
}
