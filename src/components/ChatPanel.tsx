"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, FileText, Loader2, Scale, Send, Trash2 } from "lucide-react";
import type { ChatMessage, SourceCitation } from "@/lib/types";
import type { FrameworkCode } from "@/lib/regulations-seed";
import { useI18n } from "@/components/LanguageProvider";
import { MarkdownWithCitations } from "@/components/MarkdownWithCitations";

interface ChatPanelProps {
  workspaceId: string;
  frameworks: FrameworkCode[];
  messages: ChatMessage[];
  onMessagesAdded: (userMsg: ChatMessage, assistantMsg: ChatMessage) => void;
  onMessagesCleared?: () => void;
  onInspectCitation: (citation: SourceCitation) => void;
}

export function ChatPanel({
  workspaceId,
  frameworks,
  messages,
  onMessagesAdded,
  onMessagesCleared,
  onInspectCitation,
}: ChatPanelProps) {
  const { locale, t } = useI18n();
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [streamingUserText, setStreamingUserText] = useState<string | null>(null);
  const [streamingAssistantText, setStreamingAssistantText] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  // Auto-scroll to latest message or streaming chunk
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, streamingAssistantText, loading]);

  // Scope-aware placeholder so an AI-Act-only workspace doesn't promise GDPR answers
  const scopedPlaceholder =
    frameworks.length === 1 && frameworks[0] === "EU_AI_ACT"
      ? locale === "pl"
        ? "Zapytaj o Akt o AI (np. Art. 5, Art. 14, Załącznik III) w odniesieniu do dokumentów klienta..."
        : "Ask about EU AI Act obligations (e.g., Art. 5, Art. 14, Annex III) against client documents..."
      : frameworks.length === 1 && frameworks[0] === "GDPR"
        ? locale === "pl"
          ? "Zapytaj o RODO (np. Art. 6, Art. 22, Art. 28) w odniesieniu do dokumentów klienta..."
          : "Ask about GDPR compliance (e.g., Art. 6, Art. 22, Art. 28) against client documents..."
        : t.chatPlaceholder;

  async function handleClearChat() {
    if (clearing || loading || messages.length === 0) return;
    setClearing(true);
    setError(null);
    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/chat`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to clear chat");
      }
      onMessagesCleared?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to clear chat");
    } finally {
      setClearing(false);
    }
  }

  async function submitQuestion(text: string) {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    setError(null);
    setLoading(true);
    setQuestion("");
    setStreamingUserText(trimmed);
    setStreamingAssistantText("");

    try {
      const res = await fetch(`/api/workspaces/${workspaceId}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({ question: trimmed, frameworks, locale }),
      });

      const contentType = res.headers.get("content-type") || "";

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to get answer");
      }

      if (contentType.includes("text/event-stream") && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let completed = false;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const parts = buffer.split("\n\n");
          buffer = parts.pop() || "";

          for (const part of parts) {
            const eventLine = part.match(/^event:\s*(.+)$/m)?.[1]?.trim();
            const dataLine = part.match(/^data:\s*(.+)$/m)?.[1]?.trim();
            if (!eventLine || !dataLine) continue;

            const payload = JSON.parse(dataLine);
            if (eventLine === "delta" && typeof payload.text === "string") {
              setStreamingAssistantText((prev) => prev + payload.text);
            } else if (eventLine === "complete") {
              completed = true;
              onMessagesAdded(payload.userMessage, payload.assistantMessage);
            } else if (eventLine === "error") {
              throw new Error(payload.error || "Streaming answer failed");
            }
          }
        }

        if (!completed) {
          throw new Error("Stream ended before completion");
        }
      } else {
        const data = await res.json();
        onMessagesAdded(data.userMessage, data.assistantMessage);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
      setQuestion(trimmed);
    } finally {
      setLoading(false);
      setStreamingUserText(null);
      setStreamingAssistantText("");
    }
  }

  return (
    <div className="flex h-[calc(100vh-240px)] min-h-[540px] flex-col rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      {/* Top Utility Bar */}
      {messages.length > 0 && (
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-5 py-2">
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--ink-muted)]">
            {frameworks.join(" · ")}
          </span>
          <button
            type="button"
            onClick={handleClearChat}
            disabled={clearing || loading}
            className="inline-flex items-center gap-1.5 rounded px-2 py-1 text-[11px] font-medium text-[var(--ink-muted)] transition hover:bg-[var(--danger-bg)] hover:text-[var(--danger-text)] disabled:opacity-40"
          >
            {clearing ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Trash2 className="h-3 w-3" />
            )}
            {locale === "pl" ? "Wyczyść czat" : "Clear chat"}
          </button>
        </div>
      )}

      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        {messages.length === 0 && !streamingUserText ? (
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
          <>
            {messages.map((msg) => (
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
                  {msg.role === "assistant" ? (
                    <MarkdownWithCitations
                      content={msg.content}
                      citations={Array.isArray(msg.citations) ? msg.citations : []}
                      onInspectCitation={onInspectCitation}
                    />
                  ) : (
                    <div className="whitespace-pre-wrap">{msg.content}</div>
                  )}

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
            ))}

            {/* Optimistic Streaming Turn */}
            {streamingUserText && (
              <div className="flex justify-end">
                <div className="max-w-3xl rounded-lg bg-[var(--btn-bg)] px-4 py-3.5 text-sm leading-relaxed text-[var(--btn-fg)]">
                  <div className="whitespace-pre-wrap">{streamingUserText}</div>
                </div>
              </div>
            )}

            {streamingAssistantText && (
              <div className="flex justify-start">
                <div className="max-w-3xl rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-4 py-3.5 text-sm leading-relaxed text-[var(--ink-primary)]">
                  <MarkdownWithCitations content={streamingAssistantText} />
                </div>
              </div>
            )}
          </>
        )}

        {loading && !streamingAssistantText && (
          <div className="flex items-center gap-2 font-mono text-xs text-[var(--ink-muted)]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {t.retrievingClauses}
          </div>
        )}
        <div ref={bottomRef} />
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
            placeholder={scopedPlaceholder}
            aria-label={scopedPlaceholder}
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
