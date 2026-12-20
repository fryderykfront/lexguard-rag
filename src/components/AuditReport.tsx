"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileWarning,
  Loader2,
  Play,
  Printer,
  ShieldAlert,
} from "lucide-react";
import type { AuditFinding, AuditRun, AuditStatus } from "@/lib/types";
import type { FrameworkCode } from "@/lib/regulations-seed";
import { formatSeverityLabel, formatStatusLabel } from "@/lib/i18n";
import { useI18n } from "@/components/LanguageProvider";

interface AuditReportProps {
  workspaceId: string;
  workspaceName: string;
  clientName: string;
  frameworks: FrameworkCode[];
  hasDocuments: boolean;
  auditRun: AuditRun | null;
  onAuditComplete: (run: AuditRun) => void;
}

const STATUS_STYLES: Record<
  AuditStatus,
  { badge: string; icon: typeof CheckCircle2 }
> = {
  Compliant: {
    badge: "bg-[var(--ok-bg)] text-[var(--ok-text)] border-[var(--ok-border)]",
    icon: CheckCircle2,
  },
  Partial: {
    badge:
      "bg-[var(--warn-bg)] text-[var(--warn-text)] border-[var(--warn-border)]",
    icon: AlertTriangle,
  },
  Missing: {
    badge:
      "bg-[var(--bg-stone)] text-[var(--ink-secondary)] border-[var(--border-input)]",
    icon: FileWarning,
  },
  Conflict: {
    badge:
      "bg-[var(--danger-bg)] text-[var(--danger-text)] border-[var(--danger-border)]",
    icon: ShieldAlert,
  },
};

