"use client";

import React, { useState } from "react";
import { CreditCard, Link2, LogOut, Mail, PanelLeft, Settings, User, UserPlus } from "lucide-react";
import { DropdownMenu, type MenuEntry } from "./dropdown-menu";

export default function DropdownMenuDemo() {
  const [sidebar, setSidebar] = useState(true);
  const [theme, setTheme] = useState("dark");
  const [last, setLast] = useState("Nothing yet");
  const say = (what: string) => () => setLast(what);

  const items: MenuEntry[] = [
    { id: "profile", label: "Profile", icon: <User className="h-4 w-4" />, shortcut: "⇧⌘P", onSelect: say("Opened Profile") },
    { id: "billing", label: "Billing", icon: <CreditCard className="h-4 w-4" />, onSelect: say("Opened Billing") },
    { id: "settings", label: "Settings", icon: <Settings className="h-4 w-4" />, shortcut: "⌘,", onSelect: say("Opened Settings") },
    { type: "separator" },
    { type: "label", label: "View" },
    { type: "checkbox", id: "sidebar", label: "Show sidebar", shortcut: "⌘B", checked: sidebar, onCheckedChange: (v) => (setSidebar(v), setLast(`Sidebar ${v ? "shown" : "hidden"}`)) },
    { type: "label", label: "Theme" },
    {
      type: "radio",
      id: "theme",
      value: theme,
      onValueChange: (v) => (setTheme(v), setLast(`Theme set to ${v}`)),
      options: [
        { value: "light", label: "Light" },
        { value: "dark", label: "Dark" },
      ],
    },
    { type: "separator" },
    {
      type: "submenu",
      id: "invite",
      label: "Invite people",
      icon: <UserPlus className="h-4 w-4" />,
      items: [
        { id: "invite-email", label: "By email", icon: <Mail className="h-4 w-4" />, onSelect: say("Invite by email") },
        { id: "invite-link", label: "Copy invite link", icon: <Link2 className="h-4 w-4" />, shortcut: "⌘L", onSelect: say("Invite link copied") },
      ],
    },
    { type: "separator" },
    { id: "signout", label: "Sign out", icon: <LogOut className="h-4 w-4" />, shortcut: "⇧⌘Q", destructive: true, onSelect: say("Signed out") },
  ];

  return (
    <div className="dark flex min-h-[500px] w-full flex-col items-center px-4 pt-4">
      <DropdownMenu items={items} label="Account" width={248}>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-amber-300 to-rose-400 text-[12px] font-semibold text-zinc-900">AR</span>
        Alex Rivera
      </DropdownMenu>
      <p className="mt-3 text-[12px] text-zinc-500">
        Last action: <span className="text-zinc-300">{last}</span>
      </p>
    </div>
  );
}
