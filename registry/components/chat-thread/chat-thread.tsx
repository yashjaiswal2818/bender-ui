"use client";

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowDown, ArrowUp, Check, Copy, RotateCcw, Sparkles, Square } from "lucide-react";
import { cn } from "@/lib/utils";

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/* ------------------------------------------------------------------ */
/*  Markdown that survives being half-written. Text in, a tree out,    */
/*  and the tree is drawn with React elements, never with innerHTML.   */
/* ------------------------------------------------------------------ */
// ---- markdown start ----

export type Inline =
  | { t: "text"; v: string }
  | { t: "code"; v: string }
  | { t: "strong" | "em" | "del"; c: Inline[] }
  | { t: "link"; href: string; c: Inline[] }
  | { t: "br" };

export type Align = "left" | "center" | "right" | null;

export type Block =
  | { t: "p"; c: Inline[] }
  | { t: "h"; l: number; c: Inline[] }
  | { t: "code"; lang: string; v: string; open: boolean }
  | { t: "quote"; c: Block[] }
  | { t: "list"; ordered: boolean; start: number; items: { task?: boolean; c: Block[] }[] }
  | { t: "table"; head: Inline[][]; align: Align[]; rows: Inline[][][] }
  | { t: "hr" };

const PUNCT = /[!-/:-@[-`{-~]/;
const isSpace = (c: string | undefined) => c === undefined || /\s/.test(c);

// Where does the delimiter that closes an emphasis run start? -1 if it is not there (yet).
function findClose(src: string, from: number, marker: string): number {
  for (let j = from; j < src.length; j++) {
    const ch = src[j];
    if (ch === "\\") {
      j++;
      continue;
    }
    if (ch === "`") {
      // skip over a code span so a marker inside it does not count
      let k = 1;
      while (src[j + k] === "`") k++;
      const end = src.indexOf("`".repeat(k), j + k);
      if (end !== -1) j = end + k - 1;
      continue;
    }
    if (!src.startsWith(marker, j) || isSpace(src[j - 1])) continue;
    if (marker.length === 1) {
      if (src[j + 1] === marker || src[j - 1] === marker) continue; // part of a pair
      if (marker === "_" && /[A-Za-z0-9]/.test(src[j + 1] ?? "")) continue; // snake_case
    }
    return j;
  }
  return -1;
}

