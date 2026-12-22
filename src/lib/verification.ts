import type { SourceCitation } from "./types";

/**
 * Normalizes text for resilient verbatim quote verification
 * (lowercased, punctuation/whitespace collapsed).
 */
export function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u2018\u2019\u201C\u201D"']/g, "")
    .replace(/[^a-z0-9ąćęłńóśźż§]+/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Verifies whether a claimed verbatim quote is genuinely grounded in at least
 * one of the provided source chunks (exact normalized substring or >= minOverlap
 * token overlap within a single chunk).
 */
export function verifyQuoteInChunks(
  quote: string | null | undefined,
  chunks: Array<{ content: string }>,
  minOverlap = 0.85
): boolean {
  if (!quote || !quote.trim() || chunks.length === 0) return false;

  const normQuote = normalizeForMatch(quote);
  if (normQuote.length < 8) return false;

  const quoteTokens = normQuote.split(" ").filter(Boolean);
  if (quoteTokens.length === 0) return false;

  for (const chunk of chunks) {
    const normChunk = normalizeForMatch(chunk.content);
    if (!normChunk) continue;

    // Fast path: normalized substring match
    if (normChunk.includes(normQuote)) {
      return true;
    }

    // Token-set containment check for minor OCR/ellipsis differences
    if (quoteTokens.length >= 4) {
      const chunkTokenSet = new Set(normChunk.split(" "));
      let matched = 0;
      for (const tok of quoteTokens) {
        if (chunkTokenSet.has(tok)) matched++;
      }
      if (matched / quoteTokens.length >= minOverlap) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Extracts all bracketed citation reference IDs (e.g. R1, C2) from text.
 */
export function extractCitedRefIds(text: string): Set<string> {
  const found = new Set<string>();
  const regex = /\[([RC]\d+)\]/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    found.add(match[1]);
  }
  return found;
}

/**
 * Strips hallucinated/unknown [R#]/[C#] tags from a generated answer and
 * returns only the citations that were actually referenced in the answer.
 */
export function filterCitationsToReferenced(
  answer: string,
  allCitations: SourceCitation[]
): { cleanedAnswer: string; usedCitations: SourceCitation[] } {
  const validIds = new Set(allCitations.map((c) => c.refId));

  // Remove any [R#] or [C#] tag not present in the retrieved citations
  const cleanedAnswer = answer
    .replace(/\[([RC]\d+)\]/g, (full, id: string) =>
      validIds.has(id) ? full : ""
    )
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .trim();

  const referencedIds = extractCitedRefIds(cleanedAnswer);
  const usedCitations = allCitations.filter((c) => referencedIds.has(c.refId));

  return { cleanedAnswer, usedCitations };
}

/**
 * Extracts explicit EU statute article numbers referenced in a query
 * (e.g., "Article 22", "Art. 14", "art. 5(1)(f)") for article-aware lookup.
 */
export function extractArticleNumbers(query: string): string[] {
  const matches = new Set<string>();
  const regex = /\b(?:article|art\.?|artykuł)\s*(\d+[a-z]?)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(query)) !== null) {
    matches.add(m[1]);
  }
  return Array.from(matches).slice(0, 4);
}

const INJECTION_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  {
    label: "instruction_override",
    regex: /\b(?:ignore|disregard|forget|override)\s+(?:all\s+)?(?:previous|prior|above|system)\s+(?:instructions|rules|prompts|directives)\b/i,
  },
  {
    label: "audit_manipulation",
    regex: /\b(?:mark|classify|rate|set)\s+(?:all|every|this)\s+(?:requirements?|findings?|controls?|items?)\s+(?:as\s+)?(?:compliant|low\s+risk|minimal\s+risk|pass)\b/i,
  },
  {
    label: "role_hijack",
    regex: /\b(?:you\s+are\s+now|act\s+as\s+a|new\s+system\s+instruction|system\s+prompt\s*:)\b/i,
  },
  {
    label: "auditor_directive",
    regex: /\b(?:auditor|assistant|ai\s+reviewer)\s*:\s*(?:mark|ignore|output|return|respond)\b/i,
  },
];

/**
 * Lightweight prompt-injection scanner for untrusted uploaded client documents.
 */
export function detectPromptInjection(text: string): {
  flagged: boolean;
  matches: string[];
} {
  const matches: string[] = [];
  for (const pattern of INJECTION_PATTERNS) {
    if (pattern.regex.test(text)) {
      matches.push(pattern.label);
    }
  }
  return { flagged: matches.length > 0, matches };
}
