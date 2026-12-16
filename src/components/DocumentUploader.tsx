"use client";

import { useRef, useState } from "react";
import {
  FileText,
  Loader2,
  Sparkles,
  Trash2,
  UploadCloud,
} from "lucide-react";
import type { ClientDocument } from "@/lib/types";

interface DocumentUploaderProps {
  workspaceId: string;
  documents: ClientDocument[];
  onUploaded: (doc: ClientDocument) => void;
  onDeleted: (docId: string) => void;
}

export function DocumentUploader({
  workspaceId,
  documents,
  onUploaded,
  onDeleted,
}: DocumentUploaderProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleFileUpload(file: File) {
    setError(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch(`/api/workspaces/${workspaceId}/documents`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Upload failed");
      }
      onUploaded(data.document);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleLoadSample() {
    setError(null);
    setLoadingSample(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/documents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ useSample: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Could not load sample policy");
      }
      onUploaded(data.document);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not load sample policy"
      );
    } finally {
      setLoadingSample(false);
    }
  }

  async function handleDelete(docId: string) {
    setDeletingId(docId);
    setError(null);
    try {
      const res = await fetch(
        `/api/workspaces/${workspaceId}/documents?documentId=${encodeURIComponent(
          docId
        )}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete document");
      }
      onDeleted(docId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Client Policies ({documents.length})
        </h2>
      </div>

      {/* Drop / Click Zone */}
      <div
        onClick={() => !uploading && fileInputRef.current?.click()}
        className="group cursor-pointer rounded-xl border-2 border-dashed border-slate-300 bg-white p-4 text-center transition hover:border-slate-900 hover:bg-slate-50"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,.txt,.md"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleFileUpload(file);
          }}
        />
        {uploading ? (
          <div className="flex flex-col items-center gap-2 py-2">
            <Loader2 className="h-5 w-5 animate-spin text-slate-700" />
            <p className="text-xs font-medium text-slate-700">
              Parsing, chunking &amp; embedding...
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5 py-1">
            <UploadCloud className="h-6 w-6 text-slate-400 group-hover:text-slate-800" />
            <p className="text-xs font-semibold text-slate-800">
              Upload client policy
            </p>
            <p className="text-[11px] text-slate-500">
              PDF, DOCX, TXT, or Markdown
            </p>
          </div>
        )}
      </div>

      {/* Sample Policy Quick Loader */}
      <button
        type="button"
        onClick={handleLoadSample}
        disabled={loadingSample || uploading}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-indigo-200 bg-indigo-50/70 px-3 py-2 text-xs font-medium text-indigo-800 transition hover:bg-indigo-100 disabled:opacity-50"
      >
        {loadingSample ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Sparkles className="h-3.5 w-3.5" />
        )}
        Load Sample Policy (NovaHire SaaS)
      </button>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Document List */}
      <div className="space-y-2">
        {documents.length === 0 ? (
          <p className="rounded-lg bg-slate-100/80 p-3 text-xs text-slate-500">
            No client documents indexed yet. Upload a privacy policy, DPA, or AI
            policy—or load the sample above—to start auditing.
          </p>
        ) : (
          documents.map((doc) => (
            <div
              key={doc.id}
              className="flex items-start justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3"
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-slate-900">
                    {doc.filename}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {doc.page_count} {doc.page_count === 1 ? "page" : "pages"} ·{" "}
                    {doc.chunk_count} chunks
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(doc.id)}
                disabled={deletingId === doc.id}
                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                title="Remove document"
              >
                {deletingId === doc.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