export function AuditReport({
  workspaceId,
  workspaceName,
  clientName,
  frameworks,
  hasDocuments,
  auditRun,
  onAuditComplete,
}: AuditReportProps) {
  const { locale, t } = useI18n();
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<{
    completed: number;
    total: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<AuditStatus | "ALL">("ALL");
  const [frameworkFilter, setFrameworkFilter] = useState<FrameworkCode | "ALL">(
    "ALL"
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  async function handleRunAudit() {
    setError(null);
    setRunning(true);
    setProgress(null);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/audit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({ frameworks, locale }),
      });

      const contentType = res.headers.get("content-type") || "";
      if (!res.ok || !contentType.includes("text/event-stream")) {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || "Audit failed");
        }
        onAuditComplete(data.auditRun);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        throw new Error("Streaming response body unavailable.");
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let completedRun: AuditRun | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const frames = buffer.split("\n\n");
        buffer = frames.pop() ?? "";

        for (const frame of frames) {
          const lines = frame.split("\n");
          let eventType = "message";
          let dataStr = "";
          for (const line of lines) {
            if (line.startsWith("event:")) {
              eventType = line.slice(6).trim();
            } else if (line.startsWith("data:")) {
              dataStr += line.slice(5).trim();
            }
          }
          if (!dataStr) continue;
          const payload = JSON.parse(dataStr);

          if (eventType === "progress") {
            setProgress({
              completed: payload.completed,
              total: payload.total,
            });
          } else if (eventType === "complete") {
            completedRun = payload.auditRun as AuditRun;
          } else if (eventType === "error") {
            throw new Error(payload.error || "Audit failed");
          }
        }
      }

      if (completedRun) {
        onAuditComplete(completedRun);
      } else {
        throw new Error("Audit stream ended without a completed report.");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Audit failed");
    } finally {
      setRunning(false);
      setProgress(null);
    }
  }

  function handleCopyRemediation(finding: AuditFinding) {
    navigator.clipboard.writeText(finding.remediation);
    setCopiedId(finding.id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  function exportCsv() {
    if (!auditRun) return;
    const headers = [
      "Framework",
      "Article",
      "Requirement",
      "Status",
      "Severity",
      "Analysis",
      "Statute Quote",
      "Client Source",
      "Client Quote",
      "Remediation",
    ];
    const escape = (val: string | null | undefined) =>
      `"${(val || "").replace(/"/g, '""')}"`;

    const rows = auditRun.findings.map((f) =>
      [
        f.framework,
        f.article_ref,
        f.requirement_title,
        f.status,
        f.severity,
        f.analysis,
        f.statute_quote,
        f.client_source,
        f.client_quote,
        f.remediation,
      ]
        .map(escape)
        .join(",")
    );

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${clientName.toLowerCase().replace(/\s+/g, "-")}-compliance-audit.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportMarkdown() {
    if (!auditRun) return;
    const lines = [
      `# Compliance Audit Report — ${workspaceName}`,
      `**Client:** ${clientName}`,
      `**Frameworks:** ${auditRun.frameworks.join(", ")}`,
      `**Generated:** ${new Date(auditRun.created_at).toLocaleString()}`,
      "",
      `## Summary`,
      `- Total Obligations Checked: ${auditRun.summary.total}`,
      `- Compliant: ${auditRun.summary.compliant}`,
      `- Partial: ${auditRun.summary.partial}`,
      `- Missing: ${auditRun.summary.missing}`,
      `- Conflict: ${auditRun.summary.conflict}`,
      `- High-Risk Non-Compliant Items: ${auditRun.summary.highRisk}`,
      "",
      `## Detailed Findings`,
    ];

    for (const f of auditRun.findings) {
      lines.push(
        "",
        `### ${f.requirement_title} (${f.article_ref})`,
        `- **Status:** ${f.status} | **Severity:** ${f.severity}`,
        `- **Analysis:** ${f.analysis}`,
        `- **Statutory Basis:** > ${f.statute_quote}`,
        `- **Client Policy (${f.client_source || "N/A"}):** ${
          f.client_quote ? `> ${f.client_quote}` : "_Not addressed_"
        }`,
        `- **Recommended Remediation:** ${f.remediation}`
      );
    }

    const blob = new Blob([lines.join("\n")], {
      type: "text/markdown;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${clientName.toLowerCase().replace(/\s+/g, "-")}-compliance-audit.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const filteredFindings = (auditRun?.findings ?? []).filter((f) => {
    if (statusFilter !== "ALL" && f.status !== statusFilter) return false;
    if (frameworkFilter !== "ALL" && f.framework !== frameworkFilter)
      return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header / Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <div>
          <h2 className="font-serif text-xl font-medium text-[var(--ink-primary)]">
            {t.auditTitle}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            {t.auditSubtitlePrefix}{" "}
            {frameworks
              .map((fw) =>
                fw === "EU_AI_ACT" ? t.frameworkAiAct : t.frameworkGdprShort
              )
              .join(" & ")}{" "}
            {t.auditSubtitleSuffix}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          {auditRun && (
            <>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-input)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
              >
                <Download className="h-3.5 w-3.5" />
                {t.exportCsv}
              </button>
              <button
                type="button"
                onClick={exportMarkdown}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-input)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
              >
                <Download className="h-3.5 w-3.5" />
                {t.exportMarkdown}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-input)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
              >
                <Printer className="h-3.5 w-3.5" />
                {t.printPdf}
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleRunAudit}
            disabled={running || !hasDocuments}
            className="inline-flex items-center gap-2 rounded-md bg-[var(--btn-bg)] px-4 py-2 text-xs font-medium tracking-wide text-[var(--btn-fg)] transition hover:bg-[var(--btn-hover)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {running ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {progress
                  ? `${t.runningAuditProgress} (${progress.completed}/${progress.total})...`
                  : t.runningAudit}
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                {auditRun ? t.rerunAudit : t.runAudit}
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4 text-sm text-[var(--danger-text)]">
          {error}
        </div>
      )}

      {!auditRun ? (
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-12 text-center">
          <ShieldAlert className="mx-auto h-9 w-9 text-[var(--ink-icon-empty)]" />
          <h3 className="mt-3 font-serif text-lg font-medium text-[var(--ink-primary)]">
            {t.noAuditTitle}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--ink-secondary)]">
            {hasDocuments ? t.noAuditHasDocs : t.noAuditNoDocs}
          </p>
        </div>
      ) : (
        <>
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                {t.kpiCompliant}
              </p>
              <p className="mt-1.5 font-serif text-3xl font-medium text-[var(--ok-text)]">
                {auditRun.summary.compliant}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                {t.kpiPartial}
              </p>
              <p className="mt-1.5 font-serif text-3xl font-medium text-[var(--warn-text)]">
                {auditRun.summary.partial}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                {t.kpiMissing}
              </p>
              <p className="mt-1.5 font-serif text-3xl font-medium text-[var(--ink-secondary)]">
                {auditRun.summary.missing}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                {t.kpiConflicts}
              </p>
              <p className="mt-1.5 font-serif text-3xl font-medium text-[var(--danger-text)]">
                {auditRun.summary.conflict}
              </p>
            </div>
            <div className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] p-4">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--danger-text)]">
                {t.kpiHighRisk}
              </p>
              <p className="mt-1.5 font-serif text-3xl font-medium text-[var(--danger-text)]">
                {auditRun.summary.highRisk}
              </p>
            </div>
          </div>

          {/* Filters */}
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(["ALL", "Conflict", "Missing", "Partial", "Compliant"] as const).map(
                (st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                      statusFilter === st
                        ? "bg-[var(--btn-bg)] text-[var(--btn-fg)]"
                        : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {st === "ALL"
                      ? t.allStatuses
                      : formatStatusLabel(st, locale)}
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {(["ALL", "GDPR", "EU_AI_ACT"] as const).map((fw) => (
                <button
                  key={fw}
                  type="button"
                  onClick={() => setFrameworkFilter(fw)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    frameworkFilter === fw
                      ? "bg-[var(--btn-bg)] text-[var(--btn-fg)]"
                      : "border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
                  }`}
                >
                  {fw === "ALL"
                    ? t.allFrameworks
                    : fw === "EU_AI_ACT"
                    ? t.frameworkAiAct
                    : t.frameworkGdprShort}
                </button>
              ))}
            </div>
          </div>

          {/* Findings List */}
          <div className="space-y-4">
            {filteredFindings.map((finding) => {
              const style = STATUS_STYLES[finding.status] || STATUS_STYLES.Missing;
              const StatusIcon = style.icon;
              return (
                <div
                  key={finding.id}
                  className="space-y-4 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-primary)]">
                          {finding.article_ref}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style.badge}`}
                        >
                          <StatusIcon className="h-3.5 w-3.5" />
                          {formatStatusLabel(finding.status, locale)}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider ${
                            finding.severity === "High"
                              ? "border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-text)]"
                              : finding.severity === "Medium"
                              ? "border-[var(--warn-border)] bg-[var(--warn-bg)] text-[var(--warn-text)]"
                              : "border-[var(--border-hairline)] bg-[var(--bg-stone)] text-[var(--ink-secondary)]"
                          }`}
                        >
                          {formatSeverityLabel(finding.severity, locale)}
                        </span>
                      </div>
                      <h3 className="mt-2.5 font-serif text-lg font-medium text-[var(--ink-primary)]">
                        {finding.requirement_title}
                      </h3>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-[var(--ink-body)]">
                    {finding.analysis}
                  </p>

                  {/* Side-by-side citations */}
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
                      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                        {t.statutoryAuthority} ({finding.article_ref})
                      </p>
                      <p className="mt-2 font-serif text-[13px] leading-relaxed text-[var(--ink-primary)]">
                        &ldquo;{finding.statute_quote}&rdquo;
                      </p>
                    </div>

                    <div className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-4">
                      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-secondary)]">
                        {t.clientPolicyLabel} (
                        {finding.client_source || t.notAddressed})
                      </p>
                      <p className="mt-2 font-serif text-[13px] leading-relaxed text-[var(--ink-primary)]">
                        {finding.client_quote ? (
                          <>&ldquo;{finding.client_quote}&rdquo;</>
                        ) : (
                          <span className="italic text-[var(--ink-placeholder)]">
                            {t.noMatchingClause}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Remediation */}
                  <div className="rounded-md border border-[var(--ok-border)] bg-[var(--ok-bg-soft)] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ok-text)]">
                        {t.remediationHeader}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopyRemediation(finding)}
                        className="no-print inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-[var(--ok-text)] transition hover:bg-[var(--ok-hover)]"
                      >
                        {copiedId === finding.id ? (
                          <>
                            <Check className="h-3 w-3" /> {t.copied}
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> {t.copy}
                          </>
                        )}
                      </button>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-primary)]">
                      {finding.remediation}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
