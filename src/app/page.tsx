"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileText,
  FolderPlus,
  Loader2,
  Scale,
  Trash2,
} from "lucide-react";
import type { Workspace } from "@/lib/types";
import type { FrameworkCode } from "@/lib/regulations-seed";

interface HealthStatus {
  supabaseConfigured: boolean;
  geminiConfigured: boolean;
  dbConnected: boolean;
  regulationChunksCount: number;
  dbError: string | null;
}

export default function DashboardPage() {
  const router = useRouter();
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [clientName, setClientName] = useState("");
  const [description, setDescription] = useState("");
  const [frameworks, setFrameworks] = useState<FrameworkCode[]>([
    "GDPR",
    "EU_AI_ACT",
  ]);

  useEffect(() => {
    async function load() {
      try {
        const healthRes = await fetch("/api/health");
        const healthData: HealthStatus = await healthRes.json();
        setHealth(healthData);

        if (healthData.dbConnected) {
          const wsRes = await fetch("/api/workspaces");
          const wsData = await wsRes.json();
          if (wsRes.ok) {
            setWorkspaces(wsData.workspaces ?? []);
          }
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load dashboard");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  function toggleFramework(fw: FrameworkCode) {
    setFrameworks((prev) => {
      if (prev.includes(fw)) {
        if (prev.length === 1) return prev; // Keep at least one
        return prev.filter((item) => item !== fw);
      }
      return [...prev, fw];
    });
  }

  async function handleCreateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !clientName.trim()) return;

    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          client_name: clientName.trim(),
          description: description.trim(),
          frameworks,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create workspace");
      }
      router.push(`/workspace/${data.workspace.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create workspace");
      setCreating(false);
    }
  }

  async function handleDeleteWorkspace(id: string) {
    if (!confirm("Delete this client workspace and all its indexed documents?"))
      return;
    try {
      const res = await fetch(`/api/workspaces/${id}`, { method: "DELETE" });
      if (res.ok) {
        setWorkspaces((prev) => prev.filter((w) => w.id !== id));
      }
    } catch {
      // ignore
    }
  }

  const ready =
    health?.supabaseConfigured &&
    health?.geminiConfigured &&
    health?.dbConnected &&
    (health?.regulationChunksCount ?? 0) > 0;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Top Navigation */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                LexGuard
              </h1>
              <p className="text-xs text-slate-500">
                EU GDPR &amp; EU AI Act Compliance RAG
              </p>
            </div>
          </div>

          {health && (
            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${
                ready
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              {ready ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Corpus Ready ({health.regulationChunksCount} articles indexed)
                </>
              ) : (
                <>
                  <AlertCircle className="h-3.5 w-3.5" />
                  Setup Required
                </>
              )}
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8 space-y-8">
        {/* Setup Checklist Banner (shown until env + schema + seed are complete) */}
        {health && !ready && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-amber-900">
              <AlertCircle className="h-4 w-4" />
              Complete 3-Step Environment Setup to Activate LexGuard
            </div>
            <ol className="list-decimal space-y-1.5 pl-5 text-xs text-amber-900/90">
              <li>
                <strong>Environment variables:</strong> Copy{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5">.env.example</code>{" "}
                to <code className="rounded bg-amber-100 px-1 py-0.5">.env.local</code>{" "}
                and set <code className="rounded bg-amber-100 px-1 py-0.5">GEMINI_API_KEY</code>,{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5">NEXT_PUBLIC_SUPABASE_URL</code>,
                and <code className="rounded bg-amber-100 px-1 py-0.5">SUPABASE_SERVICE_ROLE_KEY</code>.{" "}
                ({health.geminiConfigured ? "✓ Gemini" : "✗ Gemini"} ·{" "}
                {health.supabaseConfigured ? "✓ Supabase" : "✗ Supabase"})
              </li>
              <li>
                <strong>Database schema:</strong> Paste and run{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5">supabase/schema.sql</code>{" "}
                in your Supabase SQL Editor.{" "}
                ({health.dbConnected ? "✓ Connected" : `✗ ${health.dbError || "Not connected"}`})
              </li>
              <li>
                <strong>Seed regulatory corpus:</strong> Run{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5">npm run seed</code>{" "}
                to embed and index the EU GDPR &amp; EU AI Act articles.{" "}
                ({health.regulationChunksCount} chunks indexed)
              </li>
            </ol>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Create New Matter Workspace */}
          <div className="lg:col-span-1">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2 text-slate-900">
                <FolderPlus className="h-5 w-5" />
                <h2 className="text-base font-semibold">New Client Matter</h2>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Each workspace isolates client policies so documents never cross
                client boundaries.
              </p>

              <form onSubmit={handleCreateWorkspace} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Matter Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Privacy & AI Policy Audit"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Client Organization
                  </label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="e.g., NovaHire SaaS GmbH"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Matter Notes (optional)
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Series B diligence / EU launch review"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Regulatory Frameworks
                  </label>
                  <div className="mt-2 flex gap-2">
                    {(["GDPR", "EU_AI_ACT"] as const).map((fw) => {
                      const active = frameworks.includes(fw);
                      return (
                        <button
                          key={fw}
                          type="button"
                          onClick={() => toggleFramework(fw)}
                          className={`flex-1 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                            active
                              ? "border-slate-900 bg-slate-900 text-white"
                              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                          }`}
                        >
                          {fw === "EU_AI_ACT" ? "EU AI Act" : "EU GDPR"}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {error && (
                  <p className="rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={creating || !health?.dbConnected}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {creating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      Create Workspace
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Existing Workspaces */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Active Client Workspaces ({workspaces.length})
              </h2>
            </div>

            {loading ? (
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading workspaces...
              </div>
            ) : workspaces.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
                <Scale className="mx-auto h-10 w-10 text-slate-300" />
                <h3 className="mt-3 text-sm font-semibold text-slate-900">
                  No client matters yet
                </h3>
                <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
                  Create your first client workspace on the left to upload a
                  privacy or AI policy and run an EU GDPR &amp; AI Act gap audit.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {workspaces.map((ws) => (
                  <div
                    key={ws.id}
                    className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-400"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {ws.frameworks.map((fw) => (
                            <span
                              key={fw}
                              className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700"
                            >
                              {fw === "EU_AI_ACT" ? "EU AI Act" : "GDPR"}
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteWorkspace(ws.id)}
                          className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          title="Delete workspace"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <Link
                        href={`/workspace/${ws.id}`}
                        className="mt-3 block text-base font-semibold text-slate-900 group-hover:text-indigo-700"
                      >
                        {ws.name}
                      </Link>
                      <p className="text-xs font-medium text-slate-500">
                        {ws.client_name}
                      </p>
                      {ws.description && (
                        <p className="mt-2 line-clamp-2 text-xs text-slate-500">
                          {ws.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                        <FileText className="h-3.5 w-3.5" />
                        {ws.document_count ?? 0}{" "}
                        {ws.document_count === 1 ? "document" : "documents"}
                      </span>
                      <Link
                        href={`/workspace/${ws.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-900 hover:text-indigo-700"
                      >
                        Open Workbench
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
