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

export const PROMPT_VERSION = "v2.0.0";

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
 * Wrapper around Gemini generateContentStream with retry on initial stream open.
 */
export async function generateContentStreamWithRetry(
  params: Parameters<GoogleGenAI["models"]["generateContentStream"]>[0]
) {
  const ai = getGeminiClient();
  return withRetry(() => ai.models.generateContentStream(params));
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
 * Batch-embeds multiple texts in fewer Gemini API calls (up to 50 per request),
 * falling back to individual embedText calls only if the batch response count mismatches.
 */
export async function embedBatch(
  texts: string[],
  taskType: "RETRIEVAL_DOCUMENT" | "RETRIEVAL_QUERY" = "RETRIEVAL_DOCUMENT",
  batchSize = 25
): Promise<number[][]> {
  if (texts.length === 0) return [];
  const ai = getGeminiClient();
  const results: number[][] = [];

  for (let i = 0; i < texts.length; i += batchSize) {
    const slice = texts.slice(i, i + batchSize);
    try {
      const response = await withRetry(() =>
        ai.models.embedContent({
          model: getEmbeddingModel(),
          contents: slice,
          config: {
            taskType,
            outputDimensionality: 768,
          },
        })
      );
      const vectors = response.embeddings?.map((e) => e.values ?? []) ?? [];
      if (vectors.length === slice.length && vectors.every((v) => v.length > 0)) {
        results.push(...vectors);
        continue;
      }
    } catch {
      // Fall back to per-item embedding for this slice
    }

    const fallbackVectors = await Promise.all(
      slice.map((t) => embedText(t, taskType))
    );
    results.push(...fallbackVectors);
  }

  return results;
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
    cited_regulation_ref_ids: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "List of statutory excerpt IDs actually relied upon (e.g. ['R1', 'R2']).",
    },
    cited_client_ref_ids: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "List of client document excerpt IDs actually relied upon (e.g. ['C1']), or empty array if none.",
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
    "cited_regulation_ref_ids",
    "cited_client_ref_ids",
  ],
};

export const AI_ACT_CLASSIFICATION_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    system_name: {
      type: Type.STRING,
      description:
        "Short name of the AI system described in the client documents (e.g., 'NovaHire Automated Screening Engine').",
    },
    system_description: {
      type: Type.STRING,
      description:
        "Concise 1-2 sentence summary of what the AI system does based on the uploaded documents.",
    },
    operator_role: {
      type: Type.STRING,
      enum: ["Provider", "Deployer", "Importer", "Distributor"],
      description:
        "Primary EU AI Act operator role of the client organization (Provider if developing/placing on market; Deployer if using under authority).",
    },
    prohibited_practices: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
        enum: [
          "art5_1a_subliminal",
          "art5_1b_vulnerability",
          "art5_1c_social_scoring",
          "art5_1d_predictive_policing",
          "art5_1e_facial_scraping",
          "art5_1f_emotion_workplace_edu",
          "art5_1g_biometric_categorisation",
          "art5_1h_realtime_rbi",
        ],
      },
      description:
        "Exact Art. 5 prohibited practice IDs clearly evidenced in the client documents. Empty array if none.",
    },
    annex_i_safety_component: {
      type: Type.BOOLEAN,
      description:
        "True only if the AI is a safety component of an Annex I EU-harmonized regulated product (medical devices, machinery, vehicles, aviation, etc.).",
    },
    annex_iii_domains: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
        enum: [
          "annex3_1_biometrics",
          "annex3_2_critical_infra",
          "annex3_3_education",
          "annex3_4_employment",
          "annex3_5_essential_services",
          "annex3_6_law_enforcement",
          "annex3_7_migration",
          "annex3_8_justice",
        ],
      },
      description:
        "Exact Annex III high-risk domain IDs clearly evidenced in the client documents. Empty array if none.",
    },
    art6_derogation_claimed: {
      type: Type.BOOLEAN,
      description:
        "True only if the document explicitly claims the AI performs solely a narrow procedural/preparatory task with no significant risk of harm under Art. 6(3).",
    },
    profiles_natural_persons: {
      type: Type.BOOLEAN,
      description:
        "True if the AI system profiles, scores, ranks, or evaluates natural persons (which bars the Art. 6(3) derogation).",
    },
    transparency_triggers: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
        enum: [
          "art50_1_human_interaction",
          "art50_2_synthetic_content",
          "art50_3_emotion_biometric_notice",
          "art50_4_deepfakes_public_text",
        ],
      },
      description:
        "Exact Art. 50 transparency trigger IDs evidenced in the client documents.",
    },
    gpai_flag: {
      type: Type.STRING,
      enum: ["none", "gpai", "gpai_systemic"],
      description:
        "Set to 'gpai' if the client develops/provides a general-purpose AI model, 'gpai_systemic' if systemic risk (>10^25 FLOPs), otherwise 'none'.",
    },
    confidence: {
      type: Type.STRING,
      enum: ["High", "Medium", "Low"],
      description:
        "Confidence in the classification based on how clearly the uploaded client policies describe the AI system.",
    },
    rationale: {
      type: Type.STRING,
      description:
        "Concise 3-5 sentence counsel-grade legal rationale citing [R#] statutory and [C#] client excerpts.",
    },
  },
  required: [
    "system_name",
    "system_description",
    "operator_role",
    "prohibited_practices",
    "annex_i_safety_component",
    "annex_iii_domains",
    "art6_derogation_claimed",
    "profiles_natural_persons",
    "transparency_triggers",
    "gpai_flag",
    "confidence",
    "rationale",
  ],
};
