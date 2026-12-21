import { getSupabaseAdmin } from "./supabase";
import {
  AI_ACT_CLASSIFICATION_SCHEMA,
  AUDIT_FINDING_SCHEMA,
  embedText,
  generateContentWithRetry,
  getChatModel,
  toPgVector,
} from "./gemini";
import { classifyAiSystemDeterministic } from "./ai-act-classifier";
import {
  AUDIT_CHECKLIST,
  type AuditRequirement,
  type FrameworkCode,
} from "./regulations-seed";
import type { Locale } from "./i18n";
import type {
  AiActGpaiFlag,
  AiActOperatorRole,
  AuditFinding,
  AuditSeverity,
  AuditStatus,
  AuditSummary,
  ClientChunkHit,
  RegulationChunkHit,
  RiskClassificationResult,
  RiskClassifierAnswers,
  SourceCitation,
} from "./types";

/**
 * Runs dual-index hybrid retrieval (pgvector cosine + Postgres FTS via RRF)
 * across both the pre-indexed regulatory corpus and the isolated client workspace.
 */
export async function retrieveDualContext(params: {
  workspaceId: string;
  query: string;
  frameworks: FrameworkCode[];
  regLimit?: number;
  clientLimit?: number;
}): Promise<{
  regulationHits: RegulationChunkHit[];
  clientHits: ClientChunkHit[];
}> {
  const {
    workspaceId,
    query,
    frameworks,
    regLimit = 5,
    clientLimit = 5,
  } = params;

  const supabase = getSupabaseAdmin();
  const embedding = await embedText(query, "RETRIEVAL_QUERY");
  const vectorLiteral = toPgVector(embedding);

  const [regRes, clientRes] = await Promise.all([
    supabase.rpc("match_regulation_chunks", {
      query_text: query,
      query_embedding: vectorLiteral,
      filter_frameworks: frameworks,
      match_count: regLimit,
    }),
    supabase.rpc("match_client_chunks", {
      target_workspace_id: workspaceId,
      query_text: query,
      query_embedding: vectorLiteral,
      match_count: clientLimit,
    }),
  ]);

  if (regRes.error) {
    throw new Error(`Regulation retrieval failed: ${regRes.error.message}`);
  }
  if (clientRes.error) {
    throw new Error(`Client retrieval failed: ${clientRes.error.message}`);
  }

  return {
    regulationHits: (regRes.data ?? []) as RegulationChunkHit[],
    clientHits: (clientRes.data ?? []) as ClientChunkHit[],
  };
}

interface RawAuditEvaluation {
  status: AuditStatus;
  severity: AuditSeverity;
  analysis: string;
  statute_quote: string;
  client_quote: string;
  client_source: string;
  remediation: string;
}

