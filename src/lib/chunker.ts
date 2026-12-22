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
 * Returns a word-boundary-aligned tail of `text` of at most `overlapChars` chars
 * so overlapping chunks never slice mid-word.
 */
function wordBoundaryTail(text: string, overlapChars: number): string {
  if (overlapChars <= 0 || text.length <= overlapChars) return text.trim();
  const raw = text.slice(-overlapChars);
  const firstSpace = raw.search(/\s/);
  if (firstSpace > 0 && firstSpace < raw.length - 1) {
    return raw.slice(firstSpace + 1).trim();
  }
  return raw.trim();
}

/**
 * Splits an oversized paragraph cleanly along sentence boundaries first,
 * falling back to word-boundary windows only if a single sentence exceeds maxChunkChars.
 */
function splitLongParagraph(
  para: string,
  maxChunkChars: number,
  overlapChars: number
): string[] {
  const sentences = para
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const pieces: string[] = [];
  let acc = "";

  const pushHardWindow = (longText: string) => {
    let offset = 0;
    while (offset < longText.length) {
      let end = Math.min(offset + maxChunkChars, longText.length);
      if (end < longText.length) {
        const lastSpace = longText.lastIndexOf(" ", end);
        if (lastSpace > offset + Math.floor(maxChunkChars * 0.5)) {
          end = lastSpace;
        }
      }
      const slice = longText.slice(offset, end).trim();
      if (slice) pieces.push(slice);
      if (end >= longText.length) break;

      let nextOffset = Math.max(offset + 1, end - overlapChars);
      const nextSpace = longText.indexOf(" ", nextOffset);
      if (nextSpace !== -1 && nextSpace < end) {
        nextOffset = nextSpace + 1;
      }
      offset = nextOffset;
    }
  };

  for (const sentence of sentences) {
    if (sentence.length > maxChunkChars) {
      if (acc) {
        pieces.push(acc);
        acc = "";
      }
      pushHardWindow(sentence);
      continue;
    }

    if (!acc) {
      acc = sentence;
    } else if (acc.length + sentence.length + 1 <= maxChunkChars) {
      acc = `${acc} ${sentence}`;
    } else {
      pieces.push(acc);
      const tail = wordBoundaryTail(acc, overlapChars);
      acc =
        tail && tail.length + sentence.length + 1 <= maxChunkChars
          ? `${tail} ${sentence}`
          : sentence;
    }
  }

  if (acc.trim()) {
    pieces.push(acc.trim());
  }

  return pieces;
}

/**
 * Splits parsed pages into section-aware overlapping chunks (~950 chars)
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

  // Supports Markdown headings, English & Polish legal numbering, §, Art., and Roman numerals
  const headingRegex =
    /^(?:#{1,4}\s+.+|(?:Section|Article|Clause|Chapter|Part|Annex|Schedule|Rozdział|Artykuł|Paragraf|Załącznik)\s+[0-9IVXLCa-z]+[^\n]*|(?:Art\.|§)\s*\d+[^\n]*|(?:[IVXLC]+|\d+(?:\.\d+)*)\.?\s+[A-ZĄĆĘŁŃÓŚŹŻ][^\n]{2,90})$/;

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
        // Always flush prior section content before switching headings so
        // earlier paragraphs never inherit the new heading.
        if (buffer.trim().length > 0) {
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
          const tail = wordBoundaryTail(buffer, overlapChars);
          if (tail && tail.length + para.length + 2 <= maxChunkChars) {
            buffer = `${tail}\n\n${para}`;
          } else if (para.length <= maxChunkChars) {
            buffer = para;
          } else {
            for (const piece of splitLongParagraph(para, maxChunkChars, overlapChars)) {
              chunks.push({
                chunkIndex: chunkIndex++,
                pageNumber: page.pageNumber,
                sectionHeading: currentHeading,
                content: piece,
              });
            }
            buffer = "";
          }
        } else {
          for (const piece of splitLongParagraph(para, maxChunkChars, overlapChars)) {
            chunks.push({
              chunkIndex: chunkIndex++,
              pageNumber: page.pageNumber,
              sectionHeading: currentHeading,
              content: piece,
            });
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
