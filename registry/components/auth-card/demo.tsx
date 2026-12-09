"use client";

import React, { useState } from "react";
import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/utils";
import { AuthCard } from "./auth-card";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export default function AuthCardDemo() {
  const [dark, setDark] = useState(false);
  return (
    <div className={cn("flex w-full justify-center px-4 py-10", dark && "dark")}>
      <div className="grid w-full max-w-[880px] overflow-hidden rounded-[26px] bg-[#f5f3ee] shadow-[0_0_0_1px_rgba(28,25,23,0.06)] md:grid-cols-2 dark:bg-stone-900 dark:shadow-[0_0_0_1px_rgba(255,255,255,0.06)]">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#2f5d50] p-8 text-[#eef3ee] md:flex">
          <div aria-hidden="true" className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#3d7565]" />
          <div aria-hidden="true" className="absolute -bottom-28 -left-16 h-64 w-64 rounded-full bg-[#264d42]" />
          <span className="relative flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em]">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-[#eef3ee] text-[13px] font-bold text-[#2f5d50]">F</span>
            Fernway
          </span>
          <figure className="relative">
            <blockquote className="font-display text-[22px] font-medium leading-[1.3] tracking-[-0.02em]">
              “We moved our whole field team over in a week. Nobody asked how to log in, which is the best review a login screen can get.”
            </blockquote>
            <figcaption className="mt-5 text-[13px] text-[#c9dbd2]">
              <span className="font-semibold text-[#eef3ee]">Ama Mensah</span> · Head of Operations, Ledgerly
            </figcaption>
          </figure>
        </aside>
        <div className="relative flex items-center justify-center p-6 sm:p-10">
          <button type="button" onClick={() => setDark((d) => !d)} aria-label={dark ? "Light mode" : "Dark mode"} className="absolute right-4 top-4 grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-stone-500 transition-colors hover:bg-black/5 hover:text-stone-900 dark:hover:bg-white/[0.06] dark:hover:text-stone-100">
            {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <AuthCard
            providers={["google", "github"]}
            onProvider={() => wait(900)}
            onSubmit={async (v, mode) => {
              await wait(900);
              if (mode === "sign-in" && v.password !== "fernway") throw new Error("That email and password don't match. Try again or use a sign-in link.");
            }}
            onMagicLink={() => wait(900)}
          />
        </div>
      </div>
    </div>
  );
}
