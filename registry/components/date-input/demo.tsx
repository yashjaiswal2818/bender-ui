"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { ArrowRight, MoonStar } from "lucide-react";
import { DateInput, addDays, diffDays, startOfDay } from "./date-input";

const short = new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric" });

const PHRASES = ["tomorrow", "next friday", "in 2 weeks", "3 days ago", "dec 25", "25/12/2027", "2027-03-04", "end of month"];

export default function DateInputDemo() {
  const [checkIn, setCheckIn] = useState<Date | null>(null);
  const [checkOut, setCheckOut] = useState<Date | null>(null);
  const [today, setToday] = useState<Date | undefined>(undefined);
  const [reminder, setReminder] = useState<Date | null>(null);

  // today is read after the page loads, so the server and the browser draw the same first frame
  useEffect(() => setToday(startOfDay(new Date())), []);

  const nights = checkIn && checkOut ? diffDays(checkOut, checkIn) : null;

  return (
    <MotionConfig reducedMotion="user">
      <div className="dark flex w-full items-center justify-center px-4 py-10">
        <div className="flex w-full max-w-[820px] flex-col gap-6 rounded-[26px] bg-[#0d0d10] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:p-7">
          <div>
            <p className="text-[12px] font-medium text-zinc-500">Date input</p>
            <p className="mt-0.5 font-display text-[22px] font-semibold leading-tight tracking-[-0.03em] text-zinc-50">Plan the trip</p>
            <p className="mt-1 text-[13px] text-zinc-500">Type a day the way you would say it. Press Enter, or open the calendar.</p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <DateInput
              label="Check in"
              value={checkIn}
              min={today}
              onChange={(d) => {
                setCheckIn(d);
                if (d && checkOut && diffDays(checkOut, d) < 1) setCheckOut(null);
              }}
            />
            <DateInput
              label="Check out"
              value={checkOut}
              min={checkIn ? addDays(checkIn, 1) : today ? addDays(today, 1) : undefined}
              onChange={setCheckOut}
              placeholder="Try “in 3 days” or “jan 4”"
            />
          </div>

          <div className="flex min-h-[52px] items-center rounded-2xl bg-white/[0.03] px-4 py-3 ring-1 ring-white/[0.06]" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              {checkIn && checkOut ? (
                <motion.p
                  key="both"
                  data-summary
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ type: "spring", stiffness: 520, damping: 38 }}
                  className="flex flex-wrap items-center gap-2 text-[14px] text-zinc-200"
                >
                  <span className="font-medium">{short.format(checkIn)}</span>
                  <ArrowRight className="size-4 text-zinc-500" aria-hidden />
                  <span className="font-medium">{short.format(checkOut)}</span>
                  <span className="flex items-center gap-1.5 rounded-full bg-indigo-400/10 px-2.5 py-1 text-[12px] font-medium text-indigo-200 ring-1 ring-indigo-400/25">
                    <MoonStar className="size-3.5" aria-hidden />
                    {nights} {nights === 1 ? "night" : "nights"}
                  </span>
                </motion.p>
              ) : (
                <motion.p
                  key="none"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ type: "spring", stiffness: 520, damping: 38 }}
                  className="text-[13px] text-zinc-500"
                >
                  Pick both days to see how many nights. Check out can’t be before the day after you check in.
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <div className="grid gap-5 border-t border-white/[0.06] pt-5 md:grid-cols-2">
            <div>
              <DateInput
                label="Remind me on a weekday"
                value={reminder}
                onChange={setReminder}
                min={today}
                isDateDisabled={(d) => d.getDay() === 0 || d.getDay() === 6}
                suggestions={false}
                placeholder="Try “this saturday”"
              />
              <p className="mt-2 text-[12px] text-zinc-600">Weekends are switched off, so typing one is refused and the calendar crosses them out.</p>
            </div>
            <div>
              <p className="mb-1.5 text-[12px] font-medium text-zinc-500">It understands</p>
              <ul className="flex flex-wrap gap-1.5">
                {PHRASES.map((p) => (
                  <li key={p} className="rounded-lg bg-white/[0.04] px-2.5 py-1 font-mono text-[12px] text-zinc-300 ring-1 ring-white/[0.07]">
                    {p}
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[12px] leading-relaxed text-zinc-600">
                ↑ and ↓ move the day, Shift moves a week, Alt + ↓ opens the calendar, Esc undoes a half-typed date.
              </p>
            </div>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
