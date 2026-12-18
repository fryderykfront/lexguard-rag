import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { chunkParsedPages, parseUploadedDocument } from "@/lib/chunker";
import { embedText, toPgVector } from "@/lib/gemini";
import { SAMPLE_CLIENT_POLICY } from "@/lib/regulations-seed";

export const maxDuration = 60;

const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_CHUNKS = 150;

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: workspaceId } = await context.params;
    const contentType = req.headers.get("content-type") || "";

    let filename = "";
    let mimeType = "text/plain";
    let buffer: Buffer;

    if (contentType.includes("application/json")) {
      const body = await req.json();
      if (body.useSample) {
        filename = "NovaHire_Privacy_and_AI_Policy_Draft.md";
        mimeType = "text/markdown";
        buffer = Buffer.from(SAMPLE_CLIENT_POLICY, "utf-8");
      } else {
        return NextResponse.json(
          { error: "Expected multipart file upload or { useSample: true }" },
          { status: 400 }
        );
      }
    } else {
      const formData = await req.formData();
      const file = formData.get("file");
      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: "No file provided in form field 'file'." },
          { status: 400 }
        );
      }
      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          {
            error: `File exceeds the 10 MB upload limit (${(
              file.size /
              (1024 * 1024)
            ).toFixed(1)} MB).`,
          },
          { status: 413 }
        );
      }
      filename = file.name;
      mimeType = file.type || "application/octet-stream";
      const arrayBuffer = await file.arrayBuffer();
      buffer = Buffer.from(arrayBuffer);
    }

    const { pages, totalChars } = await parseUploadedDocument(
      buffer,
      filename,
      mimeType
    );

    if (pages.length === 0 || totalChars < 20) {
      return NextResponse.json(
        {
          error:
            "Could not extract readable text from this file. If it is a scanned PDF, please OCR it first.",
        },
        { status: 422 }
      );
    }

    const chunks = chunkParsedPages(pages);
    if (chunks.length > MAX_CHUNKS) {
      return NextResponse.json(
        {
          error: `Document produced ${chunks.length} chunks, exceeding the ${MAX_CHUNKS}-chunk limit. Please split it into smaller policy documents.`,
        },
        { status: 400 }
      );
    }
    const supabase = getSupabaseAdmin();

    // 1. Create document record
    const { data: docRow, error: docErr } = await supabase
      .from("client_documents")
      .insert({
        workspace_id: workspaceId,
        filename,
        mime_type: mimeType,
        char_count: totalChars,
        chunk_count: chunks.length,
        page_count: pages.length,
      })
      .select("*")
      .single();

    if (docErr || !docRow) {
      return NextResponse.json(
        { error: `Failed to save document record: ${docErr?.message}` },
        { status: 500 }
      );
    }

    // 2. Embed chunks in small batches and insert into client_chunks
    const chunkRows = [];
    const batchSize = 5;
    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, i + batchSize);
      const embeddings = await Promise.all(
        batch.map((c) =>
          embedText(
            `${filename} — ${c.sectionHeading} (p. ${c.pageNumber})\n${c.content}`,
            "RETRIEVAL_DOCUMENT"
          )
        )
      );

      for (let j = 0; j < batch.length; j++) {
        const c = batch[j];
        chunkRows.push({
          workspace_id: workspaceId,
          document_id: docRow.id,
          filename,
          chunk_index: c.chunkIndex,
          page_number: c.pageNumber,
          section_heading: c.sectionHeading,
          content: c.content,
          embedding: toPgVector(embeddings[j]),
        });
      }
    }

    const { error: chunkErr } = await supabase
      .from("client_chunks")
      .insert(chunkRows);

    if (chunkErr) {
      // Clean up parent doc if chunk insertion failed
      await supabase.from("client_documents").delete().eq("id", docRow.id);
      return NextResponse.json(
        { error: `Failed to index document chunks: ${chunkErr.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ document: docRow }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to process document" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: workspaceId } = await context.params;
    const { searchParams } = new URL(req.url);
    const documentId = searchParams.get("documentId");

    if (!documentId) {
      return NextResponse.json(
        { error: "Missing documentId query parameter" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from("client_documents")
      .delete()
      .eq("id", documentId)
      .eq("workspace_id", workspaceId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete document" },
      { status: 500 }
    );
  }
}
