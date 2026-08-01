import { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";

/**
 * Renders text that may contain LaTeX math ($...$, $$...$$, \( \), \[ \]).
 * Falls back to plain text when a fragment fails to parse.
 */
function renderFragment(src: string, display: boolean) {
  try {
    return katex.renderToString(src, {
      displayMode: display,
      throwOnError: false,
      output: "html",
      strict: false,
    });
  } catch {
    return null;
  }
}

const PATTERN = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\$([^$\n]+?)\$|\\\(([\s\S]+?)\\\)/g;

// Bare math written without $ delimiters, e.g. "ax^2 + bx + c = 0", "x_1", "\alpha"
const BARE_MATH =
  /(?:[A-Za-z0-9)\]]+\s*[\^_]\s*\{[^{}]+\}|[A-Za-z0-9)\]]+\s*[\^_]\s*-?[A-Za-z0-9]+|\\(?:alpha|beta|gamma|delta|theta|lambda|mu|pi|sigma|phi|omega|times|div|pm|leq|geq|neq|infty|sqrt|frac)\b(?:\{[^{}]*\}){0,2})/g;

type Part = { type: "text" | "math"; value: string; display?: boolean };

function splitBareMath(text: string): Part[] {
  const out: Part[] = [];
  let last = 0;
  for (const m of text.matchAll(BARE_MATH)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push({ type: "text", value: text.slice(last, idx) });
    out.push({ type: "math", value: m[0], display: false });
    last = idx + m[0].length;
  }
  if (last < text.length) out.push({ type: "text", value: text.slice(last) });
  return out;
}

export function MathText({ children, className }: { children?: string | null; className?: string }) {
  const parts = useMemo(() => {
    const text = children ?? "";
    const out: Part[] = [];
    let last = 0;
    for (const m of text.matchAll(PATTERN)) {
      const idx = m.index ?? 0;
      if (idx > last) out.push(...splitBareMath(text.slice(last, idx)));
      const display = m[1] !== undefined || m[2] !== undefined;
      const body = m[1] ?? m[2] ?? m[3] ?? m[4] ?? "";
      out.push({ type: "math", value: body, display });
      last = idx + m[0].length;
    }
    if (last < text.length) out.push(...splitBareMath(text.slice(last)));
    return out;
  }, [children]);


  return (
    <span className={className}>
      {parts.map((p, i) => {
        if (p.type === "text") return <span key={i}>{p.value}</span>;
        const html = renderFragment(p.value, !!p.display);
        if (!html) return <span key={i}>{p.value}</span>;
        return (
          <span
            key={i}
            className={p.display ? "my-2 block overflow-x-auto" : "inline-block align-middle"}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      })}
    </span>
  );
}
