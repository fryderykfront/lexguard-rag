import crypto from "crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/lib/supabase";
import { classifyAiSystemDeterministic } from "@/lib/ai-act-classifier";
import { classifyWorkspaceAiSystemWithRag } from "@/lib/rag";
import { enforceRateLimit } from "@/lib/rate-limit";
import { enforceApiAccess } from "@/lib/auth";
import type { RiskClassificationResult } from "@/lib/types";

export const maxDuration = 60;

const questionnaireSchema = z.object({
  mode: z.literal("questionnaire"),
  locale: z.enum(["en", "pl"]).optional().default("en"),
  answers: z.object({
    systemName: z.string().max(200).default(""),
    systemDescription: z.string().max(2000).default(""),
    operatorRole: z.enum(["Provider", "Deployer", "Importer", "Distributor"]),
    prohibitedPractices: z.array(z.string()).default([]),
    annexISafetyComponent: z.boolean().default(false),
    annexIIIDomains: z.array(z.string()).default([]),
    art6DerogationClaimed: z.boolean().default(false),
    profilesNaturalPersons: z.boolean().default(false),
    transparencyTriggers: z.array(z.string()).default([]),
    gpaiFlag: z.enum(["none", "gpai", "gpai_systemic"]).default("none"),
  }),
});

const autoRagSchema = z.object({
  mode: z.literal("auto_rag"),
  locale: z.enum(["en", "pl"]).optional().default("en"),
});

const requestSchema = z.discriminatedUnion("mode", [
  questionnaireSchema,
  autoRagSchema,
]);

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const authErr = await enforceApiAccess(req, { isMutation: true });
    if (authErr) return authErr;
    const rateErr = enforceRateLimit(req, "risk");
    if (rateErr) return rateErr;

    const { id: workspaceId } = await context.params;
    const body = await req.json().catch(() => ({}));
    const parsed = requestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid classification input" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: ws, error: wsErr } = await supabase
      .from("workspaces")
      .select("id")
      .eq("id", workspaceId)
      .single();

    if (wsErr || !ws) {
      return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }

    let classificationPayload: Omit<RiskClassificationResult, "id" | "created_at">;

    if (parsed.data.mode === "auto_rag") {
      const { count: docCount } = await supabase
        .from("client_documents")
        .select("*", { count: "exact", head: true })
        .eq("workspace_id", workspaceId);

      if (!docCount || docCount === 0) {
        return NextResponse.json(
          {
            error:
              "Upload at least one client policy document before running auto-classification.",
          },
          { status: 400 }
        );
      }

      classificationPayload = await classifyWorkspaceAiSystemWithRag({
        workspaceId,
        locale: parsed.data.locale,
      });
    } else {
      classificationPayload = classifyAiSystemDeterministic(
        parsed.data.answers,
        workspaceId,
        parsed.data.locale
      );
    }

    // Attempt to persist in Supabase risk_classifications table; gracefully fall back
    // if the optional table has not been migrated in the user's Supabase project yet.
    const { data: saved, error: saveErr } = await supabase
      .from("risk_classifications")
      .insert(classificationPayload)
      .select("*")
      .single();

    if (!saveErr && saved) {
      return NextResponse.json(
        { classification: saved as RiskClassificationResult, persisted: true },
        { status: 201 }
      );
    }

    const ephemeral: RiskClassificationResult = {
      ...classificationPayload,
      id: crypto.randomUUID(),
      created_at: new Date().toISOString(),
    };

    return NextResponse.json(
      { classification: ephemeral, persisted: false },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Risk classification failed",
      },
      { status: 500 }
    );
  }
}
