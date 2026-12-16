import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase";

const createWorkspaceSchema = z.object({
  name: z.string().min(2).max(120),
  client_name: z.string().min(2).max(120),
  description: z.string().max(500).optional().default(""),
  frameworks: z
    .array(z.enum(["GDPR", "EU_AI_ACT"]))
    .min(1)
    .default(["GDPR", "EU_AI_ACT"]),
});

export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data: workspaces, error } = await supabase
      .from("workspaces")
      .select("*, client_documents(count)")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const formatted = (workspaces ?? []).map((ws) => ({
      id: ws.id,
      name: ws.name,
      client_name: ws.client_name,
      description: ws.description,
      frameworks: ws.frameworks,
      created_at: ws.created_at,
      updated_at: ws.updated_at,
      document_count: Array.isArray(ws.client_documents)
        ? ws.client_documents[0]?.count ?? 0
        : 0,
    }));

    return NextResponse.json({ workspaces: formatted });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to list workspaces" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = createWorkspaceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid workspace data", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("workspaces")
      .insert(parsed.data)
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ workspace: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create workspace" },
      { status: 500 }
    );
  }
}
