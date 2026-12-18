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
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    icon: CheckCircle2,
  },
  Partial: {
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    icon: AlertTriangle,
  },
  Missing: {
    badge: "bg-slate-100 text-slate-700 border-slate-300",
    icon: FileWarning,
  },
  Conflict: {
    badge: "bg-rose-50 text-rose-700 border-rose-200",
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
        body: JSON.stringify({ frameworks }),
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
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Automated Compliance Gap Audit
          </h2>
          <p className="text-xs text-slate-500">
            Cross-references uploaded client policies against pre-indexed{" "}
            {frameworks.join(" & ")} obligations with verbatim citations.
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2">
          {auditRun && (
            <>
              <button
                type="button"
                onClick={exportCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
              <button
                type="button"
                onClick={exportMarkdown}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                Markdown
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" />
                Print / PDF
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleRunAudit}
            disabled={running || !hasDocuments}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {running ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {progress
                  ? `Running Audit (${progress.completed}/${progress.total})...`
                  : "Running Audit..."}
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" />
                {auditRun ? "Re-Run Audit" : "Run Compliance Audit"}
              </>
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      {!auditRun ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-slate-300" />
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            No compliance audit run yet
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            {hasDocuments
              ? "Click 'Run Compliance Audit' above to evaluate your uploaded client policies against GDPR and EU AI Act obligations."
              : "Upload a client policy (or click 'Load Sample Policy' in the sidebar) to run your first automated gap analysis."}
          </p>
        </div>
      ) : (
        <>
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Compliant
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">
                {auditRun.summary.compliant}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Partial
              </p>
              <p className="mt-1 text-2xl font-bold text-amber-600">
                {auditRun.summary.partial}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Missing
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-700">
                {auditRun.summary.missing}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                Conflicts
              </p>
              <p className="mt-1 text-2xl font-bold text-rose-600">
                {auditRun.summary.conflict}
              </p>
            </div>
            <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5">
              <p className="text-[11px] font-medium uppercase tracking-wider text-rose-700">
                High Risk
              </p>
              <p className="mt-1 text-2xl font-bold text-rose-700">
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
                        ? "bg-slate-900 text-white"
                        : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    {st === "ALL" ? "All Statuses" : st}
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
                      ? "bg-indigo-600 text-white"
                      : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {fw === "ALL"
                    ? "All Frameworks"
                    : fw === "EU_AI_ACT"
                    ? "EU AI Act"
                    : "GDPR"}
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
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                          {finding.article_ref}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style.badge}`}
                        >
                          <StatusIcon className="h-3.5 w-3.5" />
                          {finding.status}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            finding.severity === "High"
                              ? "bg-rose-100 text-rose-800"
                              : finding.severity === "Medium"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {finding.severity} Risk
                        </span>
                      </div>
                      <h3 className="mt-2 text-base font-semibold text-slate-900">
                        {finding.requirement_title}
                      </h3>
                    </div>
                  </div>

                  <p className="text-sm leading-relaxed text-slate-700">
                    {finding.analysis}
                  </p>

                  {/* Side-by-side citations */}
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="rounded-lg border border-indigo-100 bg-indigo-50/40 p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-indigo-700">
                        Statutory Authority ({finding.article_ref})
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-700 font-serif">
                        &ldquo;{finding.statute_quote}&rdquo;
                      </p>
                    </div>

                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                        Client Policy ({finding.client_source || "Not addressed"})
                      </p>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-700 font-serif">
                        {finding.client_quote ? (
                          <>&ldquo;{finding.client_quote}&rdquo;</>
                        ) : (
                          <span className="italic text-slate-400">
                            No matching clause found in uploaded client documents.
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Remediation */}
                  <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/40 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                        Recommended Remediation / Redline Guidance
                      </p>
                      <button
                        type="button"
                        onClick={() => handleCopyRemediation(finding)}
                        className="no-print inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
                      >
                        {copiedId === finding.id ? (
                          <>
                            <Check className="h-3 w-3" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-800">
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
