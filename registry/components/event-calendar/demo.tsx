"use client";

import React, { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { EventCalendar, eventDot, fromDay, toDay, type CalendarEvent, type EventColor } from "./event-calendar";

const SEED: CalendarEvent[] = [
  { id: "board", title: "Board prep", start: "2026-11-30", end: "2026-12-01", color: "violet" },
  { id: "design", title: "Design review", start: "2026-12-02", time: "10:30", color: "sky" },
  { id: "standup", title: "Standup", start: "2026-12-07", time: "09:30", color: "indigo" },
  { id: "offsite", title: "Team offsite", start: "2026-12-09", end: "2026-12-11", color: "emerald" },
  { id: "launch", title: "Launch week", start: "2026-12-14", end: "2026-12-18", color: "violet" },
  { id: "payroll", title: "Payroll", start: "2026-12-15", color: "amber" },
  { id: "asha", title: "1:1 with Asha", start: "2026-12-15", time: "14:00", color: "sky" },
  { id: "investors", title: "Investor update", start: "2026-12-16", time: "16:00", color: "rose" },
  { id: "release", title: "Release v2.4", start: "2026-12-17", time: "11:00", color: "indigo" },
  { id: "retro", title: "Retro", start: "2026-12-18", time: "10:00", color: "emerald" },
  { id: "planning", title: "Sprint planning", start: "2026-12-18", time: "11:30", color: "indigo" },
  { id: "lunch", title: "Team lunch", start: "2026-12-18", time: "13:00", color: "amber" },
  { id: "customer", title: "Customer call", start: "2026-12-18", time: "15:00", color: "sky" },
  { id: "party", title: "Holiday party", start: "2026-12-23", time: "18:00", color: "rose" },
  { id: "closed", title: "Office closed", start: "2026-12-25", end: "2026-12-27", color: "rose" },
  { id: "review", title: "Year-end review", start: "2026-12-29", end: "2026-12-30", color: "violet" },
  { id: "break", title: "Winter break", start: "2026-12-31", end: "2027-01-03", color: "emerald" },
];

const CYCLE: EventColor[] = ["indigo", "sky", "emerald", "amber", "rose", "violet"];

const heading = new Intl.DateTimeFormat("en-US", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const short = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", timeZone: "UTC" });

export default function EventCalendarDemo() {
  const [events, setEvents] = useState<CalendarEvent[]>(SEED);
  const [selected, setSelected] = useState<string>("2026-12-18");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");

  const day = toDay(selected);
  const agenda = useMemo(
    () =>
      events
        .filter((e) => toDay(e.start) <= day && toDay(e.end ?? e.start) >= day)
        .sort((a, b) => (a.time ?? "").localeCompare(b.time ?? "") || a.title.localeCompare(b.title)),
    [events, day],
  );

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const t = title.trim();
    if (!t) return;
    setEvents((all) => [...all, { id: `new-${all.length}-${Date.now()}`, title: t, start: selected, color: CYCLE[all.length % CYCLE.length] }]);
    setTitle("");
  };

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-[1040px] flex-col gap-4 rounded-[26px] bg-[#0d0d10] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:p-5">
        <div className="min-w-0">
          <EventCalendar
            events={events}
            defaultMonth="2026-12"
            selected={selected}
            onSelect={setSelected}
            onEventClick={(ev) => {
              setSelected(ev.start);
              setNote(
                `${ev.title}: ${ev.end && ev.end !== ev.start ? `${short.format(new Date(toDay(ev.start) * 86400000))} to ${short.format(new Date(toDay(ev.end) * 86400000))}` : "one day"}`,
              );
            }}
            onEventMove={(ev, start, end) => {
              setEvents((all) => all.map((x) => (x.id === ev.id ? { ...x, start, end } : x)));
              setSelected(start);
              setNote(`Moved ${ev.title} to ${short.format(new Date(toDay(start) * 86400000))}`);
            }}
            className="ring-0"
          />
        </div>

        <div className="grid gap-x-8 gap-y-4 rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/[0.06] md:grid-cols-[1fr_320px]">
          <div className="flex min-w-0 flex-col gap-3">
            <div>
              <p className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-zinc-500">Agenda</p>
              <p data-agenda-title className="mt-1 font-display text-[19px] font-semibold leading-tight tracking-[-0.02em] text-zinc-50">
                {heading.format(new Date(day * 86400000))}
              </p>
            </div>

            <ul data-agenda className="flex min-h-[120px] flex-1 flex-col gap-1.5">
              {agenda.length === 0 && <li className="text-[13px] text-zinc-500">Nothing planned. Add something below.</li>}
              {agenda.map((e) => (
                <li key={e.id} className="group flex items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-white/[0.04]">
                  <span className={cn("size-2 shrink-0 rounded-full", eventDot(e.color))} />
                  <span className="w-[46px] shrink-0 text-[12px] tabular-nums text-zinc-500">{e.time ?? "All day"}</span>
                  <span className="min-w-0 flex-1 truncate text-[13px] text-zinc-200">{e.title}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${e.title}`}
                    onClick={() => setEvents((all) => all.filter((x) => x.id !== e.id))}
                    className="rounded p-0.5 text-zinc-600 opacity-0 outline-none transition-opacity hover:text-zinc-200 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-indigo-400/80 group-hover:opacity-100"
                  >
                    <X className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col justify-end gap-3">
            <form onSubmit={add} className="flex items-center gap-2">
              <input
                aria-label="New event title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Add to this day"
                maxLength={40}
                className="h-9 min-w-0 flex-1 rounded-lg bg-white/[0.04] px-3 text-[13px] text-zinc-100 outline-none ring-1 ring-white/[0.08] placeholder:text-zinc-600 focus:ring-2 focus:ring-indigo-400/70"
              />
              <button
                type="submit"
                aria-label="Add event"
                className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-950 outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-indigo-400/80"
              >
                <Plus className="size-4" />
              </button>
            </form>

            <p data-note aria-live="polite" className="min-h-[34px] text-[12px] leading-relaxed text-zinc-500">
              {note || "Drag an event to another day. From the keyboard, Space picks one up and the arrow keys move it."}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
