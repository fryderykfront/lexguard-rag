import "dotenv/config";
import dotenv from "dotenv";
import fs from "fs/promises";
import path from "path";
import { getSupabaseAdmin } from "../src/lib/supabase";
import { embedText, toPgVector } from "../src/lib/gemini";
import { chunkParsedPages, parseUploadedDocument } from "../src/lib/chunker";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

const OFFICIAL_TOPICS = ["Article", "Recital", "Annex", "Official Text"];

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
 *   npx tsx scripts/ingest-regulation-file.ts --code GDPR --file ./data/gdpr-official.pdf [--replace-digests]
 */
async function main() {
  const args = process.argv.slice(2);
  const codeIdx = args.indexOf("--code");
  const fileIdx = args.indexOf("--file");
  const replaceDigests = args.includes("--replace-digests");

  if (
    codeIdx === -1 ||
    fileIdx === -1 ||
    !args[codeIdx + 1] ||
    !args[fileIdx + 1]
  ) {
    console.error(
      "Usage: npx tsx scripts/ingest-regulation-file.ts --code <GDPR|EU_AI_ACT> --file <path-to-pdf-or-txt> [--replace-digests]"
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

  // Load existing headings for this regulation so interrupted runs can resume cleanly
  const existingHeadings = new Set<string>();
  let from = 0;
  const pageSize = 1000;
  while (true) {
    const { data: existingRows, error: exErr } = await supabase
      .from("regulation_chunks")
      .select("heading")
      .eq("regulation_code", code)
      .range(from, from + pageSize - 1);
    if (exErr) {
      throw new Error(`Failed to check existing chunks: ${exErr.message}`);
    }
    if (!existingRows || existingRows.length === 0) break;
    for (const r of existingRows) {
      existingHeadings.add(r.heading);
    }
    if (existingRows.length < pageSize) break;
    from += pageSize;
  }

  const pending = chunks
    .map((c, idx) => ({
      chunk: c,
      index: idx,
      heading: `${filename} — Chunk ${idx + 1} (p. ${c.pageNumber})`,
    }))
    .filter((item) => !existingHeadings.has(item.heading));

  const skipped = chunks.length - pending.length;
  if (skipped > 0) {
    console.log(
      `Skipping ${skipped} already-indexed chunks (${pending.length} remaining).`
    );
  }

  const batchSize = 5;
  let processed = skipped;

  for (let i = 0; i < pending.length; i += batchSize) {
    const batch = pending.slice(i, i + batchSize);
    const rows = await Promise.all(
      batch.map(async ({ chunk, heading }) => {
        const { articleRef, topic } = extractEurLexMetadata(
          code,
          chunk.sectionHeading,
          chunk.content,
          chunk.pageNumber
        );
        const embedding = await embedText(
          `${articleRef}\n${chunk.content}`,
          "RETRIEVAL_DOCUMENT"
        );
        return {
          regulation_id: reg.id,
          regulation_code: code,
          article_ref: articleRef,
          heading,
          topic,
          content: chunk.content,
          metadata: { source: filename, pageNumber: chunk.pageNumber },
          embedding: toPgVector(embedding),
        };
      })
    );

    const { error } = await supabase
      .from("regulation_chunks")
      .upsert(rows, { onConflict: "regulation_code,article_ref,heading" });

    if (error) {
      throw new Error(
        `Batch starting at chunk ${batch[0].index + 1} failed: ${error.message}`
      );
    }

    processed += batch.length;
    if (processed % 25 < batchSize || i + batchSize >= pending.length) {
      console.log(`Indexed ${processed}/${chunks.length} chunks...`);
    }
  }

  if (replaceDigests) {
    const { error: delErr } = await supabase
      .from("regulation_chunks")
      .delete()
      .eq("regulation_code", code)
      .not("topic", "in", `(${OFFICIAL_TOPICS.map((t) => `"${t}"`).join(",")})`);

    if (delErr) {
      console.warn(`Warning: failed to remove old digest rows: ${delErr.message}`);
    } else {
      console.log(`Removed old summary digest rows for ${code}.`);
    }
  }

  console.log(`Done! ${chunks.length} official chunks indexed for ${code}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
