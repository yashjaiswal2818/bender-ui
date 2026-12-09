"use client";

import React from "react";
import { Clock, Mail, MessageCircle } from "lucide-react";
import { ContactForm } from "./contact-form";

export default function ContactFormDemo() {
  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="grid w-full max-w-[880px] overflow-hidden rounded-[24px] bg-[#0c0c0e] shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <aside className="relative border-b border-white/[0.06] bg-[radial-gradient(120%_80%_at_0%_0%,rgba(56,189,248,0.10),transparent_60%)] p-7 md:border-b-0 md:border-r">
          <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-zinc-500">Contact</p>
          <h2 className="mt-2 font-display text-[26px] font-semibold leading-[1.1] tracking-[-0.03em] text-zinc-50">Talk to a human.</h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-zinc-400">Questions about plans, migrations or a custom contract. A real person reads every message.</p>
          <ul className="mt-7 space-y-4 text-[13px]">
            {[
              { icon: Clock, title: "Reply within a day", sub: "Mon–Fri, 9–18 CET" },
              { icon: Mail, title: "hello@northbeam.app", sub: "For anything else" },
              { icon: MessageCircle, title: "Community chat", sub: "2,300 builders, quick answers" },
            ].map(({ icon: Icon, title, sub }) => (
              <li key={title} className="flex gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-white/[0.05] text-zinc-300 ring-1 ring-white/[0.06]">
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span>
                  <span className="block font-medium text-zinc-200">{title}</span>
                  <span className="block text-[12px] text-zinc-500">{sub}</span>
                </span>
              </li>
            ))}
          </ul>
        </aside>
        <div className="p-7">
          <ContactForm onSubmit={() => new Promise((r) => setTimeout(r, 1400))} />
        </div>
      </div>
    </div>
  );
}
