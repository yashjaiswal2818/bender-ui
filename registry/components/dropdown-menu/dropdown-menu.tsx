"use client";

import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MenuItem {
  /** An ordinary action. Leave `type` out */
  type?: "item";
  /** Unique key */
  id: string;
  /** Text shown for the item, also what typing a letter jumps to */
  label: string;
  /** Icon in the left slot */
  icon?: React.ReactNode;
  /** Shortcut hint on the right. It is a label only, so wire the keys yourself */
  shortcut?: string;
  /** Draw it in red, for actions that cannot be undone */
  destructive?: boolean;
  /** Greyed out and skipped by the keyboard */
  disabled?: boolean;
  /** Runs when the item is chosen. The menu closes after it */
  onSelect?: () => void;
}

export interface MenuCheckbox {
  type: "checkbox";
  /** Unique key */
  id: string;
  label: string;
  /** Whether the box is ticked */
  checked: boolean;
  /** Called with the new value. The menu stays open so a few can be flipped in one go */
  onCheckedChange: (checked: boolean) => void;
  shortcut?: string;
  disabled?: boolean;
}

export interface MenuRadioGroup {
  type: "radio";
  /** Unique key for the group */
  id: string;
  /** Value of the option that is on */
  value: string;
  /** Called with the chosen value. The menu stays open */
  onValueChange: (value: string) => void;
  /** The choices, in order */
  options: { value: string; label: string; disabled?: boolean }[];
}

export interface MenuLabel {
  /** A small heading over the items that follow */
  type: "label";
  label: string;
}

export interface MenuSeparator {
  /** A hairline between groups */
  type: "separator";
}

export interface MenuSubmenu {
  /** A row that opens another menu beside it */
  type: "submenu";
  /** Unique key */
  id: string;
  label: string;
  icon?: React.ReactNode;
  /** Entries of the nested menu */
  items: MenuEntry[];
}

export type MenuEntry = MenuItem | MenuCheckbox | MenuRadioGroup | MenuLabel | MenuSeparator | MenuSubmenu;

export interface DropdownMenuProps {
  /** What the trigger button shows */
  children: React.ReactNode;
  /** The entries of the menu, in order */
  items: MenuEntry[];
  /** Which edge of the trigger the menu lines up with */
  align?: "start" | "end";
  /** Open below or above the trigger */
  side?: "bottom" | "top";
  /** Width of the menu in px */
  width?: number;
  /** Accessible name of the menu */
  label?: string;
  /** Classes for the trigger button */
  className?: string;
  /** Classes for the menu panel */
  menuClassName?: string;
}

type Row = {
  key: string;
  kind: "item" | "checkbox" | "radio" | "submenu";
  label: string;
  icon?: React.ReactNode;
  shortcut?: string;
  destructive?: boolean;
  disabled?: boolean;
  checked?: boolean;
  activate?: () => void;
  items?: MenuEntry[];
};
type Drawn = { t: "row"; row: Row } | { t: "sep"; key: string } | { t: "label"; key: string; label: string };

/** One flat list of what to draw, with radio groups spread into their options. */
function flatten(items: MenuEntry[]): Drawn[] {
  const out: Drawn[] = [];
  items.forEach((e, n) => {
    if (e.type === "separator") out.push({ t: "sep", key: `sep-${n}` });
    else if (e.type === "label") out.push({ t: "label", key: `label-${n}`, label: e.label });
    else if (e.type === "checkbox") out.push({ t: "row", row: { key: e.id, kind: "checkbox", label: e.label, shortcut: e.shortcut, disabled: e.disabled, checked: e.checked, activate: () => e.onCheckedChange(!e.checked) } });
    else if (e.type === "radio") {
      e.options.forEach((o) => out.push({ t: "row", row: { key: `${e.id}:${o.value}`, kind: "radio", label: o.label, disabled: o.disabled, checked: e.value === o.value, activate: () => e.onValueChange(o.value) } }));
    } else if (e.type === "submenu") out.push({ t: "row", row: { key: e.id, kind: "submenu", label: e.label, icon: e.icon, items: e.items } });
    else out.push({ t: "row", row: { key: e.id, kind: "item", label: e.label, icon: e.icon, shortcut: e.shortcut, destructive: e.destructive, disabled: e.disabled, activate: e.onSelect } });
  });
  return out;
}

