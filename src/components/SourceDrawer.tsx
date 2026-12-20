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
    <div className="fixed inset-0 z-50 flex justify-end bg-[#141413]/40 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-lg flex-col border-l border-[#E4E1D8] bg-[#FFFFFF] shadow-2xl">
        <div className="flex items-start justify-between border-b border-[#E4E1D8] bg-[#FAF9F6] px-6 py-4">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-md border ${
                isStatute
                  ? "border-[#D8D4CA] bg-[#F1EFEA] text-[#141413]"
                  : "border-[#C9D8CE] bg-[#F1F6F3] text-[#264E3B]"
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
                <span className="rounded bg-[#141413] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#F7F6F2]">
                  {citation.refId}
                </span>
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#7A776F]">
                  {isStatute ? t.statutorySource : t.clientPolicyExcerpt}
                </span>
              </div>
              <h3 className="mt-1 font-serif text-lg font-medium text-[#141413]">
                {citation.label}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-md p-1.5 text-[#7A776F] transition hover:bg-[#EFECE6] hover:text-[#141413]"
            aria-label={t.closeSourceViewer}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#7A776F]">
              {t.sectionHeading}
            </p>
            <p className="mt-1 text-sm font-medium text-[#141413]">
              {citation.heading}
            </p>
          </div>

          <div>
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#7A776F]">
              {t.verbatimExcerpt}
            </p>
            <div className="mt-2 rounded-md border border-[#E4E1D8] bg-[#FAF9F6] p-4 font-serif text-[15px] leading-relaxed text-[#141413] whitespace-pre-wrap">
              {citation.excerpt}
            </div>
          </div>
        </div>

        <div className="border-t border-[#E4E1D8] bg-[#FAF9F6] px-6 py-3 font-mono text-[11px] text-[#7A776F]">
          {t.chunkIdLabel}: {citation.chunkId}
        </div>
      </div>
    </div>
  );
}