async function evaluateSingleRequirement(
  workspaceId: string,
  req: AuditRequirement,
  locale: Locale = "en"
): Promise<Omit<AuditFinding, "id" | "audit_run_id" | "created_at">> {
  const { regulationHits, clientHits } = await retrieveDualContext({
    workspaceId,
    query: `${req.articleRef} ${req.title} ${req.query}`,
    frameworks: [req.framework],
    regLimit: 3,
    clientLimit: 4,
  });

  const regContext =
    regulationHits.length > 0
      ? regulationHits
          .map(
            (r, idx) =>
              `[R${idx + 1}] ${r.article_ref} — ${r.heading}\n${r.content}`
          )
          .join("\n\n")
      : "No statutory excerpts retrieved. Ensure regulations have been seeded.";

  const clientContext =
    clientHits.length > 0
      ? clientHits
          .map(
            (c, idx) =>
              `[C${idx + 1}] ${c.filename} (p. ${c.page_number}${
                c.section_heading ? `, ${c.section_heading}` : ""
              })\n${c.content}`
          )
          .join("\n\n")
      : "No relevant excerpts found in the uploaded client documents.";

  const languageRule =
    locale === "pl"
      ? `\n6. Write "analysis", "remediation", and "client_source" in formal Polish legal language (using RODO / Akt o AI terminology). Keep "status" and "severity" strictly as the English schema enum values, and keep "statute_quote" and "client_quote" verbatim in their original source language.`
      : "";

  const prompt = `You are a senior EU regulatory compliance lawyer auditing a client's policy strictly against the provided statutory excerpts.

REQUIREMENT TO AUDIT:
- Framework: ${req.framework}
- Requirement: ${req.title} (${req.articleRef})
- Audit Guidance: ${req.evaluationGuidance}

STATUTORY CONTEXT:
${regContext}

CLIENT POLICY CONTEXT:
${clientContext}

RULES:
1. Ground your evaluation ONLY in the STATUTORY CONTEXT and CLIENT POLICY CONTEXT above.
2. Do NOT hallucinate clauses or assume compliance if the client policy is silent—mark as "Missing" or "Partial".
3. If the client policy actively contradicts the statutory obligation (e.g., indefinite retention, emotion recognition in hiring, auto-rejecting applicants without human review, US transfers without safeguards), mark as "Conflict" with "High" severity.
4. Copy short verbatim snippets into statute_quote and client_quote (leave client_quote empty if not addressed).
5. Provide concise, practical legal remediation wording a lawyer can paste into a redline.${languageRule}`;

  const response = await generateContentWithRetry({
    model: getChatModel(),
    contents: prompt,
    config: {
      temperature: 0.1,
      responseMimeType: "application/json",
      responseSchema: AUDIT_FINDING_SCHEMA,
    },
  });

  const rawText = response.text || "{}";
  const parsed = JSON.parse(rawText) as RawAuditEvaluation;

  return {
    workspace_id: workspaceId,
    framework: req.framework,
    requirement_key: req.key,
    requirement_title: req.title,
    article_ref: req.articleRef,
    status: parsed.status || "Missing",
    severity: parsed.severity || "Medium",
    analysis: parsed.analysis || "Unable to evaluate requirement.",
    statute_quote: parsed.statute_quote || regulationHits[0]?.content || "",
    client_quote: parsed.client_quote || null,
    client_source:
      parsed.client_source ||
      (clientHits[0]
        ? `${clientHits[0].filename} (p. ${clientHits[0].page_number})`
        : "Not addressed in uploaded documents"),
    remediation: parsed.remediation || "Review and update policy language.",
    cited_regulation_chunk_ids: regulationHits.map((r) => r.id),
    cited_client_chunk_ids: clientHits.map((c) => c.id),
  };
}

export interface AuditProgressEvent {
  completed: number;
  total: number;
  finding: Omit<AuditFinding, "id" | "audit_run_id" | "created_at">;
}

/**
 * Runs the full compliance audit across all checklist items for the selected frameworks
 * and persists the audit run + findings to Supabase.
 */
export async function runComplianceAudit(
  workspaceId: string,
  frameworks: FrameworkCode[],
  onProgress?: (event: AuditProgressEvent) => void | Promise<void>,
  locale: Locale = "en"
) {
  const supabase = getSupabaseAdmin();
  const activeChecks = AUDIT_CHECKLIST.filter((c) =>
    frameworks.includes(c.framework)
  );

  // Evaluate in batches of 3 to stay fast while avoiding API rate spikes
  const evaluated: Array<Omit<AuditFinding, "id" | "audit_run_id" | "created_at">> =
    [];
  const batchSize = 3;
  for (let i = 0; i < activeChecks.length; i += batchSize) {
    const batch = activeChecks.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map(async (req) => {
        const finding = await evaluateSingleRequirement(
          workspaceId,
          req,
          locale
        );
        return finding;
      })
    );
    for (const finding of batchResults) {
      evaluated.push(finding);
      if (onProgress) {
        await onProgress({
          completed: evaluated.length,
          total: activeChecks.length,
          finding,
        });
      }
    }
  }

  const summary: AuditSummary = {
    total: evaluated.length,
    compliant: evaluated.filter((f) => f.status === "Compliant").length,
    partial: evaluated.filter((f) => f.status === "Partial").length,
    missing: evaluated.filter((f) => f.status === "Missing").length,
    conflict: evaluated.filter((f) => f.status === "Conflict").length,
    highRisk: evaluated.filter(
      (f) => f.severity === "High" && f.status !== "Compliant"
    ).length,
  };

  const { data: runRow, error: runErr } = await supabase
    .from("audit_runs")
    .insert({
      workspace_id: workspaceId,
      frameworks,
      summary,
    })
    .select("*")
    .single();

  if (runErr || !runRow) {
    throw new Error(`Failed to save audit run: ${runErr?.message}`);
  }

  const findingsToInsert = evaluated.map((item) => ({
    ...item,
    audit_run_id: runRow.id,
  }));

  const { data: findingRows, error: findErr } = await supabase
    .from("audit_findings")
    .insert(findingsToInsert)
    .select("*");

  if (findErr) {
    throw new Error(`Failed to save audit findings: ${findErr.message}`);
  }

  return {
    ...runRow,
    findings: (findingRows ?? []) as AuditFinding[],
  };
}

