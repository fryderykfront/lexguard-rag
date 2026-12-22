import type { FrameworkCode } from "./regulations-seed";

export interface Workspace {
  id: string;
  name: string;
  client_name: string;
  description: string | null;
  frameworks: FrameworkCode[];
  created_at: string;
  updated_at: string;
  document_count?: number;
}

export interface ClientDocument {
  id: string;
  workspace_id: string;
  filename: string;
  mime_type: string;
  char_count: number;
  chunk_count: number;
  page_count: number;
  created_at: string;
}

export interface RegulationChunkHit {
  id: string;
  regulation_code: string;
  article_ref: string;
  heading: string;
  topic: string;
  content: string;
  similarity: number;
  rrf_score: number;
}

export interface ClientChunkHit {
  id: string;
  document_id: string;
  filename: string;
  chunk_index: number;
  page_number: number;
  section_heading: string | null;
  content: string;
  similarity: number;
  rrf_score: number;
}

export type AuditStatus = "Compliant" | "Partial" | "Missing" | "Conflict";
export type AuditSeverity = "High" | "Medium" | "Low";

export interface AuditFinding {
  id: string;
  audit_run_id: string;
  workspace_id: string;
  framework: FrameworkCode;
  requirement_key: string;
  requirement_title: string;
  article_ref: string;
  status: AuditStatus;
  severity: AuditSeverity;
  analysis: string;
  statute_quote: string;
  client_quote: string | null;
  client_source: string | null;
  remediation: string;
  quote_verified?: boolean;
  model?: string | null;
  prompt_version?: string | null;
  review_status?: "pending" | "accepted" | "edited" | "rejected";
  reviewer_notes?: string | null;
  cited_regulation_chunk_ids: string[];
  cited_client_chunk_ids: string[];
  created_at: string;
}

export interface AuditSummary {
  total: number;
  compliant: number;
  partial: number;
  missing: number;
  conflict: number;
  highRisk: number;
}

export interface AuditRun {
  id: string;
  workspace_id: string;
  frameworks: FrameworkCode[];
  status?: "running" | "completed" | "partial" | "failed";
  summary: AuditSummary;
  created_at: string;
  findings: AuditFinding[];
}

export interface SourceCitation {
  refId: string; // e.g. "R1", "C1"
  kind: "regulation" | "client";
  chunkId: string;
  label: string; // e.g. "GDPR Art. 13-14" or "policy.pdf (p. 2)"
  heading: string;
  excerpt: string;
}

export interface ChatMessage {
  id: string;
  workspace_id: string;
  role: "user" | "assistant";
  content: string;
  citations: SourceCitation[];
  created_at: string;
}

export type AiActRiskTier =
  | "Prohibited"
  | "High-Risk"
  | "Limited-Risk"
  | "Minimal-Risk";

export type AiActOperatorRole =
  | "Provider"
  | "Deployer"
  | "Importer"
  | "Distributor";

export type AiActGpaiFlag = "none" | "gpai" | "gpai_systemic";

export interface RiskClassifierAnswers {
  systemName: string;
  systemDescription: string;
  operatorRole: AiActOperatorRole;
  prohibitedPractices: string[];
  annexISafetyComponent: boolean;
  annexIIIDomains: string[];
  art6DerogationClaimed: boolean;
  profilesNaturalPersons: boolean;
  transparencyTriggers: string[];
  gpaiFlag: AiActGpaiFlag;
}

export interface RiskTriggeredProvision {
  articleRef: string;
  title: string;
  category: "Prohibited" | "High-Risk" | "Transparency" | "GPAI" | "Derogation";
  reason: string;
}

export interface RiskObligationItem {
  articleRef: string;
  title: string;
  description: string;
  deadline: string;
  appliesTo: string;
}

export interface RiskClassificationResult {
  id: string;
  workspace_id: string;
  mode: "questionnaire" | "auto_rag";
  system_name: string;
  system_description: string;
  operator_role: AiActOperatorRole;
  risk_tier: AiActRiskTier;
  gpai_flag: AiActGpaiFlag;
  art6_derogation_claimed: boolean;
  confidence: "High" | "Medium" | "Low";
  summary: string;
  rationale: string;
  penalty_tier: string;
  compliance_deadline: string;
  triggered_provisions: RiskTriggeredProvision[];
  obligations: RiskObligationItem[];
  citations: SourceCitation[];
  answers?: RiskClassifierAnswers | null;
  created_at: string;
}
