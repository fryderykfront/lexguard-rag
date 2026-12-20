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
import { LanguageSwitcher, useI18n } from "@/components/LanguageProvider";

interface HealthStatus {
  supabaseConfigured: boolean;
  geminiConfigured: boolean;
  dbConnected: boolean;
  regulationChunksCount: number;
  dbError: string | null;
}

export default function DashboardPage() {
  const router = useRouter();
  const { t } = useI18n();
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
        if (prev.length === 1) return prev;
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
    if (!confirm(t.deleteWorkspaceConfirm)) return;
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
    <div className="min-h-screen bg-[#F7F6F2] text-[#141413]">
      {/* Editorial Top Masthead */}
      <header className="border-b border-[#E4E1D8] bg-[#FFFFFF]/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#141413] text-[#F7F6F2]">
              <Scale className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-baseline gap-2.5">
                <h1 className="font-serif text-xl font-medium tracking-tight text-[#141413]">
                  LexGuard
                </h1>
                <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-[#7A776F] sm:inline">
                  {t.brandSubtitle}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {health && (
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-medium ${
                  ready
                    ? "border-[#C9D8CE] bg-[#F1F6F3] text-[#264E3B]"
                    : "border-[#E3D2B4] bg-[#FAF4E8] text-[#7C5217]"
                }`}
              >
                {ready ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span className="font-mono">
                      {t.corpusReady} · {health.regulationChunksCount}{" "}
                      {t.articlesUnit}
                    </span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-3.5 w-3.5" />
                    {t.setupRequired}
                  </>
                )}
              </div>
            )}
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10 space-y-10">
        {/* Quiet Editorial Hero */}
        <section className="border-b border-[#E4E1D8] pb-8">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#7A776F]">
            {t.heroEyebrow}
          </p>
          <h2 className="mt-2 max-w-2xl font-serif text-3xl font-normal tracking-tight text-[#141413] sm:text-4xl">
            {t.heroTitle}
          </h2>
          <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-[#5E5C56]">
            {t.heroSubtitle}
          </p>
        </section>

        {/* Setup Checklist Banner */}
        {health && !ready && (
          <div className="rounded-lg border border-[#E3D2B4] bg-[#FAF4E8] p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium text-[#6B4612]">
              <AlertCircle className="h-4 w-4" />
              {t.setupBannerTitle}
            </div>
            <ol className="list-decimal space-y-1.5 pl-5 text-xs text-[#6B4612]/90">
              <li>
                <strong>{t.setupStep1Label}</strong>{" "}
                <code className="rounded bg-[#EFE5D1] px-1 py-0.5 font-mono">
                  .env.local
                </code>{" "}
                ({health.geminiConfigured ? "✓ Gemini" : "✗ Gemini"} ·{" "}
                {health.supabaseConfigured ? "✓ Supabase" : "✗ Supabase"})
              </li>
              <li>
                <strong>{t.setupStep2Label}</strong>{" "}
                <code className="rounded bg-[#EFE5D1] px-1 py-0.5 font-mono">
                  supabase/schema.sql
                </code>{" "}
                (
                {health.dbConnected
                  ? `✓ ${t.setupConnected}`
                  : `✗ ${health.dbError || t.setupNotConnected}`}
                )
              </li>
              <li>
                <strong>{t.setupStep3Label}</strong>{" "}
                <code className="rounded bg-[#EFE5D1] px-1 py-0.5 font-mono">
                  npm run seed
                </code>{" "}
                ({health.regulationChunksCount} {t.setupChunksIndexed})
              </li>
            </ol>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Create New Matter Workspace */}
          <div className="lg:col-span-4">
            <div className="rounded-lg border border-[#E4E1D8] bg-[#FFFFFF] p-6">
              <div className="flex items-center gap-2 text-[#141413]">
                <FolderPlus className="h-4 w-4 text-[#5E5C56]" />
                <h3 className="font-serif text-lg font-medium">
                  {t.newMatterTitle}
                </h3>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#5E5C56]">
                {t.newMatterSubtitle}
              </p>

              <form onSubmit={handleCreateWorkspace} className="mt-5 space-y-4">
                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-wider text-[#5E5C56]">
                    {t.matterNameLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={t.matterNamePlaceholder}
                    className="mt-1.5 w-full rounded-md border border-[#D8D4CA] bg-[#FAF9F6] px-3 py-2 text-sm text-[#141413] placeholder:text-[#9B978E] focus:border-[#141413] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-wider text-[#5E5C56]">
                    {t.clientOrgLabel}
                  </label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder={t.clientOrgPlaceholder}
                    className="mt-1.5 w-full rounded-md border border-[#D8D4CA] bg-[#FAF9F6] px-3 py-2 text-sm text-[#141413] placeholder:text-[#9B978E] focus:border-[#141413] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-wider text-[#5E5C56]">
                    {t.matterNotesLabel}
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder={t.matterNotesPlaceholder}
                    className="mt-1.5 w-full rounded-md border border-[#D8D4CA] bg-[#FAF9F6] px-3 py-2 text-sm text-[#141413] placeholder:text-[#9B978E] focus:border-[#141413] focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-wider text-[#5E5C56]">
                    {t.frameworksLabel}
                  </label>
                  <div className="mt-2 flex gap-2">
                    {(["GDPR", "EU_AI_ACT"] as const).map((fw) => {
                      const active = frameworks.includes(fw);
                      return (
                        <button
                          key={fw}
                          type="button"
                          onClick={() => toggleFramework(fw)}
                          className={`flex-1 rounded-md border px-3 py-2 text-xs font-medium transition ${
                            active
                              ? "border-[#141413] bg-[#141413] text-[#F7F6F2]"
                              : "border-[#D8D4CA] bg-[#FAF9F6] text-[#5E5C56] hover:border-[#141413] hover:text-[#141413]"
                          }`}
                        >
                          {fw === "EU_AI_ACT"
                            ? t.frameworkAiAct
                            : t.frameworkGdpr}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {error && (
                  <p className="rounded-md border border-[#E5C5C5] bg-[#FAF1F1] p-2.5 text-xs text-[#8C2D2D]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={creating || !health?.dbConnected}
                  className="flex w-full items-center justify-center gap-2 rounded-md bg-[#141413] px-4 py-2.5 text-xs font-medium tracking-wide text-[#F7F6F2] transition hover:bg-[#2A2A28] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {creating ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      {t.createWorkspaceBtn}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* Existing Workspaces */}
          <div className="lg:col-span-8 space-y-4">
            <div className="flex items-baseline justify-between border-b border-[#E4E1D8] pb-2.5">
              <h3 className="font-serif text-lg font-medium text-[#141413]">
                {t.activeMattersTitle}
              </h3>
              <span className="font-mono text-xs text-[#7A776F]">
                {workspaces.length}{" "}
                {workspaces.length === 1
                  ? t.workspaceSingular
                  : t.workspacePlural}
              </span>
            </div>

            {loading ? (
              <div className="flex items-center gap-2 rounded-lg border border-[#E4E1D8] bg-[#FFFFFF] p-8 text-sm text-[#5E5C56]">
                <Loader2 className="h-4 w-4 animate-spin" />
                {t.loadingMatters}
              </div>
            ) : workspaces.length === 0 ? (
              <div className="rounded-lg border border-[#E4E1D8] bg-[#FFFFFF] p-12 text-center">
                <Scale className="mx-auto h-9 w-9 text-[#C4C0B6]" />
                <h4 className="mt-3 font-serif text-base font-medium text-[#141413]">
                  {t.noMattersTitle}
                </h4>
                <p className="mx-auto mt-1.5 max-w-sm text-xs leading-relaxed text-[#5E5C56]">
                  {t.noMattersSubtitle}
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {workspaces.map((ws) => (
                  <div
                    key={ws.id}
                    className="group flex flex-col justify-between rounded-lg border border-[#E4E1D8] bg-[#FFFFFF] p-5 transition hover:border-[#141413]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap gap-1.5">
                          {ws.frameworks.map((fw) => (
                            <span
                              key={fw}
                              className="rounded border border-[#E4E1D8] bg-[#F7F6F2] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#5E5C56]"
                            >
                              {fw === "EU_AI_ACT"
                                ? t.frameworkAiAct
                                : t.frameworkGdprShort}
                            </span>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteWorkspace(ws.id)}
                          className="rounded p-1 text-[#9B978E] transition hover:bg-[#FAF1F1] hover:text-[#8C2D2D]"
                          title={t.deleteWorkspaceTitle}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <Link
                        href={`/workspace/${ws.id}`}
                        className="mt-3.5 block font-serif text-lg font-medium leading-snug text-[#141413] group-hover:underline group-hover:decoration-[#9B978E] group-hover:underline-offset-4"
                      >
                        {ws.name}
                      </Link>
                      <p className="mt-0.5 text-xs font-medium text-[#5E5C56]">
                        {ws.client_name}
                      </p>
                      {ws.description && (
                        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#7A776F]">
                          {ws.description}
                        </p>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-[#EFECE6] pt-3">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#7A776F]">
                        <FileText className="h-3.5 w-3.5" />
                        {ws.document_count ?? 0}{" "}
                        {ws.document_count === 1 ? t.docSingular : t.docPlural}
                      </span>
                      <Link
                        href={`/workspace/${ws.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#141413] transition group-hover:translate-x-0.5"
                      >
                        {t.openWorkbench}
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
