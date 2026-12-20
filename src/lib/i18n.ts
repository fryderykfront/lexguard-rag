import type { AuditSeverity, AuditStatus } from "./types";

export type Locale = "en" | "pl";

export const TRANSLATIONS = {
  en: {
    brandSubtitle: "EU Regulatory Intelligence",
    corpusReady: "Corpus Ready",
    articlesUnit: "articles",
    setupRequired: "Setup Required",
    heroEyebrow: "EU GDPR · EU AI Act (2024/1689)",
    heroTitle:
      "Counsel-grade regulatory auditing and citation-backed legal review.",
    heroSubtitle:
      "Open an isolated client matter workspace to upload privacy notices, DPAs, or AI governance policies, run an automated gap audit, and interrogate statutory obligations with verbatim source inspection.",
    setupBannerTitle:
      "Complete 3-Step Environment Setup to Activate LexGuard",
    setupStep1Label: "Environment variables:",
    setupStep2Label: "Database schema:",
    setupStep3Label: "Seed regulatory corpus:",
    setupConnected: "Connected",
    setupNotConnected: "Not connected",
    setupChunksIndexed: "chunks indexed",
    newMatterTitle: "New Client Matter",
    newMatterSubtitle:
      "Each workspace isolates client policies so documents never cross client boundaries.",
    matterNameLabel: "Matter Name",
    matterNamePlaceholder: "e.g., Privacy & AI Policy Audit",
    clientOrgLabel: "Client Organization",
    clientOrgPlaceholder: "e.g., NovaHire SaaS GmbH",
    matterNotesLabel: "Matter Notes (optional)",
    matterNotesPlaceholder: "Series B diligence / EU launch review",
    frameworksLabel: "Regulatory Frameworks",
    frameworkGdpr: "EU GDPR",
    frameworkAiAct: "EU AI Act",
    frameworkGdprShort: "GDPR",
    createWorkspaceBtn: "Open New Workspace",
    activeMattersTitle: "Active Client Matters",
    workspaceSingular: "workspace",
    workspacePlural: "workspaces",
    loadingMatters: "Loading matters...",
    noMattersTitle: "No client matters yet",
    noMattersSubtitle:
      "Create your first client workspace on the left to upload a privacy or AI policy and run an EU GDPR & AI Act gap audit.",
    deleteWorkspaceConfirm:
      "Delete this client workspace and all its indexed documents?",
    deleteWorkspaceTitle: "Delete workspace",
    docSingular: "doc",
    docPlural: "docs",
    openWorkbench: "Open Workbench",

    // Workspace page
    loadingWorkbench: "Loading legal workbench...",
    workspaceNotFound: "Workspace not found",
    backToMatters: "Back to Matters",
    backToWorkspacesTitle: "Back to workspaces",
    tabAudit: "Compliance Audit",
    tabChat: "Grounded Q&A",

    // DocumentUploader
    matterDocuments: "Matter Documents",
    parsingEmbedding: "Parsing, chunking & embedding...",
    uploadClientPolicy: "Upload client policy",
    uploadFormats: "PDF · DOCX · TXT · MD",
    loadSamplePolicy: "Load Sample Policy (NovaHire)",
    noDocsYet:
      "No client documents indexed yet. Upload a privacy policy, DPA, or AI policy—or load the sample above—to start auditing.",
    pageSingular: "page",
    pagePlural: "pages",
    chunksUnit: "chunks",
    removeDocTitle: "Remove document",

    // AuditReport
    auditTitle: "Automated Compliance Gap Audit",
    auditSubtitlePrefix:
      "Cross-references uploaded client policies against pre-indexed",
    auditSubtitleSuffix: "obligations with verbatim citations.",
    exportCsv: "CSV",
    exportMarkdown: "Markdown",
    printPdf: "Print / PDF",
    runningAudit: "Running Audit...",
    runningAuditProgress: "Running Audit",
    rerunAudit: "Re-Run Audit",
    runAudit: "Run Compliance Audit",
    noAuditTitle: "No compliance audit run yet",
    noAuditHasDocs:
      "Click 'Run Compliance Audit' above to evaluate your uploaded client policies against GDPR and EU AI Act obligations.",
    noAuditNoDocs:
      "Upload a client policy (or click 'Load Sample Policy' in the sidebar) to run your first automated gap analysis.",
    kpiCompliant: "Compliant",
    kpiPartial: "Partial",
    kpiMissing: "Missing",
    kpiConflicts: "Conflicts",
    kpiHighRisk: "High Risk",
    allStatuses: "All Statuses",
    allFrameworks: "All Frameworks",
    riskSuffix: "Risk",
    statutoryAuthority: "Statutory Authority",
    clientPolicyLabel: "Client Policy",
    notAddressed: "Not addressed",
    noMatchingClause: "No matching clause found in uploaded client documents.",
    remediationHeader: "Recommended Remediation / Redline Guidance",
    copied: "Copied",
    copy: "Copy",

    // ChatPanel
    chatTitle: "Grounded Legal Q&A",
    chatSubtitle:
      "Every answer retrieves from both the EU GDPR / AI Act corpus and this matter's uploaded client policies, with clickable verbatim citations.",
    inspectSources: "Inspect Verbatim Sources",
    retrievingClauses: "Retrieving statutory & client policy clauses...",
    chatPlaceholder:
      "Ask a compliance question grounded in GDPR, EU AI Act, and uploaded client policies...",
    askBtn: "Ask",
    starterQuestions: [
      "Does this client policy violate any prohibited practices under EU AI Act Art. 5?",
      "Evaluate the automated candidate screening clause under GDPR Art. 22 and AI Act Art. 14.",
      "What is missing from the international data transfers and retention sections under GDPR?",
      "Draft a compliant GDPR Art. 13 & AI Act Art. 50 transparency disclosure for this client.",
    ],

    // SourceDrawer
    statutorySource: "Statutory Source",
    clientPolicyExcerpt: "Client Policy Excerpt",
    closeSourceViewer: "Close source viewer",
    sectionHeading: "Section / Heading",
    verbatimExcerpt: "Verbatim Indexed Excerpt",
    chunkIdLabel: "Chunk ID",
  },
  pl: {
    brandSubtitle: "Inteligencja Regulacyjna UE",
    corpusReady: "Korpus gotowy",
    articlesUnit: "artykułów",
    setupRequired: "Wymagana konfiguracja",
    heroEyebrow: "RODO (GDPR) · Akt o AI (2024/1689)",
    heroTitle:
      "Audyt zgodności regulacyjnej i analiza prawna oparta na cytatach źródłowych.",
    heroSubtitle:
      "Otwórz odizolowaną przestrzeń roboczą klienta, prześlij politykę prywatności, umowę powierzenia (DPA) lub politykę AI, uruchom automatyczny audyt luk i zadawaj pytania z podglądem dosłownych źródeł.",
    setupBannerTitle:
      "Ukończ 3-etapową konfigurację środowiska, aby uruchomić LexGuard",
    setupStep1Label: "Zmienne środowiskowe:",
    setupStep2Label: "Schemat bazy danych:",
    setupStep3Label: "Zaindeksuj korpus regulacyjny:",
    setupConnected: "Połączono",
    setupNotConnected: "Brak połączenia",
    setupChunksIndexed: "zaindeksowanych fragmentów",
    newMatterTitle: "Nowa sprawa klienta",
    newMatterSubtitle:
      "Każda przestrzeń izoluje dokumenty klienta, dzięki czemu dane nigdy nie przenikają między sprawami.",
    matterNameLabel: "Nazwa sprawy",
    matterNamePlaceholder: "np. Audyt polityki prywatności i AI",
    clientOrgLabel: "Organizacja klienta",
    clientOrgPlaceholder: "np. NovaHire SaaS Sp. z o.o.",
    matterNotesLabel: "Notatki do sprawy (opcjonalnie)",
    matterNotesPlaceholder: "Due diligence / przegląd przed wdrożeniem w UE",
    frameworksLabel: "Ramy regulacyjne",
    frameworkGdpr: "RODO (GDPR)",
    frameworkAiAct: "Akt o AI (EU AI Act)",
    frameworkGdprShort: "RODO",
    createWorkspaceBtn: "Utwórz przestrzeń roboczą",
    activeMattersTitle: "Aktywne sprawy klientów",
    workspaceSingular: "sprawa",
    workspacePlural: "spraw",
    loadingMatters: "Wczytywanie spraw...",
    noMattersTitle: "Brak spraw klientów",
    noMattersSubtitle:
      "Utwórz pierwszą przestrzeń roboczą po lewej stronie, aby przesłać politykę prywatności lub AI i uruchomić audyt zgodności z RODO oraz Aktem o AI.",
    deleteWorkspaceConfirm:
      "Usunąć tę przestrzeń roboczą klienta oraz wszystkie jej zaindeksowane dokumenty?",
    deleteWorkspaceTitle: "Usuń przestrzeń roboczą",
    docSingular: "dok.",
    docPlural: "dok.",
    openWorkbench: "Otwórz panel",

    // Workspace page
    loadingWorkbench: "Wczytywanie panelu prawnego...",
    workspaceNotFound: "Nie znaleziono przestrzeni roboczej",
    backToMatters: "Powrót do listy spraw",
    backToWorkspacesTitle: "Powrót do spraw",
    tabAudit: "Audyt zgodności",
    tabChat: "Pytania i odpowiedzi",

    // DocumentUploader
    matterDocuments: "Dokumenty sprawy",
    parsingEmbedding: "Parsowanie, dzielenie i wektoryzacja...",
    uploadClientPolicy: "Prześlij politykę klienta",
    uploadFormats: "PDF · DOCX · TXT · MD",
    loadSamplePolicy: "Załaduj przykładową politykę (NovaHire)",
    noDocsYet:
      "Brak zaindeksowanych dokumentów klienta. Prześlij politykę prywatności, DPA lub politykę AI — albo załaduj przykład powyżej — aby rozpocząć audyt.",
    pageSingular: "strona",
    pagePlural: "stron",
    chunksUnit: "fragmentów",
    removeDocTitle: "Usuń dokument",

    // AuditReport
    auditTitle: "Automatyczny audyt luk zgodności",
    auditSubtitlePrefix:
      "Porównuje przesłane polityki klienta z zaindeksowanymi wymogami",
    auditSubtitleSuffix: "wraz z dosłownymi cytatami.",
    exportCsv: "CSV",
    exportMarkdown: "Markdown",
    printPdf: "Drukuj / PDF",
    runningAudit: "Trwa audyt...",
    runningAuditProgress: "Trwa audyt",
    rerunAudit: "Uruchom ponownie",
    runAudit: "Uruchom audyt zgodności",
    noAuditTitle: "Nie uruchomiono jeszcze audytu zgodności",
    noAuditHasDocs:
      "Kliknij „Uruchom audyt zgodności” powyżej, aby ocenić przesłane dokumenty pod kątem RODO i Aktu o AI.",
    noAuditNoDocs:
      "Prześlij politykę klienta (lub kliknij „Załaduj przykładową politykę” w panelu bocznym), aby uruchomić pierwszą analizę luk.",
    kpiCompliant: "Zgodne",
    kpiPartial: "Częściowe",
    kpiMissing: "Brak",
    kpiConflicts: "Konflikty",
    kpiHighRisk: "Wysokie ryzyko",
    allStatuses: "Wszystkie statusy",
    allFrameworks: "Wszystkie regulacje",
    riskSuffix: "ryzyko",
    statutoryAuthority: "Podstawa prawna",
    clientPolicyLabel: "Polityka klienta",
    notAddressed: "Nie uregulowano",
    noMatchingClause:
      "Nie znaleziono odpowiedniego postanowienia w przesłanych dokumentach klienta.",
    remediationHeader: "Rekomendowana poprawka / propozycja klauzuli",
    copied: "Skopiowano",
    copy: "Kopiuj",

    // ChatPanel
    chatTitle: "Pytania i odpowiedzi oparte na źródłach",
    chatSubtitle:
      "Każda odpowiedź korzysta z korpusu RODO / Aktu o AI oraz dokumentów klienta z tej sprawy, z klikalnymi dosłownymi cytatami.",
    inspectSources: "Podgląd dosłownych źródeł",
    retrievingClauses: "Wyszukiwanie przepisów i klauzul klienta...",
    chatPlaceholder:
      "Zadaj pytanie o zgodność z RODO, Aktem o AI i przesłanymi politykami klienta...",
    askBtn: "Zapytaj",
    starterQuestions: [
      "Czy polityka klienta narusza zakazane praktyki AI z art. 5 Aktu o AI?",
      "Oceń klauzulę automatycznej selekcji kandydatów w świetle art. 22 RODO i art. 14 Aktu o AI.",
      "Czego brakuje w sekcjach dotyczących transferów międzynarodowych i retencji danych wg RODO?",
      "Przygotuj zgodną z art. 13 RODO i art. 50 Aktu o AI klauzulę informacyjną dla tego klienta.",
    ],

    // SourceDrawer
    statutorySource: "Źródło ustawowe",
    clientPolicyExcerpt: "Fragment polityki klienta",
    closeSourceViewer: "Zamknij podgląd źródła",
    sectionHeading: "Sekcja / Nagłówek",
    verbatimExcerpt: "Dosłowny zaindeksowany fragment",
    chunkIdLabel: "ID fragmentu",
  },
} as const;

export type TranslationSet = (typeof TRANSLATIONS)[Locale];

export function formatStatusLabel(status: AuditStatus, locale: Locale): string {
  if (locale === "en") return status;
  const map: Record<AuditStatus, string> = {
    Compliant: "Zgodne",
    Partial: "Częściowe",
    Missing: "Brak",
    Conflict: "Konflikt",
  };
  return map[status] ?? status;
}

export function formatSeverityLabel(
  severity: AuditSeverity,
  locale: Locale
): string {
  if (locale === "en") return `${severity} Risk`;
  const map: Record<AuditSeverity, string> = {
    High: "Wysokie ryzyko",
    Medium: "Średnie ryzyko",
    Low: "Niskie ryzyko",
  };
  return map[severity] ?? severity;
}
