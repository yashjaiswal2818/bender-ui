"use client";

import React, { useState } from "react";
import { FilterCombobox, type ComboboxOption } from "./filter-combobox";

const OPTIONS: ComboboxOption[] = [
  { id: "in-progress", label: "In Progress", meta: "14" },
  { id: "review", label: "In Review", meta: "6" },
  { id: "blocked", label: "Blocked", meta: "2" },
  { id: "shipped", label: "Shipped", meta: "48" },
  { id: "backlog", label: "Backlog", meta: "29" },
];

export default function FilterComboboxDemo() {
  const [selected, setSelected] = useState<string[]>(["in-progress", "review"]);

  return (
    <div className="dark flex min-h-[290px] w-full items-start justify-center px-4 py-4 sm:px-8">
      <FilterCombobox
        options={OPTIONS}
        value={selected}
        onValueChange={setSelected}
        defaultOpen
      />
    </div>
  );
}
