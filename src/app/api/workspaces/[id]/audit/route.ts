import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase";
import { runComplianceAudit } from "@/lib/rag";

export const maxDuration = 60;

const runAuditSchema = z.object({
  frameworks: z.array(z.enum(["GDPR", "EU_AI_ACT"])).min(1).optional(),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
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

    const auditRun = await runComplianceAudit(workspaceId, frameworks);
    return NextResponse.json({ auditRun }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Compliance audit failed" },
      { status: 500 }
    );
  }
}