/** Inline markup. With `streaming`, an opener at the end of the text with no closer yet is closed for you, so bold text is bold as it arrives. */
export function parseInline(src: string, streaming = false, depth = 0): Inline[] {
  if (depth > 12) return [{ t: "text", v: src }]; // nesting this deep is not markup anyone wrote on purpose
  const out: Inline[] = [];
  let buf = "";
  const flush = () => {
    if (buf) out.push({ t: "text", v: buf });
    buf = "";
  };
  let i = 0;
  while (i < src.length) {
    const c = src[i];

    if (c === "\\" && i + 1 < src.length) {
      if (src[i + 1] === "\n") {
        flush();
        out.push({ t: "br" });
        i += 2;
        continue;
      }
      if (PUNCT.test(src[i + 1])) {
        buf += src[i + 1];
        i += 2;
        continue;
      }
    }

    if (c === "`") {
      let k = 1;
      while (src[i + k] === "`") k++;
      const fence = "`".repeat(k);
      let j = -1;
      for (let pos = i + k; ; ) {
        const f = src.indexOf(fence, pos);
        if (f === -1) break;
        if (src[f + k] !== "`" && src[f - 1] !== "`") {
          j = f;
          break;
        }
        pos = f + 1;
      }
      if (j !== -1) {
        flush();
        let v = src.slice(i + k, j).replace(/\n/g, " ");
        if (v.length > 1 && v.startsWith(" ") && v.endsWith(" ") && v.trim()) v = v.slice(1, -1);
        out.push({ t: "code", v });
        i = j + k;
        continue;
      }
      if (streaming && k === 1 && i + 1 < src.length) {
        flush();
        out.push({ t: "code", v: src.slice(i + 1) });
        i = src.length;
        continue;
      }
      buf += fence;
      i += k;
      continue;
    }

    const two = src.slice(i, i + 2);
    if (two === "**" || two === "__" || two === "~~") {
      const kind = two === "~~" ? "del" : "strong";
      if (!isSpace(src[i + 2])) {
        const close = findClose(src, i + 2, two);
        if (close > i + 2) {
          flush();
          out.push({ t: kind, c: parseInline(src.slice(i + 2, close), streaming, depth + 1) });
          i = close + 2;
          continue;
        }
        if (close === -1 && streaming) {
          flush();
          out.push({ t: kind, c: parseInline(src.slice(i + 2), streaming, depth + 1) });
          i = src.length;
          continue;
        }
      }
      buf += two;
      i += 2;
      continue;
    }

    if (c === "*" || c === "_") {
      const prev = src[i - 1];
      const canOpen = !isSpace(src[i + 1]) && (c === "*" || !prev || !/[A-Za-z0-9]/.test(prev));
      if (canOpen) {
        const close = findClose(src, i + 1, c);
        if (close > i + 1) {
          flush();
          out.push({ t: "em", c: parseInline(src.slice(i + 1, close), streaming, depth + 1) });
          i = close + 1;
          continue;
        }
        if (close === -1 && streaming && c === "*" && src[i + 1] !== "*") {
          flush();
          out.push({ t: "em", c: parseInline(src.slice(i + 1), streaming, depth + 1) });
          i = src.length;
          continue;
        }
      }
      buf += c;
      i++;
      continue;
    }

    if (c === "[") {
      let depth = 0;
      let close = -1;
      for (let j = i; j < src.length; j++) {
        if (src[j] === "\\") j++;
        else if (src[j] === "[") depth++;
        else if (src[j] === "]" && --depth === 0) {
          close = j;
          break;
        }
      }
      if (close !== -1 && src[close + 1] === "(") {
        const end = src.indexOf(")", close + 2);
        if (end !== -1) {
          flush();
          out.push({
            t: "link",
            href:
              src
                .slice(close + 2, end)
                .trim()
                .split(/\s+/)[0] ?? "",
            c: parseInline(src.slice(i + 1, close), streaming, depth + 1),
          });
          i = end + 1;
          continue;
        }
        if (streaming) {
          // "[text](https://exa" and the answer stops there: show the text, hold the address back
          flush();
          out.push(...parseInline(src.slice(i + 1, close), streaming, depth + 1));
          i = src.length;
          continue;
        }
      }
      buf += c;
      i++;
      continue;
    }

    if (c === "h" && (i === 0 || /[\s(]/.test(src[i - 1])) && /^https?:\/\//.test(src.slice(i, i + 8))) {
      const m = /^https?:\/\/[^\s<]+/.exec(src.slice(i));
      if (m) {
        const url = m[0].replace(/[.,;:!?'")\]]+$/, "");
        flush();
        out.push({ t: "link", href: url, c: [{ t: "text", v: url }] });
        i += url.length;
        continue;
      }
    }

    if (c === "\n") {
      buf = buf.replace(/ +$/, "");
      flush();
      out.push({ t: "br" });
      i++;
      continue;
    }
    buf += c;
    i++;
  }
  flush();
  return out;
}

const FENCE = /^ {0,3}(`{3,}|~{3,})\s*([^\s`]*)[^`]*$/;
const HEADING = /^ {0,3}(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/;
const HR = /^ {0,3}([-*_])(?:\s*\1){2,}\s*$/;
const QUOTE = /^ {0,3}>\s?(.*)$/;
const LIST = /^( {0,3})([-+*]|\d{1,9}[.)])( +|$)(.*)$/;
const TABLE_SEP = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

const lead = (s: string) => (s.match(/^[ \t]*/)?.[0] ?? "").replace(/\t/g, "    ").length;

function splitRow(line: string): string[] {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  const cells: string[] = [];
  let cur = "";
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\" && s[i + 1] === "|") {
      cur += "|";
      i++;
    } else if (s[i] === "|") {
      cells.push(cur.trim());
      cur = "";
    } else cur += s[i];
  }
  cells.push(cur.trim());
  return cells;
}

function startsBlock(line: string): boolean {
  if (FENCE.test(line) || HEADING.test(line) || HR.test(line) || QUOTE.test(line)) return true;
  const m = LIST.exec(line);
  return !!m && (/^[-+*]$/.test(m[2]) || m[2].startsWith("1")) && m[4].trim() !== "";
}

function blocks(lines: string[], tail: boolean, streaming: boolean, depth = 0): Block[] {
  if (depth > 12) return [{ t: "p", c: [{ t: "text", v: lines.join("\n") }] }];
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === "") {
      i++;
      continue;
    }

    const fence = FENCE.exec(line);
    if (fence) {
      const mark = fence[1];
      const strip = new RegExp(`^ {0,${lead(line)}}`); // code is indented by as much as its opening fence
      const body: string[] = [];
      i++;
      let closed = false;
      while (i < lines.length) {
        const m = /^ {0,3}(`{3,}|~{3,})\s*$/.exec(lines[i]);
        if (m && m[1][0] === mark[0] && m[1].length >= mark.length) {
          closed = true;
          i++;
          break;
        }
        body.push(lines[i].replace(strip, ""));
        i++;
      }
      out.push({ t: "code", lang: fence[2].toLowerCase(), v: body.join("\n"), open: !closed });
      continue;
    }

    const h = HEADING.exec(line);
    if (h) {
      out.push({ t: "h", l: h[1].length, c: parseInline(h[2], streaming && tail && i === lines.length - 1) });
      i++;
      continue;
    }
    if (HR.test(line)) {
      out.push({ t: "hr" });
      i++;
      continue;
    }

    if (QUOTE.test(line)) {
      const inner: string[] = [];
      while (i < lines.length && QUOTE.test(lines[i])) {
        inner.push((QUOTE.exec(lines[i]) as RegExpExecArray)[1]);
        i++;
      }
      out.push({ t: "quote", c: blocks(inner, tail && i >= lines.length, streaming, depth + 1) });
      continue;
    }

    const lm = LIST.exec(line);
    if (lm && lm[4].trim() !== "") {
      const ordered = /\d/.test(lm[2]);
      const kind = ordered ? lm[2].slice(-1) : lm[2];
      const base = lm[1].length;
      const items: { task?: boolean; c: Block[] }[] = [];
      const start = ordered ? parseInt(lm[2], 10) : 1;
      while (i < lines.length) {
        const m = LIST.exec(lines[i]);
        if (!m || m[1].length >= base + 2 || (/\d/.test(m[2]) ? m[2].slice(-1) : m[2]) !== kind || /\d/.test(m[2]) !== ordered) break;
        // text under the item lines up with where its own text starts (a little tolerance, since models often indent by two)
        const contentIndent = Math.min(m[1].length + m[2].length + Math.min(Math.max(m[3].length, 1), 4), m[1].length + 2);
        const body = [m[4]];
        i++;
        while (i < lines.length) {
          const ln = lines[i];
          if (ln.trim() === "") {
            let k = i + 1;
            while (k < lines.length && lines[k].trim() === "") k++;
            if (k < lines.length && lead(lines[k]) >= contentIndent) {
              body.push("");
              i++;
              continue;
            }
            break;
          }
          if (lead(ln) >= contentIndent) {
            body.push(ln.replace(/\t/g, "    ").slice(Math.min(contentIndent, lead(ln))));
            i++;
            continue;
          }
          if (LIST.test(ln)) break; // the next item (or a shallower list), not a continuation of this one
          if (!startsBlock(ln) && body[body.length - 1].trim() !== "") {
            body.push(ln.trim());
            i++;
            continue;
          }
          break;
        }
        let task: boolean | undefined;
        const tm = /^\[( |x|X)\]\s+/.exec(body[0]);
        if (tm) {
          task = tm[1].toLowerCase() === "x";
          body[0] = body[0].slice(tm[0].length);
        }
        items.push({ task, c: blocks(body, tail && i >= lines.length, streaming, depth + 1) });
        // a blank line between items does not end the list
        let k = i;
        while (k < lines.length && lines[k].trim() === "") k++;
        const nm = k < lines.length ? LIST.exec(lines[k]) : null;
        if (k > i && nm && nm[1].length < base + 2 && (/\d/.test(nm[2]) ? nm[2].slice(-1) : nm[2]) === kind) i = k;
      }
      out.push({ t: "list", ordered, start, items });
      continue;
    }

    if (line.includes("|") && i + 1 < lines.length && lines[i + 1].includes("-") && TABLE_SEP.test(lines[i + 1]) && lines[i + 1].includes("|")) {
      const head = splitRow(line);
      const align: Align[] = splitRow(lines[i + 1]).map((c) =>
        c.startsWith(":") && c.endsWith(":") ? "center" : c.endsWith(":") ? "right" : c.startsWith(":") ? "left" : null,
      );
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim() !== "" && lines[i].includes("|")) {
        rows.push(splitRow(lines[i]));
        i++;
      }
      const fit = (r: string[]) => head.map((_, k) => r[k] ?? "");
      out.push({
        t: "table",
        head: head.map((c) => parseInline(c)),
        align: head.map((_, k) => align[k] ?? null),
        rows: rows.map((r) => fit(r).map((c) => parseInline(c))),
      });
      continue;
    }

    const para: string[] = [line];
    i++;
    while (i < lines.length && lines[i].trim() !== "" && !startsBlock(lines[i])) {
      if (lines[i].includes("|") && i + 1 < lines.length && TABLE_SEP.test(lines[i + 1]) && lines[i + 1].includes("|")) break;
      para.push(lines[i]);
      i++;
    }
    out.push({ t: "p", c: parseInline(para.map((l, k) => (k === 0 ? l.trimStart() : l.trim())).join("\n"), streaming && tail && i >= lines.length) });
  }
  return out;
}

