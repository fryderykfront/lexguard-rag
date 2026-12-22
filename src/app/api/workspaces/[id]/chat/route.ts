import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase";
import { answerGroundedQuestion, streamGroundedQuestion } from "@/lib/rag";
import { enforceRateLimit } from "@/lib/rate-limit";
import { enforceApiAccess } from "@/lib/auth";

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
    const authErr = await enforceApiAccess(req, { isMutation: true });
    if (authErr) return authErr;
    const rateErr = enforceRateLimit(req, "chat");
    if (rateErr) return rateErr;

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
    const chronologicalHistory = (historyRows ?? []).slice().reverse() as Array<{
      role: "user" | "assistant";
      content: string;
    }>;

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

    const wantsStream = req.headers
      .get("accept")
      ?.includes("text/event-stream");

    if (wantsStream) {
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          const sendEvent = (event: string, data: unknown) => {
            controller.enqueue(
              encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
            );
          };

          try {
            sendEvent("user", { userMessage: userMsg });

            const { answer, citations } = await streamGroundedQuestion(
              {
                workspaceId,
                question: parsed.data.question,
                frameworks,
                locale: parsed.data.locale,
                history: chronologicalHistory,
              },
              (delta) => {
                sendEvent("delta", { text: delta });
              }
            );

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

            if (assistantErr || !assistantMsg) {
              throw new Error(
                assistantErr?.message || "Failed to save assistant message"
              );
            }

            sendEvent("complete", {
              userMessage: userMsg,
              assistantMessage: assistantMsg,
            });
          } catch (err) {
            sendEvent("error", {
              error:
                err instanceof Error ? err.message : "Chat request failed",
            });
          } finally {
            controller.close();
          }
        },
      });

      return new Response(stream, {
        headers: {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-cache, no-transform",
          Connection: "keep-alive",
        },
      });
    }

    // 2. Non-streaming JSON fallback
    const { answer, citations } = await answerGroundedQuestion({
      workspaceId,
      question: parsed.data.question,
      frameworks,
      locale: parsed.data.locale,
      history: chronologicalHistory,
    });

    // 3. Persist assistant message with verified citations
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

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authErr = await enforceApiAccess(req, {
      isMutation: true,
      isDestructive: true,
    });
    if (authErr) return authErr;

    const { id: workspaceId } = await context.params;
    const supabase = getSupabaseAdmin();

    const { error } = await supabase
      .from("chat_messages")
      .delete()
      .eq("workspace_id", workspaceId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ cleared: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to clear chat" },
      { status: 500 }
    );
  }
}
