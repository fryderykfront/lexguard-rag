"use client";

import { useState } from "react";
import { BookOpen, FileText, Loader2, Send, Scale } from "lucide-react";
import type { ChatMessage, SourceCitation } from "@/lib/types";
import type { FrameworkCode } from "@/lib/regulations-seed";

interface ChatPanelProps {
  workspaceId: string;
  frameworks: FrameworkCode[];
  messages: ChatMessage[];
  onMessagesAdded: (userMsg: ChatMessage, assistantMsg: ChatMessage) => void;
  onInspectCitation: (citation: SourceCitation) => void;
}

const STARTER_QUESTIONS = [
  "Does this client policy violate any prohibited practices under EU AI Act Art. 5?",
  "Evaluate the automated candidate screening clause under GDPR Art. 22 and AI Act Art. 14.",
  "What is missing from the international data transfers and retention sections under GDPR?",
  "Draft a compliant GDPR Art. 13 & AI Act Art. 50 transparency disclosure for this client.",
];

export function ChatPanel({
  workspaceId,
  frameworks,
  messages,
  onMessagesAdded,
  onInspectCitation,
}: ChatPanelProps) {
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
        body: JSON.stringify({ question: trimmed, frameworks }),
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
    <div className="flex h-[calc(100vh-220px)] min-h-[540px] flex-col rounded-xl border border-slate-200 bg-white">
      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {messages.length === 0 ? (
          <div className="mx-auto max-w-xl py-8 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Scale className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-base font-semibold text-slate-900">
              Grounded Legal Q&amp;A
            </h3>
            <p className="mt-1 text-xs text-slate-500">
              Every answer retrieves from both the EU GDPR / AI Act corpus and
              this workspace&apos;s uploaded client policies, with clickable
              verbatim citations.
            </p>

            <div className="mt-6 grid gap-2 text-left">
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => submitQuestion(q)}
                  className="rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-xs text-slate-700 transition hover:border-slate-400 hover:bg-white"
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
                className={`max-w-3xl rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === "user"
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-slate-50/70 text-slate-800"
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.content}</div>

                {/* Clickable Citation Chips */}
                {msg.role === "assistant" &&
                  Array.isArray(msg.citations) &&
                  msg.citations.length > 0 && (
                    <div className="mt-3 border-t border-slate-200/80 pt-3">
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Inspect Verbatim Sources
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.citations.map((cit) => (
                          <button
                            key={`${msg.id}-${cit.refId}`}
                            type="button"
                            onClick={() => onInspectCitation(cit)}
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                              cit.kind === "regulation"
                                ? "border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100"
                                : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                            }`}
                          >
                            {cit.kind === "regulation" ? (
                              <BookOpen className="h-3 w-3" />
                            ) : (
                              <FileText className="h-3 w-3" />
                            )}
                            <span className="font-mono font-bold">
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
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Retrieving statutory &amp; client policy clauses...
          </div>
        )}
      </div>

      {error && (
        <div className="mx-5 mb-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuestion(question);
        }}
        className="border-t border-slate-200 p-3"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a compliance question grounded in GDPR, EU AI Act, and uploaded client policies..."
            className="flex-1 rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            <Send className="h-4 w-4" />
            Ask
          </button>
        </div>
      </form>
    </div>
  );
}