const HOLD = /^ {0,3}(#{1,6}|`{1,2}|~{1,2}|[-*+_]{1,2}|\d{1,9}[.)]|>+)\s*$/;

/**
 * While text is still arriving, the last line may only be the start of something ("##", "-", "1.", "``") or an unfinished
 * table header. Hold it back until it is clear what it is, so it never shows up as stray symbols.
 */
function holdBack(lines: string[]): string[] {
  // text that ends in a newline is still being written: the line before the newline is the one in progress
  let end = lines.length - 1;
  if (end > 0 && lines[end] === "" && lines[end - 1] !== "") end--;
  let fences = 0;
  for (let i = 0; i < end; i++) if (FENCE.test(lines[i])) fences++;
  if (fences % 2 === 1) return lines; // inside an open code block every line is code
  const last = lines[end];
  if (HOLD.test(last)) return lines.slice(0, end);
  if (last.trimStart().startsWith("|")) {
    let start = end;
    while (start > 0 && lines[start - 1].trimStart().startsWith("|")) start--;
    const block = lines.slice(start, end + 1);
    if (!(block.length >= 2 && TABLE_SEP.test(block[1]))) return lines.slice(0, start);
  }
  return lines;
}

/** Markdown to a block tree. Pass `streaming` while the text is still arriving so unfinished fences, emphasis and markers are tidied. */
export function parseMarkdown(source: string, streaming = false): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  return blocks(streaming ? holdBack(lines) : lines, true, streaming);
}

