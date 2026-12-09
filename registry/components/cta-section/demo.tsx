"use client";

import React, { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { CtaSection } from "./cta-section";

export default function CtaSectionDemo() {
  const [dark, setDark] = useState(false);
  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div className="relative w-full max-w-[920px]">
        <button type="button" onClick={() => setDark((d) => !d)} aria-label={dark ? "Light mode" : "Dark mode"} className="absolute right-4 top-4 z-10 grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-stone-500 transition-colors hover:bg-black/5 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100">
          {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
        <CtaSection
          eyebrow="Free for small teams"
          title={
            <>
              Ship the next release <em>this week</em>, not next quarter.
            </>
          }
          description="Bring your issues, docs and deploys into one place. Most teams are set up before lunch."
          primary={{ label: "Start for free", href: "#" }}
          secondary={{ label: "Book a demo", href: "#" }}
          command="npx create-northbeam@latest"
          proof={{ people: ["MC", "DK", "RS", "AM", "TP"], rating: 4.9, text: "from 1,200+ reviews on G2 and Capterra" }}
          ticker={["SOC 2 Type II", "99.99% uptime", "GDPR ready", "SSO and SCIM", "EU and US hosting", "24/5 human support"]}
          className="shadow-[0_0_0_1px_rgba(28,25,23,0.07)] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.07)]"
        />
      </div>
    </div>
  );
}
