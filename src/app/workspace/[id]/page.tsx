"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ClipboardCheck,
  Loader2,
  MessageSquareText,
  Scale,
  ShieldAlert,
} from "lucide-react";
import type {
  AuditRun,
  ChatMessage,
  ClientDocument,
  RiskClassificationResult,
  SourceCitation,
  Workspace,
} from "@/lib/types";
import { DocumentUploader } from "@/components/DocumentUploader";
import { AuditReport } from "@/components/AuditReport";
import { ChatPanel } from "@/components/ChatPanel";
import { RiskClassifier } from "@/components/RiskClassifier";
import { SourceDrawer } from "@/components/SourceDrawer";
import { LanguageSwitcher, useI18n } from "@/components/LanguageProvider";
import { ThemeToggle } from "@/components/ThemeProvider";

export default function WorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { t } = useI18n();

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [documents, setDocuments] = useState<ClientDocument[]>([]);
  const [latestAudit, setLatestAudit] = useState<AuditRun | null>(null);
  const [latestClassification, setLatestClassification] =
    useState<RiskClassificationResult | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeTab, setActiveTab] = useState<"audit" | "risk" | "chat">("audit");
  const [inspectedCitation, setInspectedCitation] =
    useState<SourceCitation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadWorkspace() {
      try {
        const res = await fetch(`/api/workspaces/${id}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Workspace not found");
        }
        setWorkspace(data.workspace);
        setDocuments(data.documents ?? []);
        setLatestAudit(data.latestAudit ?? null);
        if (data.latestClassification) {
          setLatestClassification(data.latestClassification);
        } else {
          try {
            const cached = localStorage.getItem(`lexguard_risk_${id}`);
            if (cached) {
              setLatestClassification(JSON.parse(cached));
            }
          } catch {
            // ignore localStorage read errors
          }
        }
        setMessages(data.messages ?? []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load workspace");
      } finally {
        setLoading(false);
      }
    }
    loadWorkspace();
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 bg-[var(--bg-canvas)] text-sm text-[var(--ink-secondary)]">
        <Loader2 className="h-4 w-4 animate-spin" />
        {t.loadingWorkbench}
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <div className="mx-auto max-w-lg px-6 py-20 text-center">
        <p className="text-sm font-medium text-[var(--danger-text)]">
          {error || t.workspaceNotFound}
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink-primary)] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> {t.backToMatters}
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--ink-primary)] transition-colors">
      {/* Editorial Workbench Header */}
      <header className="no-print border-b border-[var(--border-hairline)] bg-[var(--bg-header)] backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-2 text-[var(--ink-secondary)] transition hover:border-[var(--ink-primary)] hover:text-[var(--ink-primary)]"
              title={t.backToWorkspacesTitle}
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--btn-bg)] text-[var(--btn-fg)]">
              <Scale className="h-4 w-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-serif text-lg font-medium tracking-tight text-[var(--ink-primary)]">
                  {workspace.name}
                </h1>
                {workspace.frameworks.map((fw) => (
                  <span
                    key={fw}
                    className="rounded border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[var(--ink-secondary)]"
                  >
                    {fw === "EU_AI_ACT"
                      ? t.frameworkAiAct
                      : t.frameworkGdprShort}
                  </span>
                ))}
              </div>
              <p className="text-xs text-[var(--ink-muted)]">
                {workspace.client_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Segmented View Switcher */}
            <div className="flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-stone)] p-1">
              <button
                type="button"
                onClick={() => setActiveTab("audit")}
                className={`inline-flex items-center gap-1.5 rounded px-3.5 py-1.5 text-xs font-medium transition ${
                  activeTab === "audit"
                    ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-2xs"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                {t.tabAudit}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("risk")}
                className={`inline-flex items-center gap-1.5 rounded px-3.5 py-1.5 text-xs font-medium transition ${
                  activeTab === "risk"
                    ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-2xs"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <ShieldAlert className="h-3.5 w-3.5" />
                {t.tabRisk}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("chat")}
                className={`inline-flex items-center gap-1.5 rounded px-3.5 py-1.5 text-xs font-medium transition ${
                  activeTab === "chat"
                    ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-2xs"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                <MessageSquareText className="h-3.5 w-3.5" />
                {t.tabChat} ({messages.length})
              </button>
            </div>
            <LanguageSwitcher />
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="mx-auto grid max-w-7xl gap-6 px-6 py-6 lg:grid-cols-12">
        {/* Left Sidebar: Client Policy Ingestion */}
        <aside className="no-print lg:col-span-3">
          <div className="sticky top-6 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-4">
            <DocumentUploader
              workspaceId={workspace.id}
              documents={documents}
              onUploaded={(doc) => setDocuments((prev) => [doc, ...prev])}
              onDeleted={(docId) =>
                setDocuments((prev) => prev.filter((d) => d.id !== docId))
              }
            />
          </div>
        </aside>

        {/* Right Main Panel: Audit, AI Risk Classifier, or Grounded Q&A */}
        <section className="lg:col-span-9">
          {activeTab === "audit" ? (
            <AuditReport
              workspaceId={workspace.id}
              workspaceName={workspace.name}
              clientName={workspace.client_name}
              frameworks={workspace.frameworks}
              hasDocuments={documents.length > 0}
              auditRun={latestAudit}
              onAuditComplete={(run) => setLatestAudit(run)}
            />
          ) : activeTab === "risk" ? (
            <RiskClassifier
              workspaceId={workspace.id}
              workspaceName={workspace.name}
              clientName={workspace.client_name}
              hasDocuments={documents.length > 0}
              classification={latestClassification}
              onClassificationChange={(result) => {
                setLatestClassification(result);
                try {
                  localStorage.setItem(
                    `lexguard_risk_${workspace.id}`,
                    JSON.stringify(result)
                  );
                } catch {
                  // ignore localStorage write errors
                }
              }}
              onInspectCitation={(cit) => setInspectedCitation(cit)}
            />
          ) : (
            <ChatPanel
              workspaceId={workspace.id}
              frameworks={workspace.frameworks}
              messages={messages}
              onMessagesAdded={(uMsg, aMsg) =>
                setMessages((prev) => [...prev, uMsg, aMsg])
              }
              onInspectCitation={(cit) => setInspectedCitation(cit)}
            />
          )}
        </section>
      </main>

      {/* Verbatim Source Drawer */}
      <SourceDrawer
        citation={inspectedCitation}
        onClose={() => setInspectedCitation(null)}
      />
    </div>
  );
}
