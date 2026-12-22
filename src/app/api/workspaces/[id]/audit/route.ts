import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase";
import { runComplianceAudit } from "@/lib/rag";
import { enforceRateLimit } from "@/lib/rate-limit";
import { enforceApiAccess } from "@/lib/auth";

export const maxDuration = 60;

const runAuditSchema = z.object({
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
    const rateErr = enforceRateLimit(req, "audit");
    if (rateErr) return rateErr;

    const { id: workspaceId } = await context.params;
    const body = await req.json().catch(() => ({}));
    const parsed = runAuditSchema.safeParse(body);

    const supabase = getSupabaseAdmin();
    const { data: ws, error: wsErr } = await supabase
      .from("workspaces")
      .select("frameworks")
      .eq("id", workspaceId)
      .single();

    if (wsErr || !ws) {
      return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }

    const { count: docCount } = await supabase
      .from("client_documents")
      .select("*", { count: "exact", head: true })
      .eq("workspace_id", workspaceId);

    if (!docCount || docCount === 0) {
      return NextResponse.json(
        { error: "Upload at least one client policy document before running an audit." },
        { status: 400 }
      );
    }

    const frameworks =
      parsed.success && parsed.data.frameworks
        ? parsed.data.frameworks
        : ws.frameworks;
    const locale = parsed.success ? parsed.data.locale : "en";

    const { count: regCount } = await supabase
      .from("regulation_chunks")
      .select("*", { count: "exact", head: true })
      .in("regulation_code", frameworks);

    if (!regCount || regCount === 0) {
      return NextResponse.json(
        {
          error:
            "Regulatory corpus is not seeded for the selected framework(s). Run 'npm run seed' first.",
        },
        { status: 400 }
      );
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
            const auditRun = await runComplianceAudit(
              workspaceId,
              frameworks,
              (progress) => {
                sendEvent("progress", progress);
              },
              locale
            );
            sendEvent("complete", { auditRun });
          } catch (err) {
            sendEvent("error", {
              error:
                err instanceof Error ? err.message : "Compliance audit failed",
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

    const auditRun = await runComplianceAudit(
      workspaceId,
      frameworks,
      undefined,
      locale
    );
    return NextResponse.json({ auditRun }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Compliance audit failed" },
      { status: 500 }
    );
  }
}
