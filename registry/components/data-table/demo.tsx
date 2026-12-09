"use client";

import React, { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Bell, Copy, Download, Moon, Search, Send, Sun, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { DataTable, type DataTableColumn } from "./data-table";

type Status = "Paid" | "Pending" | "Overdue" | "Refunded";
type Invoice = { id: string; customer: string; email: string; plan: string; status: Status; amount: number; date: string; day: number };

const PEOPLE = [
  ["Mira Lindqvist", "Northbeam"], ["Dev Kapoor", "Parcel"], ["Theo Park", "Smallbatch"], ["Rin Sato", "Oddfellow"],
  ["Ama Mensah", "Ledgerly"], ["Jonas Weber", "Fieldnote"], ["Lucía Ortega", "Tandem"], ["Sam Okafor", "Quietmode"],
  ["Hana Ito", "Kiln"], ["Oliver Grant", "Copperline"], ["Priya Raman", "Orbital"], ["Leo Brandt", "Hexwell"],
  ["Nora Kim", "Facet"], ["Felix Moreau", "Tidal"], ["Zara Ali", "Fernway"], ["Ivo Novak", "Stackyard"],
  ["Elena Rossi", "Lumen"], ["Kai Tanaka", "Nimbus"],
];
const STATUSES: Status[] = ["Paid", "Paid", "Pending", "Paid", "Overdue", "Paid", "Refunded", "Pending"];
const PLANS = ["Starter", "Team", "Team", "Business"];
const PRICE: Record<string, number> = { Starter: 29, Team: 149, Business: 490 };

const INVOICES: Invoice[] = PEOPLE.map(([name, co], i) => {
  const plan = PLANS[(i * 3) % 4];
  const seats = 1 + ((i * 7) % 9);
  const day = 28 - ((i * 5) % 27);
  return {
    id: `INV-${2041 + i}`,
    customer: name,
    email: `${name.split(" ")[0].toLowerCase()}@${co.toLowerCase()}.com`,
    plan,
    status: STATUSES[i % STATUSES.length],
    amount: PRICE[plan] * (plan === "Starter" ? 1 : seats),
    date: `Nov ${day}`,
    day,
  };
});

// Muted status colours: sage, ochre, brick and stone. Readable, never loud.
const TONE: Record<Status, string> = {
  Paid: "bg-emerald-50 text-emerald-800 ring-emerald-600/15 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20",
  Pending: "bg-amber-50 text-amber-800 ring-amber-600/15 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20",
  Overdue: "bg-red-50 text-red-800 ring-red-600/15 dark:bg-red-400/10 dark:text-red-300 dark:ring-red-400/20",
  Refunded: "bg-stone-100 text-stone-600 ring-stone-500/15 dark:bg-white/[0.06] dark:text-stone-400 dark:ring-white/10",
};
const DOT: Record<Status, string> = { Paid: "bg-emerald-600", Pending: "bg-amber-500", Overdue: "bg-red-600", Refunded: "bg-stone-400" };

const money = (n: number) => `$${n.toLocaleString("en-US")}.00`;

const COLUMNS: DataTableColumn<Invoice>[] = [
  {
    key: "customer",
    header: "Customer",
    width: "34%",
    sortValue: (r) => r.customer,
    cell: (r) => (
      <span className="flex items-center gap-2.5">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-stone-100 text-[10.5px] font-semibold text-stone-600 dark:bg-white/[0.06] dark:text-stone-300">
          {r.customer.split(" ").map((p) => p[0]).join("")}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-medium text-stone-900 dark:text-stone-100">{r.customer}</span>
          <span className="block truncate text-[12px] text-stone-500">{r.email}</span>
        </span>
      </span>
    ),
  },
  { key: "id", header: "Invoice", sortValue: (r) => r.id, cell: (r) => <span className="font-mono text-[12px] text-stone-500">{r.id}</span> },
  {
    key: "status",
    header: "Status",
    sortValue: (r) => r.status,
    cell: (r) => (
      <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11.5px] font-medium ring-1 ring-inset", TONE[r.status])}>
        <span className={cn("h-1.5 w-1.5 rounded-full", DOT[r.status])} />
        {r.status}
      </span>
    ),
  },
  { key: "plan", header: "Plan", sortValue: (r) => r.plan, cell: (r) => r.plan },
  { key: "date", header: "Issued", sortValue: (r) => r.day, cell: (r) => <span className="text-stone-500">{r.date}</span> },
  { key: "amount", header: "Amount", align: "right", sortValue: (r) => r.amount, cell: (r) => <span className="font-medium text-stone-900 dark:text-stone-100">{money(r.amount)}</span> },
];

