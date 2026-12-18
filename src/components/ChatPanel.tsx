"use client";

import { useState } from "react";
import { BookOpen, FileText, Loader2, Scale, Send } from "lucide-react";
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
    <div className="flex h-[calc(100vh-220px)] min-h-[540px] flex-col rounded-lg border border-[#E4E1D8] bg-[#FFFFFF]">
      {/* Message List */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        {messages.length === 0 ? (
          <div className="mx-auto max-w-xl py-10 text-center">
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-md bg-[#141413] text-[#F7F6F2]">
              <Scale className="h-4 w-4" />
            </div>
            <h3 className="mt-3.5 font-serif text-xl font-medium text-[#141413]">
              Grounded Legal Q&amp;A
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#5E5C56]">
              Every answer retrieves from both the EU GDPR / AI Act corpus and
              this matter&apos;s uploaded client policies, with clickable
              verbatim citations.
            </p>

            <div className="mt-6 grid gap-2 text-left">
              {STARTER_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => submitQuestion(q)}
                  className="rounded-md border border-[#E4E1D8] bg-[#FAF9F6] px-4 py-2.5 text-xs leading-relaxed text-[#141413] transition hover:border-[#141413] hover:bg-[#FFFFFF]"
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
                    ? "bg-[#141413] text-[#F7F6F2]"
                    : "border border-[#E4E1D8] bg-[#FAF9F6] text-[#141413]"
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.content}</div>

                {/* Clickable Citation Chips */}
                {msg.role === "assistant" &&
                  Array.isArray(msg.citations) &&
                  msg.citations.length > 0 && (
                    <div className="mt-3.5 border-t border-[#E4E1D8] pt-3">
                      <p className="mb-2 font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-[#7A776F]">
                        Inspect Verbatim Sources
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.citations.map((cit) => (
                          <button
                            key={`${msg.id}-${cit.refId}`}
                            type="button"
                            onClick={() => onInspectCitation(cit)}
                            className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 text-[11px] font-medium transition ${
                              cit.kind === "regulation"
                                ? "border-[#D8D4CA] bg-[#FFFFFF] text-[#141413] hover:border-[#141413]"
                                : "border-[#C9D8CE] bg-[#F1F6F3] text-[#264E3B] hover:border-[#264E3B]"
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
          <div className="flex items-center gap-2 font-mono text-xs text-[#7A776F]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Retrieving statutory &amp; client policy clauses...
          </div>
        )}
      </div>

      {error && (
        <div className="mx-6 mb-2 rounded-md border border-[#E5C5C5] bg-[#FAF1F1] px-3 py-2 text-xs text-[#8C2D2D]">
          {error}
        </div>
      )}

      {/* Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitQuestion(question);
        }}
        className="border-t border-[#E4E1D8] bg-[#FAF9F6] p-3.5"
      >
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a compliance question grounded in GDPR, EU AI Act, and uploaded client policies..."
            className="flex-1 rounded-md border border-[#D8D4CA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#141413] placeholder:text-[#9B978E] focus:border-[#141413] focus:outline-none"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#141413] px-4 py-2.5 text-xs font-medium tracking-wide text-[#F7F6F2] transition hover:bg-[#2A2A28] disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" />
            Ask
          </button>
        </div>
      </form>
    </div>
  );
}