const SAFE_HREF = /^(https?:\/\/|mailto:|tel:|#|\/(?!\/))/i;
/** Links to anything but the web, mail, phone, a page anchor or a path on this site are shown as plain text. */
export const safeHref = (href: string): string | null => (SAFE_HREF.test(href.trim()) ? href.trim() : null);

// ---- markdown end ----

/* ------------------------------------------------------------------ */
/*  A small syntax highlighter for the code in answers.                */
/* ------------------------------------------------------------------ */
// ---- highlight start ----

export type Token = { v: string; k?: "com" | "str" | "num" | "kw" | "fn" | "var" | "key" };

const JS_KW =
  "const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|new|class|extends|import|export|from|default|async|await|try|catch|finally|throw|typeof|instanceof|in|of|null|undefined|true|false|this|void|type|interface|enum|implements|public|private|protected|readonly|as|satisfies";
const PY_KW =
  "def|class|return|if|elif|else|for|while|in|not|and|or|is|import|from|as|with|try|except|finally|raise|lambda|pass|yield|async|await|None|True|False|self|global|assert";
const SH_KW = "if|then|else|elif|fi|for|while|do|done|case|esac|function|in|echo|cd|export|source|exit|return|local";

const GRAMMAR: Record<string, RegExp> = {
  js: new RegExp(
    String.raw`(\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$))|("(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?|` +
      "`(?:\\\\.|[^`\\\\])*`?" +
      String.raw`)|\b(0x[\da-fA-F]+|\d[\d_]*(?:\.\d+)?)\b|\b(${JS_KW})\b|([A-Za-z_$][\w$]*)(?=\s*\()`,
    "g",
  ),
  py: new RegExp(
    String.raw`(#[^\n]*)|("""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?)|\b(\d[\d_]*(?:\.\d+)?)\b|\b(${PY_KW})\b|([A-Za-z_]\w*)(?=\s*\()`,
    "g",
  ),
  sh: new RegExp(String.raw`(#[^\n]*)|("(?:\\.|[^"\\])*"?|'[^']*'?)|\b(\d+)\b|\b(${SH_KW})\b|(\$\{[^}]*\}|\$\w+)|(\B-{1,2}[A-Za-z][\w-]*)`, "g"),
  json: /("(?:\\.|[^"\\\n])*"(?=\s*:))|("(?:\\.|[^"\\\n])*"?)|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false|null)\b/g,
};
const LANG: Record<string, keyof typeof GRAMMAR> = {
  js: "js",
  jsx: "js",
  ts: "js",
  tsx: "js",
  javascript: "js",
  typescript: "js",
  mjs: "js",
  py: "py",
  python: "py",
  sh: "sh",
  bash: "sh",
  shell: "sh",
  zsh: "sh",
  json: "json",
  jsonc: "json",
};

