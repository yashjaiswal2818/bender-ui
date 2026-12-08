"use client";

import React, { useMemo, useState } from "react";
import { KeycapDeck, type KeycapItem } from "./keycap-deck";

export default function KeycapDeckDemo() {
  const [lastKey, setLastKey] = useState<string | null>(null);

  const keys = useMemo<KeycapItem[]>(
    () => [
      { id: "cmd", label: "⌘", sub: "cmd", matchKeys: ["Meta"], wide: true },
      { id: "k", label: "K", sub: "search", matchKeys: ["k"] },
      { id: "c", label: "C", sub: "copy", matchKeys: ["c"] },
      {
        id: "enter",
        label: "↵",
        sub: "ship",
        matchKeys: ["Enter"],
        wide: true,
        accent: "cobalt",
      },
    ],
    []
  );

  return (
    <div className="dark flex flex-col items-center justify-center gap-6 px-4 py-8 sm:px-8">
      <KeycapDeck
        keys={keys}
        onKeyPress={(k) => setLastKey(k.sub ? `${k.label} (${k.sub})` : k.label)}
      />

      <p className="h-5 font-mono text-[12px] text-ink-3">
        {lastKey ? (
          <>
            Pressed <strong className="font-medium text-ink">{lastKey}</strong>
          </>
        ) : (
          "Click any keycap — or press K, C, or Enter on your keyboard"
        )}
      </p>
    </div>
  );
}
