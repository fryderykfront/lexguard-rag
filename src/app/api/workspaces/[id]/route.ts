import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { enforceApiAccess } from "@/lib/auth";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const supabase = getSupabaseAdmin();

    const [wsRes, docsRes, runsRes, chatRes, riskRes] = await Promise.all([
      supabase.from("workspaces").select("*").eq("id", id).single(),
      supabase
        .from("client_documents")
        .select("*")
        .eq("workspace_id", id)
        .order("created_at", { ascending: false }),
      supabase
        .from("audit_runs")
        .select("*")
        .eq("workspace_id", id)
        .order("created_at", { ascending: false })
        .limit(1),
      supabase
        .from("chat_messages")
        .select("*")
        .eq("workspace_id", id)
        .order("created_at", { ascending: true }),
      supabase
        .from("risk_classifications")
        .select("*")
        .eq("workspace_id", id)
        .order("created_at", { ascending: false })
        .limit(1),
    ]);

    if (wsRes.error || !wsRes.data) {
      return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }

    let latestAudit = null;
    if (runsRes.data && runsRes.data.length > 0) {
      const run = runsRes.data[0];
      const { data: findings } = await supabase
        .from("audit_findings")
        .select("*")
        .eq("audit_run_id", run.id)
        .order("created_at", { ascending: true });

      latestAudit = {
        ...run,
        findings: findings ?? [],
      };
    }

    const latestClassification =
      !riskRes.error && riskRes.data && riskRes.data.length > 0
        ? riskRes.data[0]
        : null;

    return NextResponse.json({
      workspace: wsRes.data,
      documents: docsRes.data ?? [],
      latestAudit,
      latestClassification,
      messages: chatRes.data ?? [],
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load workspace" },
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

    const { id } = await context.params;
    const supabase = getSupabaseAdmin();

    const { error } = await supabase.from("workspaces").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete workspace" },
      { status: 500 }
    );
  }
}
