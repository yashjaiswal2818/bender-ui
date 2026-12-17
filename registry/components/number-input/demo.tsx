"use client";

import React, { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { NumberInput } from "./number-input";

const PLACES = [
  { id: "us", name: "United States", locale: "en-US", currency: "USD" },
  { id: "in", name: "India", locale: "en-IN", currency: "INR" },
  { id: "de", name: "Germany", locale: "de-DE", currency: "EUR" },
] as const;

const Key = ({ children }: { children: React.ReactNode }) => (
  <kbd className="rounded-md bg-white/[0.07] px-1.5 py-0.5 font-sans text-[11px] font-medium text-zinc-300 ring-1 ring-white/[0.08]">{children}</kbd>
);

export default function NumberInputDemo() {
  const [place, setPlace] = useState<(typeof PLACES)[number]["id"]>("us");
  const [seats, setSeats] = useState<number | null>(48);
  const [price, setPrice] = useState<number | null>(1249.5);
  const [off, setOff] = useState<number | null>(15);
  const where = PLACES.find((p) => p.id === place) ?? PLACES[0];

  const money = useMemo(() => new Intl.NumberFormat(where.locale, { style: "currency", currency: where.currency, currencyDisplay: "narrowSymbol" }), [where]);
  const subtotal = (seats ?? 0) * (price ?? 0);
  const saving = (subtotal * (off ?? 0)) / 100;
  const total = subtotal - saving;

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-[760px] flex-col gap-6 rounded-[26px] bg-[#0d0d10] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:flex-row md:p-6">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div>
            <p className="font-display text-[22px] font-semibold leading-none tracking-[-0.03em] text-zinc-50">Price a team plan</p>
            <p className="mt-2 text-[13px] leading-relaxed text-zinc-400">Type, press the arrow keys, hold the buttons, or grab a label and drag it sideways.</p>
          </div>

          <div role="group" aria-label="Where the customer is" className="flex w-fit gap-1 rounded-full bg-white/[0.04] p-1 ring-1 ring-white/[0.06]">
            {PLACES.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={place === p.id}
                onClick={() => setPlace(p.id)}
                className={cn(
                  "rounded-full px-3 py-1 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/70",
                  place === p.id ? "bg-zinc-100 text-zinc-950" : "text-zinc-400 hover:text-zinc-200",
                )}
              >
                {p.name}
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-col gap-4">
            <NumberInput label="Seats" min={1} max={500} step={1} value={seats} onChange={setSeats} locale={where.locale} />
            <NumberInput label="Price per seat" currency={where.currency} min={0} step={0.5} largeStep={50} value={price} onChange={setPrice} locale={where.locale} />
            <NumberInput label="Discount" suffix="%" min={0} max={100} step={5} fractionDigits={0} value={off} onChange={setOff} locale={where.locale} />
          </div>

          <p className="text-[11.5px] leading-relaxed text-zinc-500">
            <Key>↑</Key> <Key>↓</Key> step, <Key>⇧</Key> ten times more, <Key>⌥</Key> ten times finer. Same number, written the way each place writes it.
          </p>
        </div>

        <div className="flex flex-col justify-between gap-5 rounded-2xl bg-white/[0.03] p-5 ring-1 ring-white/[0.06] md:w-[250px]">
          <dl className="flex flex-col gap-2.5 text-[13px]">
            <div className="flex justify-between gap-3">
              <dt className="text-zinc-500">Subtotal</dt>
              <dd className="tabular-nums text-zinc-300">{money.format(subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-zinc-500">Discount{off ? ` (${off}%)` : ""}</dt>
              <dd className="tabular-nums text-emerald-400">{saving ? `−${money.format(saving)}` : money.format(0)}</dd>
            </div>
          </dl>
          <div>
            <p className="text-[11.5px] font-medium uppercase tracking-[0.08em] text-zinc-500">Total per month</p>
            <p data-total className="mt-1 font-display text-[30px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-zinc-50">
              {money.format(total)}
            </p>
            <p className="mt-2 text-[12px] tabular-nums text-zinc-500">{seats ? `${money.format(total / seats)} a seat` : "Add a seat count"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
