"use client";

import React from "react";
import { AvatarStack, type AvatarStackPerson } from "./avatar-stack";

const u = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=160&h=160&q=80`;

const PEOPLE: AvatarStackPerson[] = [
  {
    id: "claire",
    name: "Claire Moreau",
    role: "Design Systems",
    avatar: u("1534528741775-53994a69daeb"),
    online: true,
  },
  {
    id: "devon",
    name: "Devon Park",
    role: "Frontend Lead",
    avatar: u("1507003211169-0a1dd7228f2d"),
    online: true,
  },
  {
    id: "nadia",
    name: "Nadia Kowalski",
    role: "Motion Engineer",
    avatar: u("1517841905240-472988babdf9"),
    online: true,
  },
  {
    id: "omar",
    name: "Omar Haddad",
    role: "Infrastructure",
    avatar: u("1500648767791-00dcc994a43e"),
  },
  {
    id: "sora",
    name: "Sora Takahashi",
    role: "Product",
    avatar: u("1544005313-94ddf0286df2"),
    online: true,
  },
  {
    id: "lucas",
    name: "Lucas Meyer",
    role: "Security",
    avatar: u("1506794778202-cad84cf45f1d"),
  },
];

export default function AvatarStackDemo() {
  return (
    <div className="dark flex flex-col items-center justify-center gap-4 px-4 py-8 sm:px-8">
      <AvatarStack
        people={PEOPLE}
        maxVisible={4}
        size={46}
        caption="6 active in this workspace"
      />
    </div>
  );
}
