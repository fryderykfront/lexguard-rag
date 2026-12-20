"use client";

import { useState } from "react";
import { BookOpen, FileText, Loader2, Scale, Send } from "lucide-react";
import type { ChatMessage, SourceCitation } from "@/lib/types";
import type { FrameworkCode } from "@/lib/regulations-seed";
import { useI18n } from "@/components/LanguageProvider";

interface ChatPanelProps {
  workspaceId: string;
  frameworks: FrameworkCode[];
  messages: ChatMessage[];
  onMessagesAdded: (userMsg: ChatMessage, assistantMsg: ChatMessage) => void;
  onInspectCitation: (citation: SourceCitation) => void;
}

export function ChatPanel({
  workspaceId,
  frameworks,
  messages,
  onMessagesAdded,
  onInspectCitation,
}: ChatPanelProps) {
  const { locale, t } = useI18n();
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submitQuestion(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setError(null);
    setLoading(true);
    setQuestion("");

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: trimmed, frameworks, locale }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to get answer");
      }
      onMessagesAdded(data.userMessage, data.assistantMessage);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
      setQuestion(trimmed);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-[calc(100vh-220px)] min-h-[540px] flex-col rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        {messages.length === 0 ? (
          <div className="mx-auto max-w-xl py-10 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-md bg-[var(--btn-bg)] text-[var(--btn-fg)]">
              <Scale className="h-4 w-4" />
            </div>
            <h3 className="mt-3.5 font-serif text-xl font-medium text-[var(--ink-primary)]">
              {t.chatTitle}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
              {t.chatSubtitle}
            </p>

            <div className="mt-6 grid gap-2 text-left">
              {t.starterQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => submitQuestion(q)}
                  className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-2.5 text-xs leading-relaxed text-[var(--ink-primary)] transition hover:border-[var(--ink-primary)] hover:bg-[var(--bg-surface)]"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${
                msg.role === "user" ? "justify-end" : "justify-start"
              }`}
            >
              <div
                className={`max-w-3xl rounded-lg px-4 py-3.5 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-[var(--btn-bg)] text-[var(--btn-fg)]"
                    : "border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--ink-primary)]"
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.content}</div>

                {/* Clickable Citation Chips */}
                {msg.role === "assistant" &&
                  Array.isArray(msg.citations) &&
                  msg.citations.length > 0 && (
                    <div className="mt-3.5 border-t border-[var(--border-hairline)] pt-3">
                      <p className="mb-2 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[var(--ink-muted)]">
                        {t.inspectSources}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.citations.map((cit) => (
                          <button
                            key={`${msg.id}-${cit.refId}`}
                            type="button"
                            onClick={() => onInspectCitation(cit)}
                            className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 text-[11px] font-medium transition ${
                              cit.kind === "regulation"
                                ? "border-[var(--border-input)] bg-[var(--bg-surface)] text-[var(--ink-primary)] hover:border-[var(--ink-primary)]"
                                : "border-[var(--ok-border)] bg-[var(--ok-bg)] text-[var(--ok-text)] hover:border-[var(--ok-text)]"
                            }`}
                          >
                            {cit.kind === "regulation" ? (
                              <BookOpen className="h-3 w-3" />
                            ) : (
                              <FileText className="h-3 w-3" />
                            )}
                            <span className="font-mono font-semibold">
                              [{cit.refId}]
                            </span>
                            <span className="max-w-[180px] truncate">
                              {cit.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="flex items-center gap-2 font-mono text-xs text-[var(--ink-muted)]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {t.retrievingClauses}
          </div>
        )}
      </div>

      {error && (
        <div className="mx-6 mb-2 rounded-md border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-xs text-[var(--danger-text)]">
          {error}
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuestion(question);
        }}
        className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={t.chatPlaceholder}
            className="flex-1 rounded-md border border-[var(--border-input)] bg-[var(--bg-surface)] px-3.5 py-2.5 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-placeholder)] focus:border-[var(--ink-primary)] focus:outline-none"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--btn-bg)] px-4 py-2.5 text-xs font-medium tracking-wide text-[var(--btn-fg)] transition hover:bg-[var(--btn-hover)] disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" />
            {t.askBtn}
          </button>
        </div>
      </form>
    </div>
  );
}