/** Split code into coloured runs. Unknown languages come back as one plain run. */
export function highlight(code: string, lang: string): Token[] {
  const g = LANG[lang];
  if (!g) return [{ v: code }];
  const re = new RegExp(GRAMMAR[g].source, "g");
  const out: Token[] = [];
  let last = 0;
  for (let m = re.exec(code); m; m = re.exec(code)) {
    if (m[0] === "") {
      re.lastIndex++;
      continue;
    }
    if (m.index > last) out.push({ v: code.slice(last, m.index) });
    let k: Token["k"];
    if (g === "json") k = m[1] ? "key" : m[2] ? "str" : m[3] ? "num" : "kw";
    else if (g === "sh") k = m[1] ? "com" : m[2] ? "str" : m[3] ? "num" : m[4] ? "kw" : m[5] ? "var" : "fn";
    else k = m[1] ? "com" : m[2] ? "str" : m[3] ? "num" : m[4] ? "kw" : "fn";
    out.push({ v: m[0], k });
    last = m.index + m[0].length;
  }
  if (last < code.length) out.push({ v: code.slice(last) });
  return out;
}

// ---- highlight end ----

const TOKEN_CLASS: Record<NonNullable<Token["k"]>, string> = {
  com: "italic text-zinc-500",
  str: "text-emerald-300",
  num: "text-amber-300",
  kw: "text-violet-300",
  fn: "text-sky-300",
  var: "text-rose-300",
  key: "text-indigo-300",
};

const Caret = () => (
  <span
    aria-hidden
    data-caret
    className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[0.2em] animate-pulse rounded-sm bg-current motion-reduce:animate-none"
  />
);

function renderInline(nodes: Inline[], key = "i"): React.ReactNode[] {
  return nodes.map((n, i) => {
    const k = `${key}-${i}`;
    switch (n.t) {
      case "text":
        return <React.Fragment key={k}>{n.v}</React.Fragment>;
      case "br":
        return <br key={k} />;
      case "code":
        return (
          <code
            key={k}
            className="rounded-md bg-zinc-100 px-1.5 py-0.5 font-mono text-[0.86em] text-zinc-800 dark:bg-white/[0.08] dark:text-zinc-100"
          >
            {n.v}
          </code>
        );
      case "strong":
        return (
          <strong key={k} className="font-semibold">
            {renderInline(n.c, k)}
          </strong>
        );
      case "em":
        return <em key={k}>{renderInline(n.c, k)}</em>;
      case "del":
        return <del key={k}>{renderInline(n.c, k)}</del>;
      case "link": {
        const href = safeHref(n.href);
        if (!href) return <React.Fragment key={k}>{renderInline(n.c, k)}</React.Fragment>;
        const external = /^https?:/i.test(href);
        return (
          <a
            key={k}
            href={href}
            {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}
            className="font-medium text-indigo-600 underline decoration-indigo-500/40 underline-offset-2 transition-colors hover:decoration-indigo-500 dark:text-indigo-300"
          >
            {renderInline(n.c, k)}
          </a>
        );
      }
    }
  });
}

