import { GoogleGenAI, Type } from "@google/genai";

let cachedAI: GoogleGenAI | null = null;

export function isGeminiConfigured(): boolean {
  return Boolean(
    process.env.GEMINI_API_KEY &&
      !process.env.GEMINI_API_KEY.includes("your_gemini_api_key")
  );
}

export function getGeminiClient(): GoogleGenAI {
  if (cachedAI) return cachedAI;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY in environment variables.");
  }

  cachedAI = new GoogleGenAI({ apiKey });
  return cachedAI;
}

export function getChatModel(): string {
  return process.env.GEMINI_CHAT_MODEL || "gemini-3.5-flash-lite";
}

export function getEmbeddingModel(): string {
  return process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-001";
}

function parseRetryDelayMs(msg: string): number | null {
  const secMatch =
    msg.match(/retry in (\d+(?:\.\d+)?)s/i) ||
    msg.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i);
  if (!secMatch) return null;
  const seconds = Number(secMatch[1]);
  if (!Number.isFinite(seconds) || seconds <= 0) return null;
  return Math.min(Math.ceil(seconds * 1000) + 500, 65_000);
}

/**
 * Retries transient Gemini API errors (429 rate limits, 503/500, network resets)
 * with exponential backoff, honoring server-provided retryDelay when present.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelayMs = 600
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const status =
        typeof err === "object" && err !== null && "status" in err
          ? Number((err as { status?: unknown }).status)
          : undefined;
      const isTransient =
        status === 429 ||
        status === 500 ||
        status === 503 ||
        /429|503|500|RESOURCE_EXHAUSTED|UNAVAILABLE|rate limit|ECONNRESET|ETIMEDOUT/i.test(
          msg
        );

      if (!isTransient || attempt === maxRetries) {
        throw err;
      }

      const serverDelayMs = parseRetryDelayMs(msg);
      const jitter = Math.floor(Math.random() * 250);
      const delay = serverDelayMs ?? baseDelayMs * 2 ** attempt + jitter;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
  throw lastError;
}

/**
 * Wrapper around Gemini generateContent with automatic transient-error retries.
 */
export async function generateContentWithRetry(
  params: Parameters<GoogleGenAI["models"]["generateContent"]>[0]
) {
  const ai = getGeminiClient();
  return withRetry(() => ai.models.generateContent(params));
}

/**
 * Generates a 768-dimensional embedding vector using Gemini's embedding model.
 */
export async function embedText(
  text: string,
  taskType: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY" = "RETRIEVAL_DOCUMENT"
): Promise<number[]> {
  const ai = getGeminiClient();
  const response = await withRetry(() =>
    ai.models.embedContent({
      model: getEmbeddingModel(),
      contents: text,
      config: {
        taskType,
        outputDimensionality: 768,
      },
    })
  );

  const values = response.embeddings?.[0]?.values;
  if (!values || values.length === 0) {
    throw new Error("Gemini returned an empty embedding vector.");
  }
  return values;
}

/**
 * Formats a vector array as a pgvector literal string "[0.1,0.2,...]"
 */
export function toPgVector(embedding: number[]): string {
  return `[${embedding.join(",")}]`;
}

export const AUDIT_FINDING_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    status: {
      type: Type.STRING,
      enum: ["Compliant", "Partial", "Missing", "Conflict"],
      description:
        "Compliant if client policy satisfies the requirement; Partial if incomplete; Missing if omitted; Conflict if policy contradicts the law.",
    },
    severity: {
      type: Type.STRING,
      enum: ["High", "Medium", "Low"],
      description:
        "Regulatory enforcement risk severity (High for prohibited practices, missing lawful basis, unlawful transfers, or missing Art. 22 safeguards).",
    },
    analysis: {
      type: Type.STRING,
      description:
        "Concise 2-4 sentence legal gap analysis grounded strictly in the provided statute and client excerpts.",
    },
    statute_quote: {
      type: Type.STRING,
      description:
        "Exact short quote or citation from the provided statutory context supporting the finding.",
    },
    client_quote: {
      type: Type.STRING,
      description:
        "Exact verbatim excerpt from the client policy if relevant text exists, or empty string if missing.",
    },
    client_source: {
      type: Type.STRING,
      description:
        "Filename and section/page reference from the client context (e.g. 'policy.pdf (p. 2, §3)'), or 'Not addressed in uploaded documents'.",
    },
    remediation: {
      type: Type.STRING,
      description:
        "Concrete drafting recommendation or sample clause wording to remediate the gap.",
    },
  },
  required: [
    "status",
    "severity",
    "analysis",
    "statute_quote",
    "client_quote",
    "client_source",
    "remediation",
  ],
};
