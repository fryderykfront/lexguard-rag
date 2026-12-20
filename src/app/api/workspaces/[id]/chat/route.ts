import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase";
import { answerGroundedQuestion } from "@/lib/rag";

export const maxDuration = 60;

const chatRequestSchema = z.object({
  question: z.string().min(2).max(2000),
  frameworks: z.array(z.enum(["GDPR", "EU_AI_ACT"])).min(1).optional(),
  locale: z.enum(["en", "pl"]).optional().default("en"),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: workspaceId } = await context.params;
    const body = await req.json();
    const parsed = chatRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid question", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const [{ data: ws, error: wsErr }, { data: historyRows }] =
      await Promise.all([
        supabase
          .from("workspaces")
          .select("frameworks")
          .eq("id", workspaceId)
          .single(),
        supabase
          .from("chat_messages")
          .select("role, content")
          .eq("workspace_id", workspaceId)
          .order("created_at", { ascending: false })
          .limit(12),
      ]);

    if (wsErr || !ws) {
      return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }

    const frameworks = parsed.data.frameworks ?? ws.frameworks;

    // 1. Persist user message
    const { data: userMsg, error: userErr } = await supabase
      .from("chat_messages")
      .insert({
        workspace_id: workspaceId,
        role: "user",
        content: parsed.data.question,
        citations: [],
      })
      .select("*")
      .single();

    if (userErr) {
      return NextResponse.json({ error: userErr.message }, { status: 500 });
    }

    // 2. Generate grounded answer (reverse descending rows back to chronological order)
    const { answer, citations } = await answerGroundedQuestion({
      workspaceId,
      question: parsed.data.question,
      frameworks,
      locale: parsed.data.locale,
      history: (historyRows ?? []).slice().reverse() as Array<{
        role: "user" | "assistant";
        content: string;
      }>,
    });

    // 3. Persist assistant message with citations
    const { data: assistantMsg, error: assistantErr } = await supabase
      .from("chat_messages")
      .insert({
        workspace_id: workspaceId,
        role: "assistant",
        content: answer,
        citations,
      })
      .select("*")
      .single();

    if (assistantErr) {
      return NextResponse.json(
        { error: assistantErr.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      userMessage: userMsg,
      assistantMessage: assistantMsg,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Chat request failed" },
      { status: 500 }
    );
  }
}