/**
 * Condenses a follow-up legal question (or translates Polish queries with English
 * statutory keywords) into a standalone search query so hybrid retrieval captures
 * both English EUR-Lex statutes and multilingual client policies.
 */
async function rewriteFollowUpQuery(
  question: string,
  history: Array<{ role: "user" | "assistant"; content: string }>,
  locale: Locale = "en"
): Promise<string> {
  if (history.length === 0 && locale === "en") return question;

  const recent = history
    .slice(-4)
    .map((m) => `${m.role.toUpperCase()}: ${m.content.slice(0, 400)}`)
    .join("\n");

  const bilingualHint =
    locale === "pl"
      ? " Include the relevant English statutory keywords (e.g. GDPR, EU AI Act, Article numbers, retention, automated decision-making) so full-text and vector search match English EUR-Lex texts as well as Polish client policies."
      : "";

  try {
    const response = await generateContentWithRetry({
      model: getChatModel(),
      contents: `Rewrite the question into a concise standalone legal search query (under 40 words) preserving any GDPR / EU AI Act article numbers, policy clauses, or topics.${bilingualHint} Return ONLY the rewritten query text.\n\n${
        recent ? `CONVERSATION:\n${recent}\n\n` : ""
      }QUESTION:\n${question}`,
      config: { temperature: 0 },
    });
    const rewritten = response.text?.trim();
    return rewritten && rewritten.length >= 3 ? rewritten : question;
  } catch {
    return question;
  }
}

/**
 * Grounded Q&A over both the regulatory corpus and the client's uploaded policies.
 */