interface PanelProps {
  items: MenuEntry[];
  depth: number;
  label?: string;
  labelledBy?: string;
  /** Where focus lands when the panel opens. Null leaves it on the panel itself */
  enter: "first" | "last" | null;
  onCloseAll: () => void;
  onCloseSelf: () => void;
  onEnter?: () => void;
  className?: string;
  style?: React.CSSProperties;
  origin: string;
}

function Panel({ items, depth, label, labelledBy, enter, onCloseAll, onCloseSelf, onEnter, className, style, origin }: PanelProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId().replace(/:/g, "");
  const nodes = flatten(items);
  const rows = nodes.flatMap((n) => (n.t === "row" ? [n.row] : []));
  const enabled = rows.filter((r) => !r.disabled);
  const panel = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [active, setActive] = useState<string | null>(null);
  const [openSub, setOpenSub] = useState<string | null>(null);
  const [subEnter, setSubEnter] = useState<"first" | "last" | null>(null);
  const [bar, setBar] = useState({ top: 0, height: 0, on: false, fresh: true, danger: false });
  const barShown = useRef(false);
  const timers = useRef<{ open?: ReturnType<typeof setTimeout>; close?: ReturnType<typeof setTimeout> }>({});
  const typed = useRef({ text: "", timer: undefined as ReturnType<typeof setTimeout> | undefined });
  const [flip, setFlip] = useState(false);

  // The highlight is one pill that glides to whichever row is active.
  useLayoutEffect(() => {
    const el = active ? rowRefs.current[active] : null;
    if (!el) {
      barShown.current = false;
      setBar((b) => ({ ...b, on: false }));
      return;
    }
    setBar({ top: el.offsetTop, height: el.offsetHeight, on: true, fresh: !barShown.current, danger: Boolean(rows.find((r) => r.key === active)?.destructive) });
    barShown.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  useLayoutEffect(() => {
    if (depth > 0 && panel.current && panel.current.getBoundingClientRect().right > window.innerWidth - 8) setFlip(true);
  }, [depth]);

  useEffect(() => {
    const target = enter === "last" ? enabled[enabled.length - 1] : enter === "first" ? enabled[0] : null;
    if (target) rowRefs.current[target.key]?.focus({ preventScroll: true });
    else panel.current?.focus({ preventScroll: true });
    return () => {
      clearTimeout(timers.current.open);
      clearTimeout(timers.current.close);
      clearTimeout(typed.current.timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const focusRow = (key?: string) => {
    if (key) rowRefs.current[key]?.focus({ preventScroll: true });
  };

  const choose = (row: Row, via: "first" | null = null) => {
    if (row.disabled) return;
    if (row.kind === "submenu") {
      setSubEnter(via);
      setOpenSub(row.key);
      return;
    }
    row.activate?.();
    if (row.kind === "item") onCloseAll();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.target as HTMLElement).closest('[role="menu"]') !== panel.current) return; // a nested menu handles its own keys
    const cur = enabled.findIndex((r) => r.key === active);
    const here = rows.find((r) => r.key === active);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      focusRow(enabled[(cur + 1) % enabled.length]?.key);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      focusRow(enabled[(cur <= 0 ? enabled.length : cur) - 1]?.key);
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      focusRow(enabled[e.key === "Home" ? 0 : enabled.length - 1]?.key);
    } else if (e.key === "ArrowRight" && here?.kind === "submenu") {
      e.preventDefault();
      choose(here, "first");
    } else if (e.key === "ArrowLeft" && depth > 0) {
      e.preventDefault();
      onCloseSelf();
    } else if ((e.key === "Enter" || e.key === " ") && here) {
      e.preventDefault();
      choose(here, "first");
    } else if (e.key === "Escape") {
      e.preventDefault();
      if (depth > 0) onCloseSelf();
      else onCloseAll();
    } else if (e.key === "Tab") {
      e.preventDefault();
      onCloseAll();
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey && e.key !== " ") {
      // typeahead: type the start of a label to jump to it
      clearTimeout(typed.current.timer);
      typed.current.text += e.key.toLowerCase();
      typed.current.timer = setTimeout(() => (typed.current.text = ""), 700);
      const order = [...enabled.slice(cur + 1), ...enabled.slice(0, cur + 1)];
      focusRow(order.find((r) => r.label.toLowerCase().startsWith(typed.current.text))?.key);
    }
  };

  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 520, damping: 40 };
  let rowIndex = 0;

  return (
    <motion.div
      ref={panel}
      role="menu"
      tabIndex={-1}
      aria-label={label}
      aria-labelledby={labelledBy}
      aria-orientation="vertical"
      initial={{ opacity: 0, scale: reduce ? 1 : 0.95, y: reduce ? 0 : depth ? 0 : -4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: reduce ? 1 : 0.97, transition: { duration: reduce ? 0 : 0.12 } }}
      transition={spring}
      style={{ ...style, transformOrigin: origin }}
      onKeyDown={onKeyDown}
      onPointerEnter={onEnter}
      onPointerLeave={() => {
        setActive(null);
        if (!openSub) panel.current?.focus({ preventScroll: true });
      }}
      className={cn(
        "absolute z-50 rounded-2xl bg-white/95 p-1.5 text-zinc-900 shadow-[0_0_0_1px_rgba(24,24,27,0.08),0_20px_50px_-12px_rgba(0,0,0,0.35)] outline-none backdrop-blur-xl dark:bg-zinc-900/95 dark:text-zinc-100 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.09),0_24px_60px_-12px_rgba(0,0,0,0.8)]",
        depth > 0 && (flip ? "right-full mr-1.5" : "left-full ml-1.5"),
        className
      )}
    >
      <motion.span
        aria-hidden="true"
        initial={false}
        animate={{ y: bar.top, height: bar.height, opacity: bar.on ? 1 : 0 }}
        transition={{ y: bar.fresh || reduce ? { duration: 0 } : spring, height: bar.fresh || reduce ? { duration: 0 } : spring, opacity: { duration: reduce ? 0 : 0.12 } }}
        className={cn("pointer-events-none absolute inset-x-1.5 top-0 rounded-lg", bar.danger ? "bg-red-500/10 dark:bg-red-400/15" : "bg-zinc-900/[0.06] dark:bg-white/[0.09]")}
      />
      {nodes.map((n) => {
        if (n.t === "sep") return <div key={n.key} role="separator" className="my-1.5 h-px bg-zinc-200 dark:bg-white/[0.08]" />;
        if (n.t === "label") {
          return (
            <div key={n.key} role="presentation" className="px-2.5 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-zinc-400 dark:text-zinc-500">
              {n.label}
            </div>
          );
        }
        const row = n.row;
        const i = rowIndex++;
        const role = row.kind === "checkbox" ? "menuitemcheckbox" : row.kind === "radio" ? "menuitemradio" : "menuitem";
        const isSub = row.kind === "submenu";
        const toggle = row.kind === "checkbox" || row.kind === "radio";
        return (
          <motion.div
            key={row.key}
            ref={(el) => {
              rowRefs.current[row.key] = el;
            }}
            id={`${uid}-${row.key}`}
            role={role}
            tabIndex={-1}
            aria-disabled={row.disabled || undefined}
            aria-checked={toggle ? Boolean(row.checked) : undefined}
            aria-haspopup={isSub ? "menu" : undefined}
            aria-expanded={isSub ? openSub === row.key : undefined}
            initial={reduce ? false : { opacity: 0, x: -5 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.18, delay: reduce ? 0 : 0.03 + i * 0.016 }}
            onFocus={() => setActive(row.key)}
            onClick={() => choose(row)}
            onPointerMove={() => {
              // Only real pointer movement counts, so a menu opening under a resting cursor does not steal focus from the keyboard
              if (row.disabled || active === row.key) return;
              clearTimeout(timers.current.open);
              clearTimeout(timers.current.close);
              focusRow(row.key);
              if (isSub) timers.current.open = setTimeout(() => (setSubEnter(null), setOpenSub(row.key)), 110);
              else if (openSub) timers.current.close = setTimeout(() => setOpenSub(null), 160);
            }}
            className={cn(
              "relative flex cursor-default items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] outline-none",
              row.disabled && "pointer-events-none opacity-40",
              row.destructive ? "text-red-600 dark:text-red-400" : "text-zinc-800 dark:text-zinc-200"
            )}
          >
            <span className={cn("grid h-4 w-4 shrink-0 place-items-center", row.destructive ? "text-red-500/80" : "text-zinc-500 dark:text-zinc-400")}>
              {toggle ? (
                <AnimatePresence initial={false}>
                  {row.checked && (
                    <motion.span key="on" initial={{ scale: reduce ? 1 : 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: reduce ? 1 : 0.4, opacity: 0 }} transition={{ duration: reduce ? 0 : 0.14 }} className="grid place-items-center text-zinc-900 dark:text-zinc-50">
                      {row.kind === "radio" ? <span className="h-1.5 w-1.5 rounded-full bg-current" /> : <Check className="h-4 w-4" strokeWidth={2.4} />}
                    </motion.span>
                  )}
                </AnimatePresence>
              ) : (
                row.icon
              )}
            </span>
            <span className="min-w-0 flex-1 truncate">{row.label}</span>
            {row.shortcut && <span className="font-mono text-[11.5px] tracking-wide text-zinc-400 dark:text-zinc-500">{row.shortcut}</span>}
            {isSub && <ChevronRight className="h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500" />}

            <AnimatePresence>
              {isSub && openSub === row.key && row.items && (
                <Panel
                  key="sub"
                  items={row.items}
                  depth={depth + 1}
                  labelledBy={`${uid}-${row.key}`}
                  enter={subEnter}
                  onCloseAll={onCloseAll}
                  onCloseSelf={() => {
                    setOpenSub(null);
                    focusRow(row.key);
                  }}
                  onEnter={() => clearTimeout(timers.current.close)}
                  style={{ top: -7, minWidth: 192 }}
                  origin="top left"
                />
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </motion.div>
  );
}

export function DropdownMenu({ children, items, align = "start", side = "bottom", width = 232, label = "Menu", className, menuClassName }: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const [enter, setEnter] = useState<"first" | "last" | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const uid = useId().replace(/:/g, "");

  const close = useCallback(() => {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", down);
    return () => document.removeEventListener("pointerdown", down);
  }, [open]);

  return (
    <div ref={wrap} className="relative inline-block">
      <button
        ref={trigger}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${uid}-menu` : undefined}
        onClick={(e) => {
          // a click with no pointer (detail 0) came from the keyboard, so land on the first item
          setEnter(e.detail === 0 ? "first" : null);
          setOpen((o) => !o);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setEnter(e.key === "ArrowDown" ? "first" : "last");
            setOpen(true);
          }
        }}
        className={cn(
          "inline-flex cursor-pointer items-center gap-2.5 rounded-full bg-white py-1.5 pl-1.5 pr-3.5 text-[14px] font-medium text-zinc-900 outline-none ring-1 ring-zinc-200 transition-colors hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-zinc-900 dark:bg-white/[0.06] dark:text-zinc-100 dark:ring-white/10 dark:hover:bg-white/10 dark:focus-visible:ring-white/70",
          className
        )}
      >
        {children}
        <ChevronDown className={cn("h-4 w-4 text-zinc-400 transition-transform duration-200", open && "rotate-180")} />
      </button>
      <AnimatePresence>
        {open && (
          <Panel
            key="root"
            items={items}
            depth={0}
            label={label}
            enter={enter}
            onCloseAll={close}
            onCloseSelf={close}
            origin={`${side === "bottom" ? "top" : "bottom"} ${align === "start" ? "left" : "right"}`}
            style={{ width }}
            className={cn(side === "bottom" ? "top-full mt-2" : "bottom-full mb-2", align === "start" ? "left-0" : "right-0", menuClassName)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