const FILTERS = ["All", "Paid", "Pending", "Overdue"] as const;

export default function DataTableDemo() {
  const [rows, setRows] = useState(INVOICES);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [q, setQ] = useState("");
  const [dark, setDark] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  const shown = useMemo(
    () => rows.filter((r) => (filter === "All" || r.status === filter) && (r.customer + r.email + r.id).toLowerCase().includes(q.toLowerCase())),
    [rows, filter, q]
  );
  const flash = (t: string) => {
    setNote(t);
    window.setTimeout(() => setNote((n) => (n === t ? null : n)), 2200);
  };

  return (
    <div className={cn("flex w-full items-center justify-center px-4 py-10", dark && "dark")}>
      <div className={cn("w-full max-w-[880px] rounded-[26px] p-5 transition-colors sm:p-6", dark ? "bg-stone-900" : "bg-[#f6f4f0]")}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[17px] font-semibold tracking-[-0.02em] text-stone-900 dark:text-stone-50">Invoices</h3>
            <p className="text-[12.5px] text-stone-500">November · {money(rows.reduce((a, r) => a + r.amount, 0))} billed</p>
          </div>
          <div className="flex items-center gap-2">
            <label className="flex h-8 items-center gap-2 rounded-lg bg-white px-2.5 text-stone-400 shadow-[0_0_0_1px_rgba(28,25,23,0.08)] focus-within:shadow-[0_0_0_2px_#0f766e] dark:bg-stone-950 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]">
              <Search className="h-3.5 w-3.5" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search invoices" className="w-32 bg-transparent text-[13px] text-stone-900 outline-none placeholder:text-stone-400 dark:text-stone-100" />
            </label>
            <button type="button" onClick={() => setDark((d) => !d)} aria-label={dark ? "Light mode" : "Dark mode"} className="grid h-8 w-8 cursor-pointer place-items-center rounded-lg bg-white text-stone-500 shadow-[0_0_0_1px_rgba(28,25,23,0.08)] transition-colors hover:text-stone-900 dark:bg-stone-950 dark:text-stone-400 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)] dark:hover:text-stone-100">
              {dark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
        <div role="tablist" aria-label="Filter by status" className="mb-3 flex gap-1">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              role="tab"
              aria-selected={filter === f}
              onClick={() => setFilter(f)}
              className={cn("relative cursor-pointer rounded-full px-3 py-1 text-[12.5px] font-medium transition-colors", filter === f ? "text-stone-900 dark:text-stone-50" : "text-stone-500 hover:text-stone-800 dark:hover:text-stone-200")}
            >
              {filter === f && <motion.span layoutId="dt-filter" className="absolute inset-0 rounded-full bg-white shadow-[0_0_0_1px_rgba(28,25,23,0.08),0_1px_2px_rgba(28,25,23,0.06)] dark:bg-white/[0.08] dark:shadow-none" transition={{ type: "spring", bounce: 0.2, visualDuration: 0.3 }} />}
              <span className="relative">{f}</span>
            </button>
          ))}
        </div>
        <DataTable
          rows={shown}
          columns={COLUMNS}
          getRowId={(r) => r.id}
          pageSize={6}
          caption="Invoices"
          empty="No invoices match that search."
          bulkActions={[
            { id: "remind", label: "Remind", icon: <Bell /> },
            { id: "export", label: "Export", icon: <Download /> },
            { id: "delete", label: "Delete", icon: <Trash2 />, danger: true },
          ]}
          onBulkAction={(a, ids) => {
            if (a === "delete") setRows((r) => r.filter((x) => !ids.includes(x.id)));
            flash(a === "delete" ? `Deleted ${ids.length} invoices` : a === "remind" ? `Reminders sent to ${ids.length} customers` : `Exported ${ids.length} invoices`);
          }}
          rowActions={[
            { id: "send", label: "Send receipt", icon: <Send /> },
            { id: "copy", label: "Copy invoice ID", icon: <Copy /> },
            { id: "delete", label: "Delete", icon: <Trash2 />, danger: true },
          ]}
          onRowAction={(a, row) => {
            if (a === "delete") setRows((r) => r.filter((x) => x.id !== row.id));
            flash(a === "send" ? `Receipt sent to ${row.email}` : a === "copy" ? `Copied ${row.id}` : `Deleted ${row.id}`);
          }}
        />
        <div aria-live="polite" className="mt-3 h-5 text-center text-[12px] text-stone-500">
          <AnimatePresence mode="popLayout">
            {note && (
              <motion.span key={note} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} className="inline-block">
                {note}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