export async function answerGroundedQuestion(params: {
  workspaceId: string;
  question: string;
  frameworks: FrameworkCode[];
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  locale?: Locale;
}): Promise<{ answer: string; citations: SourceCitation[] }> {
  const {
    workspaceId,
    question,
    frameworks,
    history = [],
    locale = "en",
  } = params;

  const retrievalQuery = await rewriteFollowUpQuery(question, history, locale);

  const { regulationHits, clientHits } = await retrieveDualContext({
    workspaceId,
    query: retrievalQuery,
    frameworks,
    regLimit: 5,
    clientLimit: 5,
  });

  const citations: SourceCitation[] = [
    ...regulationHits.map((r, idx) => ({
      refId: `R${idx + 1}`,
      kind: "regulation" as const,
      chunkId: r.id,
      label: r.article_ref,
      heading: r.heading,
      excerpt: r.content,
    })),
    ...clientHits.map((c, idx) => ({
      refId: `C${idx + 1}`,
      kind: "client" as const,
      chunkId: c.id,
      label: `${c.filename} (p. ${c.page_number})`,
      heading: c.section_heading || "Client Policy Excerpt",
      excerpt: c.content,
    })),
  ];

  const contextBlock = citations
    .map(
      (c) =>
        `[${c.refId}] (${c.kind === "regulation" ? "STATUTE" : "CLIENT POLICY"}) ${
          c.label
        } — ${c.heading}\n${c.excerpt}`
    )
    .join("\n\n");

  const recentHistory = history
    .slice(-6)
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join("\n");

  const languageInstruction =
    locale === "pl"
      ? `\n6. Write your entire response in formal Polish legal language (using RODO / Akt o AI terminology). If the uploaded client policy does not address the question, state clearly: "Nie uregulowano w przesłanych dokumentach klienta."`
      : "";

  const prompt = `You are LexGuard, a strictly grounded EU legal compliance assistant (GDPR & EU AI Act) supporting qualified lawyers.

INSTRUCTIONS:
1. Answer the lawyer's question using ONLY the numbered sources below ([R1], [R2] for statutes; [C1], [C2] for client policy excerpts).
2. Cite sources inline right after every legal or factual claim using the exact bracketed tags like [R1] or [C2].
3. If the uploaded client policy does not address the question, state clearly: "Not addressed in the uploaded client documents."
4. Never fabricate article numbers, case law, or client clauses not present in the sources.
5. Structure your answer clearly with short headings or bullet points suitable for a legal memo.${languageInstruction}

RETRIEVED SOURCES:
${contextBlock || "No sources retrieved."}

${recentHistory ? `CONVERSATION HISTORY:\n${recentHistory}\n` : ""}
LAWYER QUESTION:
${question}`;

  const response = await generateContentWithRetry({
    model: getChatModel(),
    contents: prompt,
    config: {
      temperature: 0.15,
    },
  });

  const answer =
    response.text?.trim() ||
    "I could not generate a grounded answer from the retrieved sources.";

  return { answer, citations };
}

interface RawRagClassification {
  system_name: string;
  system_description: string;
  operator_role: AiActOperatorRole;
  prohibited_practices: string[];
  annex_i_safety_component: boolean;
  annex_iii_domains: string[];
  art6_derogation_claimed: boolean;
  profiles_natural_persons: boolean;
  transparency_triggers: string[];
  gpai_flag: AiActGpaiFlag;
  confidence: "High" | "Medium" | "Low";
  rationale: string;
}

/**
 * Auto-classifies a client's AI system under the EU AI Act by retrieving from
 * both the official EU AI Act corpus and the workspace's uploaded documents,
 * extracting structured statutory triggers with Gemini, and passing them
 * through the deterministic EU AI Act classification engine.
 */
