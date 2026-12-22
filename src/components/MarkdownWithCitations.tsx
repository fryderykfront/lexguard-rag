"use client";

import React from "react";
import type { SourceCitation } from "@/lib/types";

interface MarkdownWithCitationsProps {
  content: string;
  citations?: SourceCitation[];
  onInspectCitation?: (citation: SourceCitation) => void;
}

/**
 * Renders inline Markdown (**bold**, *italic*, `code`) and turns [R#] / [C#]
 * citation markers into clickable inline chips that open the source drawer.
 */
function renderInline(
  text: string,
  citationMap: Map<string, SourceCitation>,
  onInspectCitation?: (citation: SourceCitation) => void,
  keyPrefix = "in"
): React.ReactNode[] {
  const tokenRegex =
    /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[RC]\d+\])/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (!part) return null;

    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={key} className="font-semibold text-[var(--ink-primary)]">
          {renderInline(
            part.slice(2, -2),
            citationMap,
            onInspectCitation,
            `${key}-b`
          )}
        </strong>
      );
    }

    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={key} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }

    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={key}
          className="rounded bg-[var(--bg-stone)] px-1 py-0.5 font-mono text-[12px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    const citMatch = part.match(/^\[([RC]\d+)\]$/);
    if (citMatch) {
      const refId = citMatch[1];
      const cit = citationMap.get(refId);
      if (cit && onInspectCitation) {
        return (
          <button
            key={key}
            type="button"
            onClick={() => onInspectCitation(cit)}
            title={`${cit.label} — ${cit.heading}`}
            className={`mx-0.5 inline-flex items-center rounded border px-1.5 py-0.5 align-baseline font-mono text-[11px] font-semibold transition ${
              cit.kind === "regulation"
                ? "border-[var(--border-input)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--ink-primary)]"
                : "border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok-text)] hover:border-[var(--ok-text)]"
            }`}
          >
            [{refId}]
          </button>
        );
      }
      return (
        <span
          key={key}
          className="mx-0.5 font-mono text-[11px] font-semibold text-[var(--ink-secondary)]"
        >
          {part}
        </span>
      );
    }

    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

/**
 * Lightweight, XSS-safe Markdown renderer tailored for legal memo answers:
 * supports headings (h1-h4), bullet & numbered lists, paragraphs, and inline citation chips.
 */
export function MarkdownWithCitations({
  content,
  citations = [],
  onInspectCitation,
}: MarkdownWithCitationsProps) {
  const citationMap = new Map<string, SourceCitation>();
  for (const c of citations) {
    citationMap.set(c.refId, c);
  }

  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let listItems: Array<{ ordered: boolean; text: string }> = [];
  let blockIdx = 0;

  const flushList = () => {
    if (listItems.length === 0) return;
    const isOrdered = listItems[0].ordered;
    const Tag = isOrdered ? "ol" : "ul";
    blocks.push(
      <Tag
        key={`list-${blockIdx++}`}
        className={`my-2 space-y-1 pl-5 ${
          isOrdered ? "list-decimal" : "list-disc"
        }`}
      >
        {listItems.map((item, i) => (
          <li key={`li-${blockIdx}-${i}`} className="leading-relaxed">
            {renderInline(
              item.text,
              citationMap,
              onInspectCitation,
              `li-${blockIdx}-${i}`
            )}
          </li>
        ))}
      </Tag>
    );
    listItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) {
      flushList();
      continue;
    }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushList();
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const cls =
        level <= 2
          ? "mt-3.5 mb-1.5 font-serif text-base font-semibold text-[var(--ink-primary)] first:mt-0"
          : "mt-3 mb-1 text-sm font-semibold text-[var(--ink-primary)] first:mt-0";
      blocks.push(
        <div key={`h-${blockIdx++}`} className={cls}>
          {renderInline(text, citationMap, onInspectCitation, `h-${blockIdx}`)}
        </div>
      );
      continue;
    }

    const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      if (listItems.length > 0 && listItems[0].ordered) flushList();
      listItems.push({ ordered: false, text: bulletMatch[1] });
      continue;
    }

    const orderedMatch = line.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      if (listItems.length > 0 && !listItems[0].ordered) flushList();
      listItems.push({ ordered: true, text: orderedMatch[1] });
      continue;
    }

    flushList();
    blocks.push(
      <p key={`p-${blockIdx++}`} className="my-1.5 leading-relaxed first:mt-0 last:mb-0">
        {renderInline(line, citationMap, onInspectCitation, `p-${blockIdx}`)}
      </p>
    );
  }

  flushList();

  return <div className="space-y-1">{blocks}</div>;
}
