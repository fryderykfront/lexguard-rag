import mammoth from "mammoth";
import { extractText, getDocumentProxy } from "unpdf";

export interface ParsedPage {
  pageNumber: number;
  text: string;
}

export interface DocumentChunk {
  chunkIndex: number;
  pageNumber: number;
  sectionHeading: string;
  content: string;
}

/**
 * Converts HTML (e.g. from mammoth DOCX conversion) into plain text while
 * preserving h1-h4 headings as Markdown headings so section chunking retains them.
 */
export function htmlToStructuredText(html: string): string {
  const decodeEntities = (s: string) =>
    s
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'");

  return decodeEntities(
    html
      .replace(/<h([1-4])[^>]*>([\s\S]*?)<\/h\1>/gi, (_m, level, inner) => {
        const hashes = "#".repeat(Number(level));
        const cleanInner = inner.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
        return cleanInner ? `\n\n${hashes} ${cleanInner}\n\n` : "\n\n";
      })
      .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, (_m, inner) => {
        const cleanInner = inner.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
        return cleanInner ? `\n\n- ${cleanInner}\n\n` : "\n\n";
      })
      .replace(/<\/(?:p|div|tr|blockquote|section|article)>/gi, "\n\n")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Extracts text (page-by-page where possible) from PDF, DOCX, TXT, or Markdown buffers.
 */
export async function parseUploadedDocument(
  buffer: Buffer,
  filename: string,
  mimeType: string
): Promise<{ pages: ParsedPage[]; totalChars: number }> {
  const lower = filename.toLowerCase();

  if (lower.endsWith(".pdf") || mimeType === "application/pdf") {
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text } = await extractText(pdf, { mergePages: false });
    const pageStrings = Array.isArray(text) ? text : [String(text || "")];
    const pages: ParsedPage[] = pageStrings
      .map((pageText, idx) => ({
        pageNumber: idx + 1,
        text: pageText.trim(),
      }))
      .filter((p) => p.text.length > 0);

    const totalChars = pages.reduce((sum, p) => sum + p.text.length, 0);
    return { pages, totalChars };
  }

  if (
    lower.endsWith(".docx") ||
    mimeType ===
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    const result = await mammoth.convertToHtml({ buffer });
    const text = htmlToStructuredText(result.value || "");
    return {
      pages: text ? [{ pageNumber: 1, text }] : [],
      totalChars: text.length,
    };
  }

  // Fallback for .txt, .md, etc.
  const text = buffer.toString("utf-8").trim();
  return {
    pages: text ? [{ pageNumber: 1, text }] : [],
    totalChars: text.length,
  };
}

/**
 * Splits parsed pages into section-aware overlapping chunks (~900 chars)
 * so legal clauses stay intact with their heading and page number.
 */
export function chunkParsedPages(
  pages: ParsedPage[],
  maxChunkChars = 950,
  overlapChars = 150
): DocumentChunk[] {
  const chunks: DocumentChunk[] = [];
  let chunkIndex = 0;
  let currentHeading = "General";

  const headingRegex =
    /^(?:#{1,4}\s+.+|(?:Section|Article|Clause)\s+\d+[^\n]*|\d+(?:\.\d+)*\.?\s+[A-Z][^\n]{2,80})$/;

  for (const page of pages) {
    const paragraphs = page.text
      .split(/\n{2,}/)
      .map((p) => p.replace(/\s+/g, " ").trim())
      .filter(Boolean);

    let buffer = "";

    const flushBuffer = () => {
      const cleaned = buffer.trim();
      if (!cleaned) return;
      chunks.push({
        chunkIndex: chunkIndex++,
        pageNumber: page.pageNumber,
        sectionHeading: currentHeading,
        content: cleaned,
      });
    };

    for (const para of paragraphs) {
      if (headingRegex.test(para) && para.length <= 120) {
        if (buffer.trim().length > 180) {
          flushBuffer();
          buffer = "";
        }
        currentHeading = para.replace(/^#+\s*/, "").trim();
      }

      if (buffer.length + para.length + 2 <= maxChunkChars) {
        buffer = buffer ? `${buffer}\n\n${para}` : para;
      } else {
        if (buffer) {
          flushBuffer();
          const tail = buffer.slice(-overlapChars);
          buffer = `${tail}\n\n${para}`;
        } else {
          // Single very long paragraph: split by sentences or hard window
          let offset = 0;
          while (offset < para.length) {
            const slice = para.slice(offset, offset + maxChunkChars).trim();
            if (slice) {
              chunks.push({
                chunkIndex: chunkIndex++,
                pageNumber: page.pageNumber,
                sectionHeading: currentHeading,
                content: slice,
              });
            }
            offset += maxChunkChars - overlapChars;
          }
          buffer = "";
        }
      }
    }

    if (buffer.trim()) {
      flushBuffer();
    }
  }

  return chunks;
}
