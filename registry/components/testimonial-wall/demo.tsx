"use client";

import React from "react";
import { Star } from "lucide-react";
import { TestimonialWall, type Testimonial } from "./testimonial-wall";

const ITEMS: Testimonial[] = [
  { name: "Mira Lindqvist", role: "Head of Design, Northbeam", quote: <>We replaced three tools with it in a week. <mark>The team actually opens it every morning</mark>, which never happened with the old stack.</> },
  { name: "Dev Kapoor", role: "Staff Engineer, Parcel", quote: <>Preview deploys on every branch changed how we review. Designers comment on the real thing now, not screenshots.</> },
  { name: "Theo Park", role: "Founder, Smallbatch", quote: <>Set it up on a Sunday, invited the team Monday. <mark>Zero training sessions.</mark></> },
  { name: "Rin Sato", role: "Product Lead, Oddfellow", quote: <>The automations alone save our support team about six hours a week. The audit log keeps legal happy too.</> },
  { name: "Ama Mensah", role: "CTO, Ledgerly", quote: <>We moved 40 repos over in an afternoon. Rollbacks take one click, and <mark>nobody has paged me since</mark>.</> },
  { name: "Jonas Weber", role: "Engineering Manager, Fieldnote", quote: <>Fast in a way you feel. Search returns before I finish typing.</> },
  { name: "Lucía Ortega", role: "Ops, Tandem Health", quote: <>Permissions are finally something I can explain to an auditor in one slide.</> },
  { name: "Sam Okafor", role: "Indie developer", quote: <>The free tier is honest. I shipped two side projects on it before I paid a cent, and <mark>upgrading took ten seconds</mark>.</> },
  { name: "Hana Ito", role: "Design Engineer, Kiln", quote: <>Every interaction feels considered. It is the first tool our designers asked us to buy.</> },
  { name: "Oliver Grant", role: "VP Product, Copperline", quote: <>Our planning meetings went from an hour to twenty minutes because the roadmap is already up to date.</> },
  { name: "Priya Raman", role: "Data Lead, Orbital", quote: <>The insights view answered questions we used to file tickets for. <mark>Retention is right there.</mark></> },
  { name: "Leo Brandt", role: "Founder, Quietmode", quote: <>Support replied in four minutes on a Saturday. With a fix.</> },
];

export default function TestimonialWallDemo() {
  return (
    <div className="dark w-full px-6 py-12 sm:px-10">
      <div className="mx-auto max-w-[1040px]">
        <div className="mx-auto max-w-[520px] text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/[0.04] py-1 pl-2 pr-3 text-[12px] text-zinc-400 ring-1 ring-white/[0.07]">
            <span className="flex">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} className="h-3 w-3 fill-amber-300 text-amber-300" />
              ))}
            </span>
            <span>
              <span className="font-semibold text-zinc-200">4.9</span> from 1,200+ reviews
            </span>
          </div>
          <h2 className="mt-4 font-display text-[30px] font-semibold leading-[1.08] tracking-[-0.035em] text-zinc-50 sm:text-[36px]">
            Loved by teams who ship
          </h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-zinc-400">From two-person studios to platform teams of two hundred.</p>
        </div>
        <TestimonialWall className="mt-10" items={ITEMS} height={520} />
      </div>
    </div>
  );
}
