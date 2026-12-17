"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ChatThread, type ChatMessage } from "./chat-thread";

const ANSWERS: Record<string, string> = {
  "How does useEffect cleanup work?": `## How cleanup works

\`useEffect\` can return a function. React calls it **before the effect runs again** and **when the component unmounts**, so it is the place to undo whatever the effect set up.

\`\`\`tsx
useEffect(() => {
  const id = setInterval(() => setSeconds((s) => s + 1), 1000);
  return () => clearInterval(id); // runs before the next effect, and on unmount
}, []);
\`\`\`

A few things worth knowing:

1. The cleanup sees the **values from the render that created it**, not the latest ones.
2. With an empty dependency array it runs once, on unmount.
3. In development, Strict Mode runs the effect, its cleanup and the effect again, to catch effects that do not clean up properly.

> If an effect subscribes to something, it should unsubscribe in its cleanup. Every time.

Things that usually need cleanup:

- Timers (\`setTimeout\`, \`setInterval\`)
- Event listeners added with \`addEventListener\`
- WebSocket or \`EventSource\` connections
- Requests in flight, with an \`AbortController\`

There is more in the [React docs on synchronizing with effects](https://react.dev/learn/synchronizing-with-effects).`,

  "Postgres or SQLite for a side project?": `## Short answer

Start with **SQLite** if one server will run your app, and move to **Postgres** when you need several writers or real concurrency.

| | SQLite | Postgres |
|---|---|---|
| Setup | A file in your repo | A server to run and secure |
| Concurrent writes | One at a time | Many |
| Hosting | Anywhere the file can live | Managed (Neon, Supabase, RDS) or your own |
| Good for | Prototypes, small apps, local-first | Multi-user apps, analytics, heavy writes |

### How I would decide

- Will more than one server write to the database? **Postgres.**
- Do you want a backup to be copying one file? **SQLite.**
- Do you need \`JSONB\` indexes or row-level security? **Postgres.**

You can also start on SQLite and move later. Keeping your queries in plain SQL makes that move much easier.`,

  "Write a debounce hook": `Here is a small \`useDebouncedValue\` hook:

\`\`\`ts
import { useEffect, useState } from "react";

export function useDebouncedValue<T>(value: T, delay = 300): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id); // a new value cancels the pending update
  }, [value, delay]);

  return debounced;
}
\`\`\`

Use it on a search box so you only call the API once the person pauses typing:

\`\`\`tsx
const [query, setQuery] = useState("");
const debouncedQuery = useDebouncedValue(query, 400);

useEffect(() => {
  if (!debouncedQuery) return;
  fetch(\`/api/search?q=\${encodeURIComponent(debouncedQuery)}\`);
}, [debouncedQuery]);
\`\`\`

**Why it works:** every keystroke changes \`value\`, which clears the previous timer and starts a new one. Only a pause longer than \`delay\` lets the update through.`,
};

const SUGGESTIONS = Object.keys(ANSWERS);

const fallback = (asked: string) =>
  `I am a **demo**, so I replay prepared answers instead of calling a model. You wrote:\n\n${asked
    .split("\n")
    .map((l) => `> ${l}`)
    .join(
      "\n",
    )}\n\nTry one of the suggestions to watch headings, lists, tables and code arrive. To connect a real model, send the messages to your API from \`onSend\` and append each streamed piece to the last assistant message.`;

export default function ChatThreadDemo() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const prompts = useRef<Record<string, string>>({});
  const seq = useRef(0);

  const stop = useCallback(() => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setMessages((all) => all.map((m) => (m.status === "streaming" ? { ...m, status: "done" } : m)));
  }, []);
  useEffect(() => stop, [stop]);

  // Replays an answer a few words at a time, the way a model streams. Swap this for a fetch to your own API.
  const play = useCallback((id: string, answer: string) => {
    const pieces = answer.match(/\S+\s*|\s+/g) ?? [];
    let at = 0;
    let wait = 9; // a short pause with the dots showing before the first words
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => {
      if (wait-- > 0) return;
      const take = 1 + Math.floor(Math.random() * 3);
      const chunk = pieces.slice(at, at + take).join("");
      at += take;
      const done = at >= pieces.length;
      setMessages((all) => all.map((m) => (m.id === id ? { ...m, content: m.content + chunk, status: done ? "done" : "streaming" } : m)));
      if (done && timer.current) {
        clearInterval(timer.current);
        timer.current = null;
      }
    }, 38);
  }, []);

  const send = useCallback(
    (text: string) => {
      const n = ++seq.current;
      const reply = `a${n}`;
      prompts.current[reply] = text;
      setMessages((all) => [
        ...all,
        { id: `u${n}`, role: "user", content: text },
        { id: reply, role: "assistant", content: "", status: "streaming" },
      ]);
      play(reply, ANSWERS[text] ?? fallback(text));
    },
    [play],
  );

  const regenerate = useCallback(
    (id: string) => {
      const asked = prompts.current[id] ?? "";
      setMessages((all) => all.map((m) => (m.id === id ? { ...m, content: "", status: "streaming" } : m)));
      play(id, ANSWERS[asked] ?? fallback(asked));
    },
    [play],
  );

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="w-full max-w-[860px] rounded-[26px] bg-[#0d0d10] p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:p-4">
        <ChatThread
          messages={messages}
          onSend={send}
          onStop={stop}
          onRegenerate={regenerate}
          suggestions={SUGGESTIONS}
          title="What are you building?"
          placeholder="Ask about your code"
          height={640}
          className="ring-0"
        />
      </div>
    </div>
  );
}
