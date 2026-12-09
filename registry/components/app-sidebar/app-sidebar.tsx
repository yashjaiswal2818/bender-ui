"use client";

import React, { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, ChevronDown, ChevronsUpDown, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SidebarItem {
  /** Unique id, passed to onNavigate */
  id: string;
  /** Label */
  label: string;
  /** Icon element */
  icon?: ReactNode;
  /** Count or short tag on the right */
  badge?: number | string;
  /** Nested items, shown when the parent is open */
  children?: SidebarItem[];
}

export interface SidebarSection {
  /** Unique id */
  id: string;
  /** Small heading; leave out for an untitled group */
  label?: string;
  /** Items in this group */
  items: SidebarItem[];
}

export interface SidebarWorkspace {
  id: string;
  name: string;
  /** Plan or role under the name */
  detail?: string;
  /** Square logo; defaults to the initial on the accent colour */
  logo?: ReactNode;
}

export interface AppSidebarProps {
  /** Groups of navigation items */
  sections: SidebarSection[];
  /** Controlled active item id */
  active?: string;
  /** Initially active item id */
  defaultActive?: string;
  /** Called when an item is chosen */
  onNavigate?: (id: string) => void;
  /** Workspaces for the switcher; the first is selected by default */
  workspaces: SidebarWorkspace[];
  /** Meter at the bottom, e.g. storage or seats */
  usage?: { label: string; used: number; total: number; unit?: string };
  /** Signed-in person */
  user?: { name: string; email: string; avatar?: ReactNode };
  /** Controlled collapsed state */
  collapsed?: boolean;
  /** Initial collapsed state */
  defaultCollapsed?: boolean;
  /** Called when collapsed changes */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** Brand colour for the active item and meter, any CSS colour */
  accent?: string;
  /** Additional classes */
  className?: string;
}

function Tip({ show, label }: { show: boolean; label: string }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.span
          role="tooltip"
          initial={{ opacity: 0, x: -4 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -4, transition: { duration: 0.08 } }}
          transition={{ type: "spring", bounce: 0.2, visualDuration: 0.2 }}
          className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-lg bg-stone-900 px-2 py-1 text-[12px] font-medium text-white shadow-lg dark:bg-stone-100 dark:text-stone-900"
        >
          {label}
        </motion.span>
      )}
    </AnimatePresence>
  );
}

