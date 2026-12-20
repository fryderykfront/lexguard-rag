"use client";

import { BookOpen, FileText, X } from "lucide-react";
import type { SourceCitation } from "@/lib/types";
import { useI18n } from "@/components/LanguageProvider";

interface SourceDrawerProps {
  citation: SourceCitation | null;
  onClose: () => void;
}

export function SourceDrawer({ citation, onClose }: SourceDrawerProps) {
  const { t } = useI18n();
  if (!citation) return null;

  const isStatute = citation.kind === "regulation";

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl">
        <div className="flex items-start justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-6 py-4">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-md border ${
                isStatute
                  ? "border-[var(--border-input)] bg-[var(--bg-stone)] text-[var(--ink-primary)]"
                  : "border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok-text)]"
              }`}
            >
              {isStatute ? (
                <BookOpen className="h-4 w-4" />
              ) : (
                <FileText className="h-4 w-4" />
              )}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-[var(--btn-bg)] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[var(--btn-fg)]">
                  {citation.refId}
                </span>
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                  {isStatute ? t.statutorySource : t.clientPolicyExcerpt}
                </span>
              </div>
              <h3 className="mt-1 font-serif text-lg font-medium text-[var(--ink-primary)]">
                {citation.label}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-[var(--ink-muted)] transition hover:bg-[var(--bg-stone)] hover:text-[var(--ink-primary)]"
            aria-label={t.closeSourceViewer}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              {t.sectionHeading}
            </p>
            <p className="mt-1 text-sm font-medium text-[var(--ink-primary)]">
              {citation.heading}
            </p>
          </div>

          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
              {t.verbatimExcerpt}
            </p>
            <div className="mt-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4 font-serif text-[15px] leading-relaxed text-[var(--ink-primary)] whitespace-pre-wrap">
              {citation.excerpt}
            </div>
          </div>
        </div>

        <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-6 py-3 font-mono text-[11px] text-[var(--ink-muted)]">
          {t.chunkIdLabel}: {citation.chunkId}
        </div>
      </div>
    </div>
  );
}
