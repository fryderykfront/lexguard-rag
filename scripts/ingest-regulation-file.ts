import "dotenv/config";
import dotenv from "dotenv";
import fs from "fs/promises";
import path from "path";
import { getSupabaseAdmin } from "../src/lib/supabase";
import { embedText, toPgVector } from "../src/lib/gemini";
import { chunkParsedPages, parseUploadedDocument } from "../src/lib/chunker";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

function extractEurLexMetadata(
  code: string,
  sectionHeading: string,
  content: string,
  pageNumber: number
): { articleRef: string; topic: string } {
  const combined = `${sectionHeading}\n${content.slice(0, 300)}`;
  const articleMatch = combined.match(/\bArticle\s+(\d+[a-z]?)\b/i);
  if (articleMatch) {
    return {
      articleRef: `${code} Art. ${articleMatch[1]}`,
      topic: "Article",
    };
  }
  const annexMatch = combined.match(/\bANNEX\s+([IVXLC]+|\d+)\b/i);
  if (annexMatch) {
    return {
      articleRef: `${code} Annex ${annexMatch[1].toUpperCase()}`,
      topic: "Annex",
    };
  }
  const recitalMatch = combined.match(/^\s*\((\d{1,3})\)\s+/m);
  if (recitalMatch) {
    return {
      articleRef: `${code} Recital ${recitalMatch[1]}`,
      topic: "Recital",
    };
  }
  const fallback =
    sectionHeading && sectionHeading !== "General"
      ? sectionHeading
      : `p. ${pageNumber}`;
  return {
    articleRef: `${code} ${fallback}`.slice(0, 120),
    topic: "Official Text",
  };
}

/**
 * CLI tool to ingest an official EUR-Lex PDF, DOCX, or TXT regulation file into Supabase.
 * Usage:
 *   npx tsx scripts/ingest-regulation-file.ts --code GDPR --file ./gdpr-official.pdf
 */
async function main() {
  const args = process.argv.slice(2);
  const codeIdx = args.indexOf("--code");
  const fileIdx = args.indexOf("--file");

  if (codeIdx === -1 || fileIdx === -1 || !args[codeIdx + 1] || !args[fileIdx + 1]) {
    console.error(
      "Usage: npx tsx scripts/ingest-regulation-file.ts --code <GDPR|EU_AI_ACT> --file <path-to-pdf-or-txt>"
    );
    process.exit(1);
  }

  const code = args[codeIdx + 1].toUpperCase();
  const filePath = path.resolve(process.cwd(), args[fileIdx + 1]);
  const buffer = await fs.readFile(filePath);
  const filename = path.basename(filePath);

  console.log(`Parsing ${filename} for regulation ${code}...`);
  const { pages } = await parseUploadedDocument(buffer, filename, "");
  const chunks = chunkParsedPages(pages, 1200, 180);
  console.log(`Extracted ${pages.length} pages -> ${chunks.length} chunks.`);

  const supabase = getSupabaseAdmin();
  const { data: reg, error: regErr } = await supabase
    .from("regulations")
    .select("id")
    .eq("code", code)
    .single();

  if (regErr || !reg) {
    throw new Error(
      `Regulation '${code}' not found in database. Run 'npm run seed' first.`
    );
  }

  for (let i = 0; i < chunks.length; i++) {
    const c = chunks[i];
    const { articleRef, topic } = extractEurLexMetadata(
      code,
      c.sectionHeading,
      c.content,
      c.pageNumber
    );
    const heading = `${filename} — Chunk ${i + 1} (p. ${c.pageNumber})`;
    const embedding = await embedText(
      `${articleRef}\n${c.content}`,
      "RETRIEVAL_DOCUMENT"
    );

    const { error } = await supabase.from("regulation_chunks").upsert(
      {
        regulation_id: reg.id,
        regulation_code: code,
        article_ref: articleRef,
        heading,
        topic,
        content: c.content,
        metadata: { source: filename, pageNumber: c.pageNumber },
        embedding: toPgVector(embedding),
      },
      { onConflict: "regulation_code,article_ref,heading" }
    );

    if (error) {
      throw new Error(`Chunk ${i + 1} failed: ${error.message}`);
    }
    if ((i + 1) % 10 === 0 || i === chunks.length - 1) {
      console.log(`Indexed ${i + 1}/${chunks.length} chunks...`);
    }
  }

  console.log(`Done! Ingested ${chunks.length} official chunks for ${code}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
