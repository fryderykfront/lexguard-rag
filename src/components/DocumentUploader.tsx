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
import { useI18n } from "@/components/LanguageProvider";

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
  const { t } = useI18n();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loadingSample, setLoadingSample] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  async function handleFileUpload(files: FileList | File[]) {
    const fileArray = Array.from(files);
    if (fileArray.length === 0) return;

    setError(null);
    setWarning(null);
    setUploading(true);
    try {
      for (const file of fileArray) {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch(`/api/workspaces/${workspaceId}/documents`, {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || `Upload failed for ${file.name}`);
        }
        onUploaded(data.document);
        if (Array.isArray(data.injectionWarning) && data.injectionWarning.length > 0) {
          setWarning(
            `Security notice: "${file.name}" contains instruction-like text (${data.injectionWarning.join(", ")}). It will be treated strictly as untrusted data during audits.`
          );
        }
      }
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
      <div className="flex items-center justify-between border-b border-[var(--border-soft)] pb-2.5">
        <h2 className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
          {t.matterDocuments} ({documents.length})
        </h2>
      </div>

      {/* Drop / Click Zone */}
      <div
        role="button"
        tabIndex={0}
        aria-label={t.uploadClientPolicy}
        onClick={() => !uploading && fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if ((e.key === "Enter" || e.key === " ") && !uploading) {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
        }}
        onDrop={(e) => {
          e.preventDefault();
          if (!uploading && e.dataTransfer.files?.length) {
            handleFileUpload(e.dataTransfer.files);
          }
        }}
        className="group cursor-pointer rounded-md border border-dashed border-[var(--border-dashed)] bg-[var(--bg-subtle)] p-4 text-center transition hover:border-[var(--ink-primary)] hover:bg-[var(--bg-surface)] focus:border-[var(--ink-primary)] focus:outline-none"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.txt,.md"
          aria-label={t.uploadClientPolicy}
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) {
              handleFileUpload(e.target.files);
            }
          }}
        />
        {uploading ? (
          <div className="flex flex-col items-center gap-2 py-2">
            <Loader2 className="h-5 w-5 animate-spin text-[var(--ink-primary)]" />
            <p className="text-xs font-medium text-[var(--ink-primary)]">
              {t.parsingEmbedding}
            </p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1.5 py-1">
            <UploadCloud className="h-5 w-5 text-[var(--ink-muted)] transition group-hover:text-[var(--ink-primary)]" />
            <p className="text-xs font-medium text-[var(--ink-primary)]">
              {t.uploadClientPolicy}
            </p>
            <p className="font-mono text-[10px] text-[var(--ink-muted)]">
              {t.uploadFormats}
            </p>
          </div>
        )}
      </div>

      {/* Sample Policy Quick Loader */}
      <button
        type="button"
        onClick={handleLoadSample}
        disabled={loadingSample || uploading}
        className="flex w-full items-center justify-center gap-2 rounded-md border border-[var(--border-input)] bg-[var(--bg-stone)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--ink-primary)] hover:bg-[var(--bg-stone-hover)] disabled:opacity-50"
      >
        {loadingSample ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : (
          <Sparkles className="h-3.5 w-3.5 text-[var(--warn-text)]" />
        )}
        {t.loadSamplePolicy}
      </button>

      {warning && (
        <div className="rounded-md border border-[var(--warn-border)] bg-[var(--warn-bg)] p-3 text-xs text-[var(--warn-text)]">
          {warning}
        </div>
      )}

      {error && (
        <div className="rounded-md border border-[var(--danger-border)] bg-[var(--danger-bg)] p-3 text-xs text-[var(--danger-text)]">
          {error}
        </div>
      )}

      {/* Document List */}
      <div className="space-y-2">
        {documents.length === 0 ? (
          <p className="rounded-md border border-[var(--border-soft)] bg-[var(--bg-subtle)] p-3 text-xs leading-relaxed text-[var(--ink-muted)]">
            {t.noDocsYet}
          </p>
        ) : (
          documents.map((doc) => (
            <div
              key={doc.id}
              className="flex items-start justify-between gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3"
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <FileText className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink-secondary)]" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-[var(--ink-primary)]">
                    {doc.filename}
                  </p>
                  <p className="mt-0.5 font-mono text-[10px] text-[var(--ink-muted)]">
                    {doc.page_count}{" "}
                    {doc.page_count === 1 ? t.pageSingular : t.pagePlural} ·{" "}
                    {doc.chunk_count} {t.chunksUnit}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(doc.id)}
                disabled={deletingId === doc.id}
                className="rounded p-1 text-[var(--ink-placeholder)] transition hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] disabled:opacity-40"
                title={t.removeDocTitle}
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