export function AppSidebar({
  sections,
  active,
  defaultActive,
  onNavigate,
  workspaces,
  usage,
  user,
  collapsed,
  defaultCollapsed = false,
  onCollapsedChange,
  accent = "#c2410c",
  className,
}: AppSidebarProps) {
  const reduce = Boolean(useReducedMotion());
  const uid = useId();
  const [innerActive, setInnerActive] = useState(defaultActive ?? sections[0]?.items[0]?.id);
  const current = active ?? innerActive;
  const [innerCollapsed, setInnerCollapsed] = useState(defaultCollapsed);
  const isCollapsed = collapsed ?? innerCollapsed;
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => {
    const s = new Set<string>();
    sections.forEach((sec) => sec.items.forEach((it) => it.children?.some((c) => c.id === (active ?? defaultActive)) && s.add(it.id)));
    return s;
  });
  const [ws, setWs] = useState(workspaces[0]);
  const [wsOpen, setWsOpen] = useState(false);
  const [tip, setTip] = useState<string | null>(null);
  const wsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!wsOpen) return;
    const down = (e: PointerEvent) => !wsRef.current?.contains(e.target as Node) && setWsOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setWsOpen(false);
    window.addEventListener("pointerdown", down);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("keydown", key);
    };
  }, [wsOpen]);

  const toggleCollapsed = () => {
    const next = !isCollapsed;
    if (collapsed === undefined) setInnerCollapsed(next);
    onCollapsedChange?.(next);
    setWsOpen(false);
  };
  const go = (id: string) => {
    if (active === undefined) setInnerActive(id);
    onNavigate?.(id);
  };

  const spring = reduce ? { duration: 0 } : { type: "spring" as const, bounce: 0, visualDuration: 0.38 };
  const logo = (w: SidebarWorkspace, size = "h-7 w-7") =>
    w.logo ?? (
      <span className={cn("grid shrink-0 place-items-center rounded-lg text-[12px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]", size)} style={{ background: accent }}>
        {w.name[0]}
      </span>
    );

  const renderItem = (it: SidebarItem, depth = 0): ReactNode => {
    const on = current === it.id;
    const hasKids = !!it.children?.length;
    const open = openGroups.has(it.id);
    const childActive = it.children?.some((c) => c.id === current);
    return (
      <li>
        <div className="relative">
          <button
            type="button"
            aria-current={on ? "page" : undefined}
            aria-expanded={hasKids ? open : undefined}
            onClick={() => {
              if (hasKids && !isCollapsed) {
                setOpenGroups((s) => {
                  const n = new Set(s);
                  if (n.has(it.id)) n.delete(it.id);
                  else n.add(it.id);
                  return n;
                });
              } else go(hasKids ? it.children![0].id : it.id);
            }}
            onMouseEnter={() => isCollapsed && setTip(it.id)}
            onMouseLeave={() => setTip(null)}
            onFocus={() => isCollapsed && setTip(it.id)}
            onBlur={() => setTip(null)}
            className={cn(
              "group relative flex h-8 w-full cursor-pointer items-center gap-2.5 rounded-lg text-[13px] outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--accent)]",
              isCollapsed ? "justify-center px-0" : depth ? "pl-[34px] pr-2" : "px-2",
              on ? "font-medium text-stone-900 dark:text-stone-50" : childActive && isCollapsed ? "text-stone-900 dark:text-stone-50" : "text-stone-600 hover:bg-stone-200/50 hover:text-stone-900 dark:text-stone-400 dark:hover:bg-white/[0.04] dark:hover:text-stone-100"
            )}
          >
            {on && (
              <motion.span
                layoutId={`${uid}-active`}
                className="absolute inset-0 rounded-lg bg-white shadow-[0_0_0_1px_rgba(28,25,23,0.06),0_1px_3px_rgba(28,25,23,0.08)] dark:bg-white/[0.07] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]"
                transition={spring}
              />
            )}
            {on && !depth && <motion.span layoutId={`${uid}-bar`} className="absolute -left-2 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[var(--accent)]" transition={spring} />}
            {it.icon && (
              <span className={cn("relative grid h-4 w-4 shrink-0 place-items-center [&>svg]:h-4 [&>svg]:w-4", on || (childActive && isCollapsed) ? "text-[var(--accent)]" : "text-stone-400 group-hover:text-stone-600 dark:text-stone-500 dark:group-hover:text-stone-300")}>
                {it.icon}
              </span>
            )}
            {!isCollapsed && (
              <>
                <span className="relative flex-1 truncate text-left">{it.label}</span>
                {it.badge !== undefined && (
                  <span className={cn("relative rounded-full px-1.5 text-[11px] font-medium tabular-nums leading-[18px]", on ? "bg-[color-mix(in_oklab,var(--accent)_14%,transparent)] text-[var(--accent)]" : "bg-stone-200/70 text-stone-600 dark:bg-white/[0.06] dark:text-stone-400")}>
                    {it.badge}
                  </span>
                )}
                {hasKids && (
                  <motion.span className="relative text-stone-400" animate={{ rotate: open ? 0 : -90 }} transition={spring}>
                    <ChevronDown className="h-3.5 w-3.5" />
                  </motion.span>
                )}
              </>
            )}
            {isCollapsed && it.badge !== undefined && <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />}
          </button>
          {isCollapsed && <Tip show={tip === it.id} label={it.badge !== undefined ? `${it.label} · ${it.badge}` : it.label} />}
        </div>
        <AnimatePresence initial={false}>
          {hasKids && open && !isCollapsed && (
            <motion.ul
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={spring}
              className="relative mt-0.5 space-y-0.5 overflow-hidden before:absolute before:bottom-1 before:left-[17px] before:top-1 before:w-px before:bg-stone-200 dark:before:bg-white/[0.08]"
            >
              {it.children!.map((c) => (
                <React.Fragment key={c.id}>{renderItem(c, 1)}</React.Fragment>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </li>
    );
  };

  const pct = usage ? Math.min(1, usage.used / usage.total) : 0;

  return (
    <motion.aside
      aria-label="Main navigation"
      initial={false}
      animate={{ width: isCollapsed ? 64 : 248 }}
      transition={spring}
      className={cn("relative flex h-full shrink-0 flex-col bg-stone-100/80 dark:bg-stone-900/60", className)}
      style={{ ["--accent" as string]: accent }}
    >
      {/* Workspace switcher */}
      <div ref={wsRef} className={cn("relative p-3", isCollapsed && "px-2")}>
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={wsOpen}
          onClick={() => !isCollapsed && setWsOpen((o) => !o)}
          className={cn("flex h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl px-2 text-left outline-none transition-colors hover:bg-stone-200/50 focus-visible:ring-2 focus-visible:ring-[var(--accent)] dark:hover:bg-white/[0.04]", isCollapsed && "justify-center px-0")}
        >
          {logo(ws)}
          {!isCollapsed && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-semibold tracking-[-0.01em] text-stone-900 dark:text-stone-50">{ws.name}</span>
                {ws.detail && <span className="block truncate text-[11.5px] text-stone-500">{ws.detail}</span>}
              </span>
              <ChevronsUpDown className="h-3.5 w-3.5 shrink-0 text-stone-400" />
            </>
          )}
        </button>
        <AnimatePresence>
          {wsOpen && (
            <motion.ul
              role="listbox"
              initial={{ opacity: 0, y: -4, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.1 } }}
              transition={{ type: "spring", bounce: 0.15, visualDuration: 0.25 }}
              className="absolute inset-x-3 top-[58px] z-40 origin-top rounded-xl bg-white p-1 shadow-[0_0_0_1px_rgba(28,25,23,0.08),0_16px_40px_-12px_rgba(28,25,23,0.3)] dark:bg-stone-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08),0_20px_50px_-12px_rgba(0,0,0,0.8)]"
            >
              {workspaces.map((w) => (
                <li key={w.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={w.id === ws.id}
                    onClick={() => {
                      setWs(w);
                      setWsOpen(false);
                    }}
                    className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-stone-100 dark:hover:bg-white/[0.05]"
                  >
                    {logo(w, "h-6 w-6")}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-stone-900 dark:text-stone-100">{w.name}</span>
                      {w.detail && <span className="block truncate text-[11px] text-stone-500">{w.detail}</span>}
                    </span>
                    {w.id === ws.id && <Check className="h-3.5 w-3.5 text-[var(--accent)]" />}
                  </button>
                </li>
              ))}
            </motion.ul>
          )}
        </AnimatePresence>
      </div>

      {/* Navigation */}
      <nav className={cn("flex-1 overflow-y-auto overflow-x-hidden pb-6 [scrollbar-width:none] [mask-image:linear-gradient(to_bottom,#000_calc(100%-28px),transparent)]", isCollapsed ? "px-2" : "px-3")}>
        {sections.map((sec, i) => (
          <div key={sec.id} className={cn(i > 0 && "mt-5")}>
            {sec.label &&
              (isCollapsed ? (
                <div className="mx-auto mb-2 h-px w-6 bg-stone-200 dark:bg-white/[0.08]" />
              ) : (
                <p className="mb-1.5 px-2 text-[11px] font-medium uppercase tracking-[0.08em] text-stone-400 dark:text-stone-500">{sec.label}</p>
              ))}
            <ul className="space-y-0.5">
              {sec.items.map((it) => (
                <React.Fragment key={it.id}>{renderItem(it)}</React.Fragment>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer: usage, person, collapse */}
      <div className={cn("space-y-3 border-t border-stone-200/80 p-3 dark:border-white/[0.06]", isCollapsed && "px-2")}>
        {usage && !isCollapsed && (
          <div className="rounded-xl bg-white p-3 shadow-[0_0_0_1px_rgba(28,25,23,0.06)] dark:bg-white/[0.03] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.05)]">
            <div className="flex items-baseline justify-between text-[12px]">
              <span className="font-medium text-stone-700 dark:text-stone-200">{usage.label}</span>
              <span className="tabular-nums text-stone-500">
                {usage.used}/{usage.total}
                {usage.unit ? ` ${usage.unit}` : ""}
              </span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-100 dark:bg-white/[0.06]">
              <motion.div className="h-full rounded-full" style={{ background: pct > 0.9 ? "#b91c1c" : accent }} initial={{ width: 0 }} animate={{ width: `${pct * 100}%` }} transition={{ type: "spring", bounce: 0, visualDuration: 0.9, delay: 0.2 }} />
            </div>
          </div>
        )}
        <div className={cn("flex items-center gap-2", isCollapsed && "flex-col")}>
          {user && (
            <div className={cn("flex min-w-0 flex-1 items-center gap-2.5", isCollapsed && "justify-center")}>
              {user.avatar ?? (
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-stone-300 text-[11px] font-semibold text-stone-700 dark:bg-stone-700 dark:text-stone-200">
                  {user.name.split(" ").map((p) => p[0]).join("").slice(0, 2)}
                </span>
              )}
              {!isCollapsed && (
                <span className="min-w-0">
                  <span className="block truncate text-[12.5px] font-medium text-stone-900 dark:text-stone-100">{user.name}</span>
                  <span className="block truncate text-[11px] text-stone-500">{user.email}</span>
                </span>
              )}
            </div>
          )}
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-lg text-stone-400 transition-colors hover:bg-stone-200/60 hover:text-stone-700 focus-visible:outline-2 focus-visible:outline-[var(--accent)] dark:hover:bg-white/[0.06] dark:hover:text-stone-200"
          >
            {isCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </motion.aside>
  );
}
