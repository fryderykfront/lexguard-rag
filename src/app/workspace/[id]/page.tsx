"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ClipboardCheck,
  Loader2,
  MessageSquareText,
  Scale,
} from "lucide-react";
import type {
  AuditRun,
  ChatMessage,
  ClientDocument,
  SourceCitation,
  Workspace,
} from "@/lib/types";
import { DocumentUploader } from "@/components/DocumentUploader";
import { AuditReport } from "@/components/AuditReport";
import { ChatPanel } from "@/components/ChatPanel";
import { SourceDrawer } from "@/components/SourceDrawer";

export default function WorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [documents, setDocuments] = useState<ClientDocument[]>([]);
  const [latestAudit, setLatestAudit] = useState<AuditRun | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activeTab, setActiveTab] = useState<"audit" | "chat">("audit");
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
      <div className="flex min-h-screen items-center justify-center gap-2 bg-slate-50 text-sm text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading legal workbench...
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <div className="mx-auto max-w-lg px-6 py-20 text-center">
        <p className="text-sm font-medium text-rose-700">
          {error || "Workspace not found"}
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-3.5">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 hover:text-slate-900"
              title="Back to workspaces"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Scale className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold text-slate-900">
                  {workspace.name}
                </h1>
                {workspace.frameworks.map((fw) => (
                  <span
                    key={fw}
                    className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700"
                  >
                    {fw === "EU_AI_ACT" ? "EU AI Act" : "GDPR"}
                  </span>
                ))}
              </div>
              <p className="text-xs text-slate-500">{workspace.client_name}</p>
            </div>
          </div>

          {/* View Switcher */}
          <div className="flex rounded-lg border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab("audit")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === "audit"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              Compliance Audit
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("chat")}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === "chat"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <MessageSquareText className="h-3.5 w-3.5" />
              Grounded Q&amp;A ({messages.length})
            </button>
          </div>
        </div>
      </header>

      {/* Main Grid */}
      <main className="mx-auto grid max-w-7xl gap-6 px-6 py-6 lg:grid-cols-12">
        {/* Left Sidebar: Client Policy Ingestion */}
        <aside className="no-print lg:col-span-3">
          <div className="sticky top-6 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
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

        {/* Right Main Panel: Audit or Grounded Q&A */}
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
