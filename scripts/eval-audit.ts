import "dotenv/config";
import dotenv from "dotenv";
import path from "path";
import { getSupabaseAdmin } from "../src/lib/supabase";
import { chunkParsedPages, parseUploadedDocument } from "../src/lib/chunker";
import { embedText, toPgVector } from "../src/lib/gemini";
import { runComplianceAudit } from "../src/lib/rag";
import { SAMPLE_CLIENT_POLICY } from "../src/lib/regulations-seed";
import type { AuditFinding } from "../src/lib/types";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

/**
 * End-to-end golden evaluation against the built-in NovaHire sample policy.
 * Verifies that planted GDPR & EU AI Act violations are flagged as Conflict/Missing.
 */
async function main() {
  const supabase = getSupabaseAdmin();

  const { data: ws, error: wsErr } = await supabase
    .from("workspaces")
    .insert({
      name: "__eval_novahire__",
      client_name: "NovaHire Eval",
      description: "Automated audit evaluation run",
      frameworks: ["GDPR", "EU_AI_ACT"],
    })
    .select("id")
    .single();

  if (wsErr || !ws) {
    throw new Error(`Failed to create eval workspace: ${wsErr?.message}`);
  }

  try {
    const buffer = Buffer.from(SAMPLE_CLIENT_POLICY, "utf-8");
    const { pages, totalChars } = await parseUploadedDocument(
      buffer,
      "NovaHire_Privacy_and_AI_Policy_Draft.md",
      "text/markdown"
    );
    const chunks = chunkParsedPages(pages);

    const { data: doc, error: docErr } = await supabase
      .from("client_documents")
      .insert({
        workspace_id: ws.id,
        filename: "NovaHire_Privacy_and_AI_Policy_Draft.md",
        mime_type: "text/markdown",
        char_count: totalChars,
        chunk_count: chunks.length,
        page_count: pages.length,
      })
      .select("id")
      .single();

    if (docErr || !doc) {
      throw new Error(`Failed to insert eval document: ${docErr?.message}`);
    }

    const chunkRows = [];
    for (const c of chunks) {
      const emb = await embedText(
        `NovaHire_Privacy_and_AI_Policy_Draft.md — ${c.sectionHeading} (p. ${c.pageNumber})\n${c.content}`,
        "RETRIEVAL_DOCUMENT"
      );
      chunkRows.push({
        workspace_id: ws.id,
        document_id: doc.id,
        filename: "NovaHire_Privacy_and_AI_Policy_Draft.md",
        chunk_index: c.chunkIndex,
        page_number: c.pageNumber,
        section_heading: c.sectionHeading,
        content: c.content,
        embedding: toPgVector(emb),
      });
    }

    const { error: chunkErr } = await supabase
      .from("client_chunks")
      .insert(chunkRows);
    if (chunkErr) {
      throw new Error(`Failed to insert eval chunks: ${chunkErr.message}`);
    }

    console.log("Running compliance audit on NovaHire sample policy...");
    const auditRun = await runComplianceAudit(ws.id, ["GDPR", "EU_AI_ACT"]);

    const byKey = new Map(
      (auditRun.findings as AuditFinding[]).map((f) => [
        f.requirement_key,
        f.status,
      ])
    );

    const expectedNonCompliant = [
      "ai_prohibited_practices",
      "gdpr_automated_decisions",
      "gdpr_transparency_retention",
    ];

    let passed = true;
    for (const key of expectedNonCompliant) {
      const status = byKey.get(key);
      const ok = status === "Conflict" || status === "Missing" || status === "Partial";
      console.log(`  [${ok ? "PASS" : "FAIL"}] ${key} -> ${status ?? "N/A"}`);
      if (!ok) passed = false;
    }

    console.log("Summary:", auditRun.summary);
    if (!passed) {
      process.exitCode = 1;
    }
  } finally {
    await supabase.from("workspaces").delete().eq("id", ws.id);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
