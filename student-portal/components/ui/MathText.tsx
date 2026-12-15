"use client";

import React, { useMemo } from "react";
import katex from "katex";

type MathSegment =
  | { type: "text"; content: string }
  | { type: "math"; expr: string; display: boolean };

const MATH_TOKEN_HINT = /[\\^_{}=+\-*/<>()|[\]]/;

/**
 * Splits mixed plain text and LaTeX ($...$, $$...$$, \(...\), \[...\])
 * into safe React text nodes and KaTeX-rendered math nodes.
 */
export function parseMathSegments(input: string): MathSegment[] {
  if (!input) return [];

  const segments: MathSegment[] = [];
  let textBuf = "";
  let i = 0;

  const flushText = () => {
    if (textBuf) {
      segments.push({ type: "text", content: textBuf });
      textBuf = "";
    }
  };

  while (i < input.length) {
    // Escaped dollar sign \$ -> literal $
    if (input[i] === "\\" && input[i + 1] === "$") {
      textBuf += "$";
      i += 2;
      continue;
    }

    // Display math: $$...$$
    if (input[i] === "$" && input[i + 1] === "$") {
      let closeIdx = -1;
      for (let j = i + 2; j < input.length - 1; j += 1) {
        if (input[j] === "\\" && (input[j + 1] === "$" || input[j + 1] === "\\")) {
          j += 1;
          continue;
        }
        if (input[j] === "$" && input[j + 1] === "$") {
          closeIdx = j;
          break;
        }
      }
      if (closeIdx !== -1) {
        const expr = input.slice(i + 2, closeIdx).trim();
        if (expr.length > 0) {
          flushText();
          segments.push({ type: "math", expr, display: true });
          i = closeIdx + 2;
          continue;
        }
      }
      textBuf += "$$";
      i += 2;
      continue;
    }

    // Display math: \[...\]
    if (input[i] === "\\" && input[i + 1] === "[") {
      const closeIdx = input.indexOf("\\]", i + 2);
      if (closeIdx !== -1) {
        const expr = input.slice(i + 2, closeIdx).trim();
        if (expr.length > 0) {
          flushText();
          segments.push({ type: "math", expr, display: true });
          i = closeIdx + 2;
          continue;
        }
      }
    }

    // Inline math: \(...\)
    if (input[i] === "\\" && input[i + 1] === "(") {
      const closeIdx = input.indexOf("\\)", i + 2);
      if (closeIdx !== -1) {
        const expr = input.slice(i + 2, closeIdx).trim();
        if (expr.length > 0) {
          flushText();
          segments.push({ type: "math", expr, display: false });
          i = closeIdx + 2;
          continue;
        }
      }
    }

    // Inline math: $...$
    if (input[i] === "$") {
      let closeIdx = -1;
      for (let j = i + 1; j < input.length; j += 1) {
        if (input[j] === "\\" && (input[j + 1] === "$" || input[j + 1] === "\\")) {
          j += 1;
          continue;
        }
        if (input[j] === "\n" && input[j + 1] === "\n") {
          break;
        }
        if (input[j] === "$") {
          closeIdx = j;
          break;
        }
      }

      if (closeIdx !== -1) {
        const rawInner = input.slice(i + 1, closeIdx);
        const expr = rawInner.trim();
        const looksLikeCurrencyProse =
          /^\d/.test(expr) && /\s+[A-Za-z]/.test(expr) && !MATH_TOKEN_HINT.test(expr);

        if (expr.length > 0 && !looksLikeCurrencyProse) {
          flushText();
          segments.push({ type: "math", expr, display: false });
          i = closeIdx + 1;
          continue;
        }
      }

      textBuf += "$";
      i += 1;
      continue;
    }

    textBuf += input[i];
    i += 1;
  }

  flushText();
  return segments;
}

interface MathTextProps {
  text?: string | null;
  className?: string;
}

/**
 * Renders mixed plain text (English, Hindi, punctuation, line breaks) and
 * KaTeX mathematical expressions ($...$ and $$...$$) safely and responsively.
 */
export default function MathText({ text, className = "" }: MathTextProps) {
  const rendered = useMemo(() => {
    if (!text) return null;
    const segments = parseMathSegments(text);
    return segments.map((seg, idx) => {
      if (seg.type === "text") {
        return <React.Fragment key={idx}>{seg.content}</React.Fragment>;
      }

      const html = katex.renderToString(seg.expr, {
        displayMode: seg.display,
        throwOnError: false,
        strict: false,
        trust: false,
        output: "htmlAndMathml",
      });

      if (seg.display) {
        return (
          <span
            key={idx}
            className="block max-w-full overflow-x-auto overflow-y-hidden py-1.5 my-1"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      }

      return (
        <span
          key={idx}
          className="inline max-w-full align-baseline"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      );
    });
  }, [text]);

  if (!text) return null;

  return (
    <span className={`whitespace-pre-line break-words ${className}`}>
      {rendered}
    </span>
  );
}
