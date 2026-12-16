import "dotenv/config";
import dotenv from "dotenv";
import path from "path";
import { getSupabaseAdmin } from "../src/lib/supabase";
import { embedText, toPgVector } from "../src/lib/gemini";
import {
  REGULATIONS_META,
  REGULATION_SEEDS,
} from "../src/lib/regulations-seed";

// Also load .env.local for Next.js projects
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

async function main() {
  console.log("LexGuard — Seeding EU GDPR & EU AI Act regulatory corpus...\n");

  const supabase = getSupabaseAdmin();
  const regIdByCode = new Map<string, string>();

  // 1. Upsert regulation metadata
  for (const reg of REGULATIONS_META) {
    const { data, error } = await supabase
      .from("regulations")
      .upsert(
        {
          code: reg.code,
          title: reg.title,
          jurisdiction: reg.jurisdiction,
          version: reg.version,
        },
        { onConflict: "code" }
      )
      .select("id, code")
      .single();

    if (error) {
      throw new Error(`Failed to upsert regulation ${reg.code}: ${error.message}`);
    }
    regIdByCode.set(data.code, data.id);
    console.log(`✓ Regulation registered: ${reg.code} (${reg.title})`);
  }

  // 2. Embed and upsert each regulatory article chunk
  console.log(`\nEmbedding ${REGULATION_SEEDS.length} statutory chunks via Gemini...`);

  for (let i = 0; i < REGULATION_SEEDS.length; i++) {
    const item = REGULATION_SEEDS[i];
    const regulationId = regIdByCode.get(item.regulationCode);
    if (!regulationId) continue;

    const textForEmbedding = `${item.articleRef} — ${item.heading} (${item.topic})\n${item.content}`;
    const embedding = await embedText(textForEmbedding, "RETRIEVAL_DOCUMENT");

    const { error } = await supabase.from("regulation_chunks").upsert(
      {
        regulation_id: regulationId,
        regulation_code: item.regulationCode,
        article_ref: item.articleRef,
        heading: item.heading,
        topic: item.topic,
        content: item.content,
        metadata: { source: "curated-seed" },
        embedding: toPgVector(embedding),
      },
      { onConflict: "regulation_code,article_ref,heading" }
    );

    if (error) {
      throw new Error(
        `Failed to upsert chunk ${item.articleRef}: ${error.message}`
      );
    }

    console.log(
      `  [${i + 1}/${REGULATION_SEEDS.length}] Indexed ${item.articleRef}: ${item.heading}`
    );
  }

  console.log("\nDone! Your regulatory corpus is ready in Supabase.");
}

main().catch((err) => {
  console.error("\nSeed failed:", err);
  process.exit(1);
});
