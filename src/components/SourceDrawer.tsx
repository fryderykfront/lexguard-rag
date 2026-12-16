"use client";

import { BookOpen, FileText, X } from "lucide-react";
import type { SourceCitation } from "@/lib/types";

interface SourceDrawerProps {
  citation: SourceCitation | null;
  onClose: () => void;
}

export function SourceDrawer({ citation, onClose }: SourceDrawerProps) {
  if (!citation) return null;

  const isStatute = citation.kind === "regulation";

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-[1px]">
      <div className="flex h-full w-full max-w-lg flex-col bg-white shadow-2xl border-l border-slate-200">
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                isStatute
                  ? "bg-indigo-50 text-indigo-700"
                  : "bg-emerald-50 text-emerald-700"
              }`}
            >
              {isStatute ? (
                <BookOpen className="h-5 w-5" />
              ) : (
                <FileText className="h-5 w-5" />
              )}
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-slate-900 px-1.5 py-0.5 text-xs font-mono font-semibold text-white">
                  {citation.refId}
                </span>
                <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  {isStatute ? "Statutory Source" : "Client Policy Excerpt"}
                </span>
              </div>
              <h3 className="mt-1 text-base font-semibold text-slate-900">
                {citation.label}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close source viewer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Section / Heading
            </p>
            <p className="mt-1 text-sm font-medium text-slate-800">
              {citation.heading}
            </p>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Verbatim Indexed Excerpt
            </p>
            <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap font-serif">
              {citation.excerpt}
            </div>
          </div>
        </div>

        <div className="border-t border-slate-200 bg-slate-50 px-6 py-3 text-xs text-slate-500">
          Chunk ID: <span className="font-mono">{citation.chunkId}</span>
        </div>
      </div>
    </div>
  );
}
