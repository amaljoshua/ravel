"use client";

import React from "react";

interface MarkdownRendererProps {
  content: string;
}

const INLINE_TOKEN_PATTERN =
  "(`[^`]+`|\\*\\*[^*]+\\*\\*|\\*[^*\\n]+\\*|\\[(?:Pages?\\s+[0-9,\\s–-]+)\\]|\\[[^\\]]+\\]\\(https?:\\/\\/[^\\s)]+\\))";

function renderInline(text: string, depth = 0): React.ReactNode[] {
  if (!text) return [];
  if (depth >= 4) return [text];

  // Create a fresh local RegExp instance so recursive calls never mutate a shared lastIndex.
  const regex = new RegExp(INLINE_TOKEN_PATTERN, "g");
  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let iterations = 0;
  const maxIterations = text.length + 16;

  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    iterations += 1;
    if (iterations > maxIterations) break;

    if (match[0].length === 0) {
      regex.lastIndex += 1;
      continue;
    }

    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `tok-${depth}-${match.index}`;

    if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key}
          className="rounded-md bg-[#2F2F2F] border border-white/[0.08] px-1.5 py-0.5 text-[13px] font-mono text-[#ECECEC]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key} className="font-semibold text-white">
          {renderInline(token.slice(2, -2), depth + 1)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      nodes.push(
        <em key={key} className="italic text-[#E5E5E5]">
          {renderInline(token.slice(1, -1), depth + 1)}
        </em>
      );
    } else if (/^\[Pages?\s+[0-9,\s–-]+\]$/i.test(token)) {
      nodes.push(
        <span
          key={key}
          className="inline-block rounded-md bg-[#2F2F2F] px-1.5 py-0.5 text-[11px] font-medium text-[#B4B4B4] mx-0.5 align-baseline"
        >
          {token.slice(1, -1)}
        </span>
      );
    } else if (token.startsWith("[") && token.includes("](")) {
      const splitIdx = token.indexOf("](");
      const label = token.slice(1, splitIdx);
      const href = token.slice(splitIdx + 2, -1);
      nodes.push(
        <a
          key={key}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-white/30 underline-offset-2 hover:decoration-white text-[#ECECEC]"
        >
          {label}
        </a>
      );
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

interface ListItem {
  indent: number;
  text: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];

  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const startI = i;
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;

      blocks.push(
        <div
          key={`block-${blockKey++}`}
          className="my-3 overflow-x-auto rounded-xl border border-white/[0.08] bg-[#171717]"
        >
          {lang && (
            <div className="border-b border-white/[0.08] px-3.5 py-1.5 text-[11px] font-mono text-[#9B9B9B]">
              {lang}
            </div>
          )}
          <pre className="p-3.5 text-[13px] font-mono leading-relaxed text-[#ECECEC]">
            <code>{codeLines.join("\n")}</code>
          </pre>
        </div>
      );
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const headingText = headingMatch[2];
      const headingClass =
        level === 1
          ? "text-lg font-semibold text-white mt-4 mb-1.5"
          : level === 2
          ? "text-base font-semibold text-white mt-3.5 mb-1.5"
          : "text-[15px] font-semibold text-[#ECECEC] mt-3 mb-1";

      blocks.push(
        <h3 key={`block-${blockKey++}`} className={headingClass}>
          {renderInline(headingText)}
        </h3>
      );
      i += 1;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i += 1;
      }
      blocks.push(
        <blockquote
          key={`block-${blockKey++}`}
          className="border-l-2 border-white/20 pl-3.5 my-2.5 text-[#C7C7C7] leading-7"
        >
          {renderInline(quoteLines.join(" "))}
        </blockquote>
      );
      continue;
    }

    // Unordered list (* or -)
    if (/^\s*[-*]\s+/.test(line)) {
      const items: ListItem[] = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        const m = lines[i].match(/^(\s*)[-*]\s+(.*)$/);
        if (m) {
          items.push({ indent: m[1].length, text: m[2] });
        }
        i += 1;
      }

      blocks.push(
        <ul
          key={`block-${blockKey++}`}
          className="my-2 list-disc pl-5 space-y-2 text-[15px] leading-7 text-[#ECECEC] marker:text-[#9B9B9B]"
        >
          {items.map((item, idx) => (
            <li
              key={idx}
              className={item.indent >= 2 ? "ml-4 list-[circle]" : undefined}
            >
              {renderInline(item.text)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list (1. 2. ...)
    if (/^\s*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const m = lines[i].match(/^\s*\d+\.\s+(.*)$/);
        if (m) items.push(m[1]);
        i += 1;
      }

      blocks.push(
        <ol
          key={`block-${blockKey++}`}
          className="my-2 list-decimal pl-5 space-y-2 text-[15px] leading-7 text-[#ECECEC] marker:text-[#9B9B9B]"
        >
          {items.map((itemText, idx) => (
            <li key={idx}>{renderInline(itemText)}</li>
          ))}
        </ol>
      );
      continue;
    }

    // Horizontal rule
    if (/^[-*_]{3,}$/.test(trimmed)) {
      blocks.push(
        <hr
          key={`block-${blockKey++}`}
          className="my-4 border-t border-white/[0.08]"
        />
      );
      i += 1;
      continue;
    }

    // Regular paragraph (consume consecutive non-empty plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("```") &&
      !lines[i].trim().startsWith(">") &&
      !/^#{1,3}\s+/.test(lines[i].trim()) &&
      !/^\s*[-*]\s+/.test(lines[i]) &&
      !/^\s*\d+\.\s+/.test(lines[i]) &&
      !/^[-*_]{3,}$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }

    if (paraLines.length > 0) {
      blocks.push(
        <p
          key={`block-${blockKey++}`}
          className="text-[15px] leading-7 text-[#ECECEC]"
        >
          {renderInline(paraLines.join(" "))}
        </p>
      );
    }

    // Defensive progress guarantee
    if (i === startI) {
      i += 1;
    }
  }

  return <div className="space-y-3">{blocks}</div>;
}
