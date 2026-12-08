"use client";

import React from "react";
import { WeekPlanner, type PlannerEvent } from "./week-planner";

const EVENTS: PlannerEvent[] = [
  {
    id: "ev-1",
    title: "Design Critique",
    day: 0,
    startHour: 10,
    duration: 2,
    track: "design",
    attendees: ["Maya Chen", "Theo Park", "Rin Sato"],
    location: "Studio A",
  },
  {
    id: "ev-2",
    title: "API v3 Schema",
    day: 1,
    startHour: 9,
    duration: 2,
    track: "engineering",
    attendees: ["Dev Kapoor", "Elena Ruiz"],
    location: "Meet #4",
  },
  {
    id: "ev-3",
    title: "Weekly Sync",
    day: 1,
    startHour: 12,
    duration: 1.5,
    track: "sync",
    attendees: ["Maya Chen", "Dev Kapoor", "Sam Ito", "Elena Ruiz"],
    location: "Huddle",
  },
  {
    id: "ev-4",
    title: "Motion Polish",
    day: 2,
    startHour: 11,
    duration: 2,
    track: "design",
    attendees: ["Maya Chen", "Leo Brandt"],
    location: "Design lab",
  },
  {
    id: "ev-5",
    title: "Edge Cache Rollout",
    day: 3,
    startHour: 10,
    duration: 2,
    track: "engineering",
    attendees: ["Elena Ruiz", "Sam Ito"],
    location: "Infra Room",
  },
  {
    id: "ev-6",
    title: "v2.4 Ship",
    day: 4,
    startHour: 11,
    duration: 2,
    track: "release",
    attendees: ["Sam Ito", "Theo Park", "Dev Kapoor"],
    location: "Launchpad",
  },
  {
    id: "ev-7",
    title: "Onboarding Review",
    day: 3,
    startHour: 13,
    duration: 1,
    track: "sync",
    attendees: ["Rin Sato", "Leo Brandt"],
    location: "Room 2",
  },
  {
    id: "ev-8",
    title: "Perf Budget",
    day: 0,
    startHour: 13,
    duration: 1.5,
    track: "engineering",
    attendees: ["Dev Kapoor", "Sam Ito"],
    location: "Meet #2",
  },
];

export default function WeekPlannerDemo() {
  return (
    <div className="dark flex w-full items-center justify-center px-3 py-4 sm:px-6">
      <WeekPlanner events={EVENTS} />
    </div>
  );
}
