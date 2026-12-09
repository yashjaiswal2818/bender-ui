"use client";

import React, { useState } from "react";
import { Moon, Rss, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { SiteFooter } from "./site-footer";

const GitHub = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.5 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.9 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5z" />
  </svg>
);
const X = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.8 2.5h3.3l-7.2 8.2 8.5 11.3h-6.6l-5.2-6.8-6 6.8H1.3l7.7-8.8L.9 2.5h6.8l4.7 6.2 5.4-6.2zm-1.2 17.5h1.8L7.5 4.4H5.5l11.1 15.6z" />
  </svg>
);

export default function SiteFooterDemo() {
  const [dark, setDark] = useState(false);
  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div className="relative w-full max-w-[1000px] overflow-hidden rounded-[24px] shadow-[0_0_0_1px_rgba(28,25,23,0.08),0_30px_70px_-24px_rgba(28,25,23,0.3)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]">
        <button type="button" onClick={() => setDark((d) => !d)} aria-label={dark ? "Light mode" : "Dark mode"} className="absolute right-4 top-4 z-10 grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-stone-500 transition-colors hover:bg-black/5 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100">
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
        <SiteFooter
          brand="Northbeam"
          logo={<span className="grid h-7 w-7 place-items-center rounded-lg bg-[#c2410c] text-[13px] font-bold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]">N</span>}
          tagline="The workspace for product teams that would rather ship than update status docs."
          onSubscribe={() => new Promise<void>((r) => setTimeout(r, 900))}
          columns={[
            { title: "Product", links: [{ label: "Overview", href: "#" }, { label: "Automations", href: "#" }, { label: "Insights", href: "#", badge: "New" }, { label: "Pricing", href: "#" }, { label: "Changelog", href: "#" }] },
            { title: "Developers", links: [{ label: "Docs", href: "#" }, { label: "API reference", href: "#" }, { label: "CLI", href: "#" }, { label: "Status", href: "#" }] },
            { title: "Company", links: [{ label: "About", href: "#" }, { label: "Careers", href: "#", badge: "Hiring" }, { label: "Customers", href: "#" }, { label: "Press kit", href: "#" }] },
            { title: "Legal", links: [{ label: "Privacy", href: "#" }, { label: "Terms", href: "#" }, { label: "Security", href: "#" }, { label: "DPA", href: "#" }] },
          ]}
          socials={[
            { label: "GitHub", href: "#", icon: <GitHub /> },
            { label: "X", href: "#", icon: <X /> },
            { label: "RSS", href: "#", icon: <Rss /> },
          ]}
          status={{ label: "All systems normal", state: "ok" }}
          office={{ city: "Oslo", timeZone: "Europe/Oslo" }}
          legal="© 2026 Northbeam AS"
        />
      </div>
    </div>
  );
}