function CodeBlock({ lang, value, open, caret }: { lang: string; value: string; open: boolean; caret: boolean }) {
  const [copied, setCopied] = useState(false);
  const tokens = useMemo(() => highlight(value, lang), [value, lang]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };
  return (
    <div data-code-block className="my-3 overflow-hidden rounded-xl bg-[#0b0b0e] ring-1 ring-white/[0.08]">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-3.5 py-1.5">
        <span className="font-mono text-[11.5px] text-zinc-500">{lang || "text"}</span>
        <button
          type="button"
          onClick={copy}
          disabled={open && !value}
          className="flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[11.5px] font-medium text-zinc-400 outline-none transition-colors hover:text-zinc-100 focus-visible:ring-2 focus-visible:ring-indigo-400/80"
        >
          {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto px-3.5 py-3 font-mono text-[12.5px] leading-[1.65] text-zinc-200">
        <code>
          {tokens.map((t, i) =>
            t.k ? (
              <span key={i} className={TOKEN_CLASS[t.k]}>
                {t.v}
              </span>
            ) : (
              <React.Fragment key={i}>{t.v}</React.Fragment>
            ),
          )}
          {caret && <Caret />}
        </code>
      </pre>
    </div>
  );
}

function renderBlocks(list: Block[], caret: boolean, key = "b"): React.ReactNode[] {
  return list.map((b, i) => {
    const k = `${key}-${i}`;
    const last = caret && i === list.length - 1;
    switch (b.t) {
      case "p":
        return (
          <p key={k} className="my-2.5 first:mt-0 last:mb-0">
            {renderInline(b.c, k)}
            {last && <Caret />}
          </p>
        );
      case "h": {
        const size = ["text-[20px]", "text-[18px]", "text-[16px]", "text-[15px]", "text-[14px]", "text-[13.5px]"][b.l - 1];
        return (
          <p
            key={k}
            role="heading"
            aria-level={b.l}
            className={cn("mb-2 mt-5 font-display font-semibold leading-snug tracking-[-0.01em] first:mt-0", size)}
          >
            {renderInline(b.c, k)}
            {last && <Caret />}
          </p>
        );
      }
      case "code":
        return <CodeBlock key={k} lang={b.lang} value={b.v} open={b.open} caret={last} />;
      case "quote":
        return (
          <blockquote key={k} className="my-3 border-l-2 border-indigo-500/60 pl-3.5 text-zinc-600 dark:text-zinc-400">
            {renderBlocks(b.c, last, k)}
          </blockquote>
        );
      case "hr":
        return <hr key={k} className="my-4 border-zinc-200 dark:border-white/[0.08]" />;
      case "list": {
        const Tag = b.ordered ? "ol" : "ul";
        return (
          <Tag
            key={k}
            {...(b.ordered && b.start !== 1 ? { start: b.start } : {})}
            className={cn("my-2.5 space-y-1.5 pl-5", b.ordered ? "list-decimal" : "list-disc", "marker:text-zinc-400 dark:marker:text-zinc-600")}
          >
            {b.items.map((it, j) => (
              <li key={`${k}-${j}`} className={cn("pl-1", it.task !== undefined && "-ml-5 list-none pl-0")}>
                {it.task !== undefined && (
                  <span
                    aria-hidden
                    className={cn(
                      "mr-2 inline-flex size-4 translate-y-[3px] items-center justify-center rounded border",
                      it.task ? "border-indigo-500 bg-indigo-500 text-white" : "border-zinc-400 dark:border-zinc-600",
                    )}
                  >
                    {it.task && <Check className="size-3" />}
                  </span>
                )}
                {it.task !== undefined && <span className="sr-only">{it.task ? "Done: " : "To do: "}</span>}
                <div className="[&>*:first-child]:mt-0 [&>*:last-child]:mb-0 [&>p]:inline">
                  {renderBlocks(it.c, last && j === b.items.length - 1, `${k}-${j}`)}
                </div>
              </li>
            ))}
          </Tag>
        );
      }
      case "table":
        return (
          <div key={k} className="my-3 overflow-x-auto rounded-xl ring-1 ring-zinc-200 dark:ring-white/[0.08]">
            <table className="w-full min-w-[320px] border-collapse text-left text-[13px]">
              <thead className="bg-zinc-50 dark:bg-white/[0.04]">
                <tr>
                  {b.head.map((c, j) => (
                    <th key={j} style={{ textAlign: b.align[j] ?? undefined }} className="px-3 py-2 font-semibold">
                      {renderInline(c, `${k}-h${j}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((r, ri) => (
                  <tr key={ri} className="border-t border-zinc-200 dark:border-white/[0.07]">
                    {r.map((c, ci) => (
                      <td key={ci} style={{ textAlign: b.align[ci] ?? undefined }} className="px-3 py-2 align-top">
                        {renderInline(c, `${k}-${ri}-${ci}`)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {last && (
              <div className="px-3 pb-2">
                <Caret />
              </div>
            )}
          </div>
        );
    }
  });
}

export interface MarkdownProps {
  /** The markdown text. */
  source: string;
  /** True while the text is still arriving: unfinished code fences and emphasis are tidied and a caret blinks at the end. */
  streaming?: boolean;
  className?: string;
}

export function Markdown({ source, streaming = false, className }: MarkdownProps) {
  const tree = useMemo(() => parseMarkdown(source, streaming), [source, streaming]);
  return (
    <div data-markdown className={cn("text-[14.5px] leading-[1.7] text-zinc-800 dark:text-zinc-200", className)}>
      {renderBlocks(tree, streaming)}
      {streaming && tree.length === 0 && <Caret />}
    </div>
  );
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  /** For the assistant this is markdown. */
  content: string;
  /** "streaming" while the reply is still arriving. Defaults to "done". */
  status?: "streaming" | "done";
}

export interface ChatThreadProps {
  messages: ChatMessage[];
  /** Called with the text when the person presses Enter or the send button. */
  onSend?: (text: string) => void;
  /** Called by the stop button while a reply is streaming. */
  onStop?: () => void;
  /** Called by "Regenerate" under the latest reply. */
  onRegenerate?: (id: string) => void;
  /** Force the busy state. Defaults to whether any message is still "streaming". */
  streaming?: boolean;
  /** Prompts shown as buttons when the thread is empty. */
  suggestions?: string[];
  placeholder?: string;
  /** Heading of the empty state. */
  title?: string;
  /** Height of the whole thread. Default 640. */
  height?: number | string;
  className?: string;
}

const dots = [0, 1, 2];

export function ChatThread({
  messages,
  onSend,
  onStop,
  onRegenerate,
  streaming,
  suggestions = [],
  placeholder = "Message",
  title = "What can I help with?",
  height = 640,
  className,
}: ChatThreadProps) {
  const reduce = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const busy = streaming ?? messages.some((m) => m.status === "streaming");

  const listRef = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const [away, setAway] = useState(false);
  const onScroll = () => {
    const el = listRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 72;
    stick.current = near;
    setAway(!near);
  };
  // keep the newest words in view while they arrive, unless the person has scrolled up to read
  useIsoLayoutEffect(() => {
    const el = listRef.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages]);
  const toLatest = () => {
    const el = listRef.current;
    if (!el) return;
    stick.current = true;
    el.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  };

  const [text, setText] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  useIsoLayoutEffect(() => {
    const el = area.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 168)}px`;
  }, [text]);
  const send = () => {
    const v = text.trim();
    if (!v || busy) return;
    stick.current = true;
    onSend?.(v);
    setText("");
  };

  const [copied, setCopied] = useState<string | null>(null);
  const copy = useCallback(async (m: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(m.content);
    } catch {
      return;
    }
    setCopied(m.id);
    setTimeout(() => setCopied((c) => (c === m.id ? null : c)), 1400);
  }, []);

  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const enter = (initial: boolean) => (mounted && !reduce && initial ? { opacity: 0, y: 8 } : false);

  return (
    <div
      data-chat-thread
      style={{ height }}
      className={cn(
        "relative flex w-full flex-col overflow-hidden rounded-2xl bg-white text-zinc-900 ring-1 ring-zinc-200 dark:bg-[#0d0d10] dark:text-zinc-100 dark:ring-white/[0.08]",
        className,
      )}
    >
      <div
        ref={listRef}
        onScroll={onScroll}
        role="log"
        aria-label="Conversation"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6"
      >
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-6 text-center">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-500/30">
              <Sparkles className="size-5" />
            </div>
            <p className="font-display text-[22px] font-semibold tracking-[-0.02em]">{title}</p>
            {suggestions.length > 0 && (
              <div className="flex max-w-[520px] flex-wrap justify-center gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      stick.current = true;
                      onSend?.(s);
                    }}
                    className="rounded-full px-3.5 py-2 text-[13px] text-zinc-600 outline-none ring-1 ring-zinc-200 transition-colors hover:bg-zinc-50 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50 dark:text-zinc-400 dark:ring-white/[0.1] dark:hover:bg-white/[0.05] dark:hover:text-zinc-100 dark:focus-visible:ring-indigo-400/80"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="mx-auto flex max-w-[720px] flex-col gap-6">
            {messages.map((m, idx) =>
              m.role === "user" ? (
                <motion.div
                  key={m.id}
                  data-message="user"
                  initial={enter(idx > 0)}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="flex justify-end"
                >
                  <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-indigo-600 px-3.5 py-2 text-[14.5px] leading-[1.6] text-white">
                    {m.content}
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key={m.id}
                  data-message="assistant"
                  aria-busy={m.status === "streaming"}
                  initial={enter(idx > 0)}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                  className="group/msg flex gap-3"
                >
                  <div
                    aria-hidden
                    className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white"
                  >
                    <Sparkles className="size-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    {m.content === "" && m.status === "streaming" ? (
                      <div role="status" aria-label="Assistant is thinking" className="flex h-7 items-center gap-1">
                        {dots.map((d) => (
                          <span
                            key={d}
                            className="size-1.5 animate-bounce rounded-full bg-zinc-400 motion-reduce:animate-pulse dark:bg-zinc-500"
                            style={{ animationDelay: `${d * 140}ms` }}
                          />
                        ))}
                      </div>
                    ) : (
                      <Markdown source={m.content} streaming={m.status === "streaming"} />
                    )}
                    {m.status !== "streaming" && m.content !== "" && (
                      <div className="mt-1.5 flex items-center gap-0.5 opacity-0 transition-opacity focus-within:opacity-100 group-hover/msg:opacity-100">
                        <button
                          type="button"
                          onClick={() => copy(m)}
                          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium text-zinc-500 outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100"
                        >
                          {copied === m.id ? <Check className="size-3.5 text-emerald-500" /> : <Copy className="size-3.5" />}
                          {copied === m.id ? "Copied" : "Copy"}
                        </button>
                        {onRegenerate && lastAssistant?.id === m.id && !busy && (
                          <button
                            type="button"
                            onClick={() => onRegenerate(m.id)}
                            className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium text-zinc-500 outline-none transition-colors hover:bg-zinc-100 hover:text-zinc-900 focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-white/[0.06] dark:hover:text-zinc-100"
                          >
                            <RotateCcw className="size-3.5" /> Regenerate
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              ),
            )}
          </div>
        )}
      </div>

      {away && messages.length > 0 && (
        <button
          type="button"
          onClick={toLatest}
          aria-label="Jump to the latest message"
          className="absolute bottom-[104px] left-1/2 z-10 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-zinc-900 px-3 py-1.5 text-[12px] font-medium text-white shadow-lg outline-none ring-1 ring-white/10 transition-transform hover:scale-[1.03] focus-visible:ring-2 focus-visible:ring-indigo-400 dark:bg-zinc-100 dark:text-zinc-900"
        >
          <ArrowDown className="size-3.5" /> {busy ? "New text" : "Latest"}
        </button>
      )}

      <div className="px-3 pb-3 sm:px-5 sm:pb-4">
        <div className="mx-auto flex max-w-[720px] items-end gap-2 rounded-2xl bg-zinc-50 p-2 ring-1 ring-zinc-200 transition-shadow focus-within:ring-2 focus-within:ring-indigo-500 dark:bg-white/[0.04] dark:ring-white/[0.09] dark:focus-within:ring-indigo-400/80">
          <textarea
            ref={area}
            value={text}
            rows={1}
            aria-label="Message"
            placeholder={placeholder}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && e.keyCode !== 229) {
                e.preventDefault();
                send();
              }
            }}
            className="max-h-[168px] min-h-[36px] flex-1 resize-none bg-transparent px-2.5 py-2 text-[14.5px] leading-[1.5] outline-none placeholder:text-zinc-400 dark:placeholder:text-zinc-600"
          />
          {busy ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop generating"
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-zinc-900 text-white outline-none transition-transform active:scale-95 focus-visible:ring-2 focus-visible:ring-indigo-400 dark:bg-zinc-100 dark:text-zinc-900"
            >
              <Square className="size-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={send}
              disabled={!text.trim()}
              aria-label="Send message"
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white outline-none transition-[transform,opacity] active:scale-95 focus-visible:ring-2 focus-visible:ring-indigo-300 disabled:opacity-35"
            >
              <ArrowUp className="size-4" />
            </button>
          )}
        </div>
        <p className="mx-auto mt-1.5 max-w-[720px] px-1 text-[11.5px] text-zinc-400 dark:text-zinc-600">
          Enter to send, Shift + Enter for a new line
        </p>
      </div>

      <div role="status" className="sr-only" data-announce>
        {busy ? "The assistant is replying" : lastAssistant && lastAssistant.content ? "The assistant replied" : ""}
      </div>
    </div>
  );
}

export default ChatThread;