export async function classifyWorkspaceAiSystemWithRag(params: {
  workspaceId: string;
  locale?: Locale;
}): Promise<Omit<RiskClassificationResult, "id" | "created_at">> {
  const { workspaceId, locale = "en" } = params;

  // Retrieve across key EU AI Act risk-classification queries in parallel
  const [prohibitedCtx, highRiskCtx, transparencyCtx] = await Promise.all([
    retrieveDualContext({
      workspaceId,
      query:
        "Article 5 prohibited AI practices emotion recognition workplace social scoring biometric manipulation",
      frameworks: ["EU_AI_ACT"],
      regLimit: 3,
      clientLimit: 4,
    }),
    retrieveDualContext({
      workspaceId,
      query:
        "Article 6 Annex III high-risk AI system employment recruitment screening credit scoring biometric profiling human oversight",
      frameworks: ["EU_AI_ACT"],
      regLimit: 3,
      clientLimit: 4,
    }),
    retrieveDualContext({
      workspaceId,
      query:
        "Article 50 transparency chatbot synthetic content deepfake Article 51 GPAI general purpose AI model",
      frameworks: ["EU_AI_ACT"],
      regLimit: 2,
      clientLimit: 3,
    }),
  ]);

  // Deduplicate retrieved chunks by id while preserving relevance order
  const regMap = new Map<string, RegulationChunkHit>();
  for (const hit of [
    ...prohibitedCtx.regulationHits,
    ...highRiskCtx.regulationHits,
    ...transparencyCtx.regulationHits,
  ]) {
    if (!regMap.has(hit.id)) regMap.set(hit.id, hit);
  }
  const clientMap = new Map<string, ClientChunkHit>();
  for (const hit of [
    ...prohibitedCtx.clientHits,
    ...highRiskCtx.clientHits,
    ...transparencyCtx.clientHits,
  ]) {
    if (!clientMap.has(hit.id)) clientMap.set(hit.id, hit);
  }

  const regulationHits = Array.from(regMap.values()).slice(0, 6);
  const clientHits = Array.from(clientMap.values()).slice(0, 8);

  const citations: SourceCitation[] = [
    ...regulationHits.map((r, idx) => ({
      refId: `R${idx + 1}`,
      kind: "regulation" as const,
      chunkId: r.id,
      label: r.article_ref,
      heading: r.heading,
      excerpt: r.content,
    })),
    ...clientHits.map((c, idx) => ({
      refId: `C${idx + 1}`,
      kind: "client" as const,
      chunkId: c.id,
      label: `${c.filename} (p. ${c.page_number})`,
      heading: c.section_heading || "Client Policy Excerpt",
      excerpt: c.content,
    })),
  ];

  const contextBlock = citations
    .map(
      (c) =>
        `[${c.refId}] (${c.kind === "regulation" ? "STATUTE" : "CLIENT POLICY"}) ${
          c.label
        } — ${c.heading}\n${c.excerpt}`
    )
    .join("\n\n");

  const languageRule =
    locale === "pl"
      ? `\n6. Write "system_name", "system_description", and "rationale" in formal Polish legal language (using Akt o AI terminology). Keep enum values strictly as defined in the schema.`
      : "";

  const prompt = `You are a senior EU AI Act (Regulation (EU) 2024/1689) regulatory lawyer classifying a client's AI system strictly from the retrieved statutory and client document excerpts below.

RETRIEVED SOURCES:
${contextBlock || "No sources retrieved."}

RULES:
1. Ground every boolean and array selection strictly in the CLIENT POLICY excerpts ([C1]..[C8]) and STATUTE excerpts ([R1]..[R6]).
2. Flag an Art. 5 prohibited practice ID ONLY if the client document clearly describes that practice (e.g., emotion recognition in hiring/workplace -> "art5_1f_emotion_workplace_edu").
3. Flag Annex III domain IDs clearly evidenced in the client document (e.g., CV screening / recruitment / candidate ranking -> "annex3_4_employment").
4. Set "profiles_natural_persons" to true if the AI scores, ranks, profiles, or evaluates individuals.
5. In "rationale", cite the exact [R#] and [C#] tags supporting each triggered provision.${languageRule}`;

  const response = await generateContentWithRetry({
    model: getChatModel(),
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: AI_ACT_CLASSIFICATION_SCHEMA,
      temperature: 0.1,
    },
  });

  const text = response.text?.trim() || "{}";
  const raw = JSON.parse(text) as RawRagClassification;

  const answers: RiskClassifierAnswers = {
    systemName: raw.system_name || "Client AI System",
    systemDescription: raw.system_description || "",
    operatorRole: raw.operator_role || "Deployer",
    prohibitedPractices: Array.isArray(raw.prohibited_practices)
      ? raw.prohibited_practices
      : [],
    annexISafetyComponent: Boolean(raw.annex_i_safety_component),
    annexIIIDomains: Array.isArray(raw.annex_iii_domains)
      ? raw.annex_iii_domains
      : [],
    art6DerogationClaimed: Boolean(raw.art6_derogation_claimed),
    profilesNaturalPersons: Boolean(raw.profiles_natural_persons),
    transparencyTriggers: Array.isArray(raw.transparency_triggers)
      ? raw.transparency_triggers
      : [],
    gpaiFlag: raw.gpai_flag || "none",
  };

  const classified = classifyAiSystemDeterministic(answers, workspaceId, locale);

  return {
    ...classified,
    mode: "auto_rag",
    confidence: raw.confidence || "Medium",
    rationale: raw.rationale?.trim() || classified.rationale,
    citations,
  };
}
