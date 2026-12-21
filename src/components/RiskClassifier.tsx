"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Download,
  FileText,
  Gavel,
  Loader2,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
} from "lucide-react";
import {
  ANNEX_III_DOMAINS,
  DEFAULT_CLASSIFIER_ANSWERS,
  PROHIBITED_PRACTICES,
  TRANSPARENCY_TRIGGERS,
} from "@/lib/ai-act-classifier";
import {
  formatOperatorRoleLabel,
  formatRiskTierLabel,
} from "@/lib/i18n";
import type {
  AiActGpaiFlag,
  AiActOperatorRole,
  AiActRiskTier,
  RiskClassificationResult,
  RiskClassifierAnswers,
  SourceCitation,
} from "@/lib/types";
import { useI18n } from "@/components/LanguageProvider";

interface RiskClassifierProps {
  workspaceId: string;
  workspaceName: string;
  clientName: string;
  hasDocuments: boolean;
  classification: RiskClassificationResult | null;
  onClassificationChange: (result: RiskClassificationResult) => void;
  onInspectCitation: (citation: SourceCitation) => void;
}

const TIER_STYLES: Record<
  AiActRiskTier,
  { badge: string; border: string; icon: typeof ShieldAlert }
> = {
  Prohibited: {
    badge:
      "bg-[var(--danger-bg)] text-[var(--danger-text)] border-[var(--danger-border)]",
    border: "border-[var(--danger-border)]",
    icon: ShieldAlert,
  },
  "High-Risk": {
    badge:
      "bg-[var(--warn-bg)] text-[var(--warn-text)] border-[var(--warn-border)]",
    border: "border-[var(--warn-border)]",
    icon: AlertTriangle,
  },
  "Limited-Risk": {
    badge:
      "bg-[var(--bg-stone)] text-[var(--ink-primary)] border-[var(--border-input)]",
    border: "border-[var(--border-input)]",
    icon: ShieldCheck,
  },
  "Minimal-Risk": {
    badge: "bg-[var(--ok-bg)] text-[var(--ok-text)] border-[var(--ok-border)]",
    border: "border-[var(--ok-border)]",
    icon: CheckCircle2,
  },
};

const OPERATOR_ROLES: AiActOperatorRole[] = [
  "Provider",
  "Deployer",
  "Importer",
  "Distributor",
];

function toggleInArray(arr: string[], id: string): string[] {
  return arr.includes(id) ? arr.filter((item) => item !== id) : [...arr, id];
}

export function RiskClassifier({
  workspaceId,
  workspaceName,
  clientName,
  hasDocuments,
  classification,
  onClassificationChange,
  onInspectCitation,
}: RiskClassifierProps) {
  const { locale, t } = useI18n();
  const [answers, setAnswers] = useState<RiskClassifierAnswers>(
    classification?.answers ?? DEFAULT_CLASSIFIER_ANSWERS
  );
  const [showForm, setShowForm] = useState(!classification);
  const [runningAuto, setRunningAuto] = useState(false);
  const [runningManual, setRunningManual] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Sync form answers when classification changes (e.g. after RAG auto-classify)
  useEffect(() => {
    if (classification?.answers) {
      setAnswers(classification.answers);
    }
  }, [classification]);

  async function handleAutoClassify() {
    setError(null);
    setRunningAuto(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/risk-classifier`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "auto_rag", locale }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Auto-classification failed");
      }
      const result = data.classification as RiskClassificationResult;
      onClassificationChange(result);
      if (result.answers) {
        setAnswers(result.answers);
      }
      setShowForm(false);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Auto-classification failed"
      );
    } finally {
      setRunningAuto(false);
    }
  }

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setRunningManual(true);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/risk-classifier`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "questionnaire",
          locale,
          answers,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Classification failed");
      }
      const result = data.classification as RiskClassificationResult;
      onClassificationChange(result);
      setShowForm(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Classification failed");
    } finally {
      setRunningManual(false);
    }
  }

  function handleReset() {
    setAnswers(DEFAULT_CLASSIFIER_ANSWERS);
    setError(null);
  }

  function handleExportMarkdown() {
    if (!classification) return;
    const lines = [
      `# EU AI Act Risk Classification Memo — ${workspaceName}`,
      `- **Client:** ${clientName}`,
      `- **AI System:** ${classification.system_name}`,
      `- **Risk Tier:** ${formatRiskTierLabel(classification.risk_tier, locale)}`,
      `- **Operator Role:** ${formatOperatorRoleLabel(classification.operator_role, locale)}`,
      `- **GPAI Status:** ${classification.gpai_flag}`,
      `- **Key Enforcement Deadline:** ${classification.compliance_deadline}`,
      `- **Maximum Penalty Exposure:** ${classification.penalty_tier}`,
      `- **Generated:** ${new Date(classification.created_at).toLocaleString()}`,
      "",
      `## Executive Summary`,
      classification.summary,
      "",
      `## Legal Rationale`,
      classification.rationale,
      "",
      `## Triggered Statutory Provisions`,
      ...(classification.triggered_provisions.length > 0
        ? classification.triggered_provisions.map(
            (p) => `- **${p.articleRef} — ${p.title}** (${p.category}): ${p.reason}`
          )
        : [`- ${t.riskNoTriggers}`]),
      "",
      `## Applicable EU AI Act Obligations`,
      ...classification.obligations.map(
        (o) =>
          `- **${o.articleRef} — ${o.title}** _(${o.appliesTo} · ${o.deadline})_\n  ${o.description}`
      ),
    ];

    const blob = new Blob([lines.join("\n")], {
      type: "text/markdown;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${workspaceName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}-ai-act-classification.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const tierStyle = classification
    ? TIER_STYLES[classification.risk_tier]
    : null;
  const TierIcon = tierStyle?.icon ?? ShieldCheck;

  return (
    <div className="space-y-6">
      {/* Header Control Bar */}
      <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <h2 className="font-serif text-xl font-medium tracking-tight text-[var(--ink-primary)]">
              {t.riskTitle}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
              {t.riskSubtitle}
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            {classification && (
              <button
                type="button"
                onClick={handleExportMarkdown}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--ink-primary)]"
              >
                <Download className="h-3.5 w-3.5" />
                {t.riskExportMdBtn}
              </button>
            )}
            <button
              type="button"
              onClick={handleAutoClassify}
              disabled={!hasDocuments || runningAuto || runningManual}
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--btn-bg)] px-4 py-2 text-xs font-medium text-[var(--btn-fg)] transition hover:bg-[var(--btn-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {runningAuto ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  {t.riskAutoRunning}
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5" />
                  {t.riskAutoBtn}
                </>
              )}
            </button>
          </div>
        </div>

        {!hasDocuments && !classification && (
          <p className="mt-3 rounded-md border border-[var(--border-soft)] bg-[var(--bg-subtle)] px-3 py-2 text-xs text-[var(--ink-secondary)]">
            {t.riskNoDocsHint}
          </p>
        )}

        {error && (
          <div className="mt-3 rounded-md border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-xs text-[var(--danger-text)]">
            {error}
          </div>
        )}
      </div>

      {/* Classification Result Card */}
      {classification && tierStyle && (
        <div
          className={`space-y-5 rounded-lg border bg-[var(--bg-surface)] p-5 ${tierStyle.border}`}
        >
          {/* Top Tier Banner */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-soft)] pb-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${tierStyle.badge}`}
                >
                  <TierIcon className="h-3.5 w-3.5" />
                  {formatRiskTierLabel(classification.risk_tier, locale)}
                </span>

                {classification.gpai_flag !== "none" && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-[var(--warn-border)] bg-[var(--warn-bg)] px-2 py-1 font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--warn-text)]">
                    {t.riskGpaiBadge}
                  </span>
                )}

                <span className="rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-[var(--ink-secondary)]">
                  {classification.mode === "auto_rag"
                    ? t.riskResultBadgeModeRag
                    : t.riskResultBadgeModeManual}
                </span>

                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--ink-muted)]">
                  {t.riskConfidenceLabel}: {classification.confidence}
                </span>
              </div>

              <h3 className="font-serif text-lg font-medium text-[var(--ink-primary)]">
                {classification.system_name}
              </h3>
              <p className="text-sm text-[var(--ink-body)]">
                {classification.summary}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowForm((prev) => !prev)}
              className="no-print inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] transition hover:border-[var(--ink-primary)]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {t.riskEditAnswersBtn}
            </button>
          </div>

          {/* 3 Legal Metadata KPI Cards */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-[var(--border-soft)] bg-[var(--bg-subtle)] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                <UserCheck className="h-3.5 w-3.5" />
                {t.riskRoleMetricLabel}
              </div>
              <p className="mt-1 text-sm font-medium text-[var(--ink-primary)]">
                {formatOperatorRoleLabel(classification.operator_role, locale)}
              </p>
            </div>

            <div className="rounded-md border border-[var(--border-soft)] bg-[var(--bg-subtle)] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                <CalendarClock className="h-3.5 w-3.5" />
                {t.riskDeadlineLabel}
              </div>
              <p className="mt-1 text-sm font-medium text-[var(--ink-primary)]">
                {classification.compliance_deadline}
              </p>
            </div>

            <div className="rounded-md border border-[var(--border-soft)] bg-[var(--bg-subtle)] p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                <Gavel className="h-3.5 w-3.5" />
                {t.riskPenaltyLabel}
              </div>
              <p className="mt-1 text-sm font-medium text-[var(--ink-primary)]">
                {classification.penalty_tier}
              </p>
            </div>
          </div>

          {/* Legal Rationale */}
          <div className="rounded-md border border-[var(--border-soft)] bg-[var(--bg-subtle)] p-4">
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              {t.riskRationaleTitle}
            </h4>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-body)]">
              {classification.rationale}
            </p>
          </div>

          {/* Triggered Statutory Provisions */}
          <div>
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              {t.riskTriggeredTitle} ({classification.triggered_provisions.length})
            </h4>
            {classification.triggered_provisions.length === 0 ? (
              <p className="mt-2 text-xs text-[var(--ink-secondary)]">
                {t.riskNoTriggers}
              </p>
            ) : (
              <div className="mt-2 space-y-2">
                {classification.triggered_provisions.map((prov, idx) => (
                  <div
                    key={`${prov.articleRef}-${idx}`}
                    className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-[var(--border-input)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--ink-primary)]">
                        {prov.articleRef}
                      </span>
                      <span className="text-xs font-semibold text-[var(--ink-primary)]">
                        {prov.title}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                      {prov.reason}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Applicable Obligations Checklist */}
          <div>
            <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              {t.riskObligationsTitle} ({classification.obligations.length})
            </h4>
            <div className="mt-2 space-y-2.5">
              {classification.obligations.map((ob, idx) => (
                <div
                  key={`${ob.articleRef}-${idx}`}
                  className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded border border-[var(--border-input)] bg-[var(--bg-surface)] px-2 py-0.5 font-mono text-[10px] font-medium text-[var(--ink-primary)]">
                        {ob.articleRef}
                      </span>
                      <span className="text-xs font-semibold text-[var(--ink-primary)]">
                        {ob.title}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-[10px] text-[var(--ink-muted)]">
                      <span className="rounded bg-[var(--bg-stone)] px-1.5 py-0.5">
                        {ob.appliesTo}
                      </span>
                      <span>·</span>
                      <span>{ob.deadline}</span>
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-body)]">
                    {ob.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Clickable RAG Citations */}
          {classification.citations && classification.citations.length > 0 && (
            <div className="no-print border-t border-[var(--border-soft)] pt-4">
              <h4 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                {t.riskCitationsTitle}
              </h4>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {classification.citations.map((cit) => (
                  <button
                    key={cit.refId}
                    type="button"
                    onClick={() => onInspectCitation(cit)}
                    className="inline-flex items-center gap-1 rounded border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1 text-[11px] text-[var(--ink-primary)] transition hover:border-[var(--ink-primary)] hover:bg-[var(--bg-stone)]"
                  >
                    {cit.kind === "regulation" ? (
                      <BookOpen className="h-3 w-3 text-[var(--ink-secondary)]" />
                    ) : (
                      <FileText className="h-3 w-3 text-[var(--ink-secondary)]" />
                    )}
                    <span className="font-mono font-semibold">[{cit.refId}]</span>
                    <span className="max-w-[180px] truncate">{cit.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Interactive Structured Screening Form */}
      {showForm && (
        <form
          onSubmit={handleManualSubmit}
          className="no-print space-y-6 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5"
        >
          {/* Section 1: System Profile & Role */}
          <div className="space-y-3">
            <h3 className="font-serif text-base font-medium text-[var(--ink-primary)]">
              {t.riskSystemProfileTitle}
            </h3>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  {t.riskSystemNameLabel}
                </label>
                <input
                  type="text"
                  value={answers.systemName}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      systemName: e.target.value,
                    }))
                  }
                  placeholder={t.riskSystemNamePlaceholder}
                  className="mt-1 w-full rounded-md border border-[var(--border-input)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-placeholder)] focus:border-[var(--ink-primary)] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                  {t.riskRoleLabel}
                </label>
                <div className="mt-1 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {OPERATOR_ROLES.map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() =>
                        setAnswers((prev) => ({ ...prev, operatorRole: role }))
                      }
                      className={`rounded-md border px-2 py-2 text-xs font-medium transition ${
                        answers.operatorRole === role
                          ? "border-[var(--ink-primary)] bg-[var(--btn-bg)] text-[var(--btn-fg)]"
                          : "border-[var(--border-input)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                      }`}
                    >
                      {formatOperatorRoleLabel(role, locale)}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)]">
                {t.riskSystemDescLabel}
              </label>
              <textarea
                rows={2}
                value={answers.systemDescription}
                onChange={(e) =>
                  setAnswers((prev) => ({
                    ...prev,
                    systemDescription: e.target.value,
                  }))
                }
                placeholder={t.riskSystemDescPlaceholder}
                className="mt-1 w-full rounded-md border border-[var(--border-input)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-placeholder)] focus:border-[var(--ink-primary)] focus:outline-none"
              />
            </div>
          </div>

          {/* Section 2: Art. 5 Prohibited Practices */}
          <div className="space-y-3 border-t border-[var(--border-soft)] pt-5">
            <div>
              <h3 className="font-serif text-base font-medium text-[var(--ink-primary)]">
                {t.riskProhibitedTitle}
              </h3>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                {t.riskProhibitedHint}
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {PROHIBITED_PRACTICES.map((item) => {
                const checked = answers.prohibitedPractices.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-3 transition ${
                      checked
                        ? "border-[var(--danger-border)] bg-[var(--danger-bg)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--border-input)]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          prohibitedPractices: toggleInArray(
                            prev.prohibitedPractices,
                            item.id
                          ),
                        }))
                      }
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-[var(--danger-text)]"
                    />
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] font-medium text-[var(--ink-muted)]">
                        {item.articleRef}
                      </span>
                      <p className="text-xs font-medium text-[var(--ink-primary)]">
                        {item.label[locale]}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-[var(--ink-secondary)]">
                        {item.description[locale]}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Section 3: High-Risk Screening (Art. 6, Annex I & III) */}
          <div className="space-y-3 border-t border-[var(--border-soft)] pt-5">
            <h3 className="font-serif text-base font-medium text-[var(--ink-primary)]">
              {t.riskHighRiskTitle}
            </h3>

            <label
              className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-3 transition ${
                answers.annexISafetyComponent
                  ? "border-[var(--warn-border)] bg-[var(--warn-bg)]"
                  : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--border-input)]"
              }`}
            >
              <input
                type="checkbox"
                checked={answers.annexISafetyComponent}
                onChange={(e) =>
                  setAnswers((prev) => ({
                    ...prev,
                    annexISafetyComponent: e.target.checked,
                  }))
                }
                className="mt-0.5 h-3.5 w-3.5 shrink-0"
              />
              <div>
                <span className="font-mono text-[10px] font-medium text-[var(--ink-muted)]">
                  EU AI Act Art. 6(1) & Annex I
                </span>
                <p className="text-xs font-medium text-[var(--ink-primary)]">
                  {t.riskAnnexILabel}
                </p>
              </div>
            </label>

            <div>
              <p className="mb-2 text-xs font-medium text-[var(--ink-secondary)]">
                {t.riskAnnexIIILabel}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {ANNEX_III_DOMAINS.map((item) => {
                  const checked = answers.annexIIIDomains.includes(item.id);
                  return (
                    <label
                      key={item.id}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-3 transition ${
                        checked
                          ? "border-[var(--warn-border)] bg-[var(--warn-bg)]"
                          : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--border-input)]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setAnswers((prev) => ({
                            ...prev,
                            annexIIIDomains: toggleInArray(
                              prev.annexIIIDomains,
                              item.id
                            ),
                          }))
                        }
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="font-mono text-[10px] font-medium text-[var(--ink-muted)]">
                          {item.articleRef}
                        </span>
                        <p className="text-xs font-medium text-[var(--ink-primary)]">
                          {item.label[locale]}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-[var(--ink-secondary)]">
                          {item.description[locale]}
                        </p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {answers.annexIIIDomains.length > 0 && (
              <div className="space-y-2 rounded-md border border-[var(--border-input)] bg-[var(--bg-canvas)] p-3.5">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  {t.riskDerogationTitle}
                </p>
                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[var(--ink-primary)]">
                  <input
                    type="checkbox"
                    checked={answers.art6DerogationClaimed}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        art6DerogationClaimed: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  />
                  <span>{t.riskDerogationLabel}</span>
                </label>
                <label className="flex cursor-pointer items-start gap-2.5 text-xs text-[var(--ink-primary)]">
                  <input
                    type="checkbox"
                    checked={answers.profilesNaturalPersons}
                    onChange={(e) =>
                      setAnswers((prev) => ({
                        ...prev,
                        profilesNaturalPersons: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-3.5 w-3.5 shrink-0"
                  />
                  <span>{t.riskProfilingLabel}</span>
                </label>
              </div>
            )}
          </div>

          {/* Section 4: Transparency (Art. 50) & GPAI (Ch. V) */}
          <div className="space-y-3 border-t border-[var(--border-soft)] pt-5">
            <h3 className="font-serif text-base font-medium text-[var(--ink-primary)]">
              {t.riskTransparencyTitle}
            </h3>

            <div className="grid gap-2 sm:grid-cols-2">
              {TRANSPARENCY_TRIGGERS.map((item) => {
                const checked = answers.transparencyTriggers.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-md border p-3 transition ${
                      checked
                        ? "border-[var(--ink-primary)] bg-[var(--bg-stone)]"
                        : "border-[var(--border-hairline)] bg-[var(--bg-subtle)] hover:border-[var(--border-input)]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setAnswers((prev) => ({
                          ...prev,
                          transparencyTriggers: toggleInArray(
                            prev.transparencyTriggers,
                            item.id
                          ),
                        }))
                      }
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="font-mono text-[10px] font-medium text-[var(--ink-muted)]">
                        {item.articleRef}
                      </span>
                      <p className="text-xs font-medium text-[var(--ink-primary)]">
                        {item.label[locale]}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>

            <div className="pt-1">
              <p className="mb-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                {t.riskGpaiLabel}
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                {(
                  [
                    { value: "none", label: t.riskGpaiNone },
                    { value: "gpai", label: t.riskGpaiStandard },
                    { value: "gpai_systemic", label: t.riskGpaiSystemic },
                  ] as { value: AiActGpaiFlag; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() =>
                      setAnswers((prev) => ({ ...prev, gpaiFlag: opt.value }))
                    }
                    className={`rounded-md border px-3 py-2 text-left text-xs font-medium transition ${
                      answers.gpaiFlag === opt.value
                        ? "border-[var(--ink-primary)] bg-[var(--btn-bg)] text-[var(--btn-fg)]"
                        : "border-[var(--border-input)] bg-[var(--bg-canvas)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Submit & Reset */}
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border-soft)] pt-4">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--ink-secondary)] transition hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.riskResetBtn}
            </button>
            <button
              type="submit"
              disabled={runningManual || runningAuto}
              className="inline-flex items-center gap-1.5 rounded-md bg-[var(--btn-bg)] px-4 py-2 text-xs font-medium text-[var(--btn-fg)] transition hover:bg-[var(--btn-hover)] disabled:opacity-50"
            >
              {runningManual ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5" />
              )}
              {t.riskSubmitBtn}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
