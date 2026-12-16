export type FrameworkCode = "GDPR" | "EU_AI_ACT";

export interface RegulationMeta {
  code: FrameworkCode;
  title: string;
  jurisdiction: string;
  version: string;
}

export interface RegulationArticleSeed {
  regulationCode: FrameworkCode;
  articleRef: string;
  heading: string;
  topic: string;
  content: string;
}

export interface AuditRequirement {
  key: string;
  framework: FrameworkCode;
  title: string;
  articleRef: string;
  query: string;
  evaluationGuidance: string;
}

export const REGULATIONS_META: RegulationMeta[] = [
  {
    code: "GDPR",
    title: "EU General Data Protection Regulation (Regulation (EU) 2016/679)",
    jurisdiction: "European Union",
    version: "2016/679",
  },
  {
    code: "EU_AI_ACT",
    title: "EU Artificial Intelligence Act (Regulation (EU) 2024/1689)",
    jurisdiction: "European Union",
    version: "2024/1689",
  },
];

/**
 * Curated obligation digests for core GDPR and EU AI Act articles.
 * Organizations can also ingest full official EUR-Lex texts using scripts/ingest-regulation-file.ts.
 */
export const REGULATION_SEEDS: RegulationArticleSeed[] = [
  {
    regulationCode: "GDPR",
    articleRef: "GDPR Art. 5",
    heading: "Core Data Processing Principles & Retention",
    topic: "Principles",
    content:
      "Personal data must be handled lawfully, fairly, and transparently; collected strictly for explicit, legitimate aims; kept adequate, relevant, and minimal; maintained accurately; retained in identifiable form no longer than needed for those aims; and safeguarded against unauthorized handling or accidental loss. The controller must be able to prove compliance with all six principles (accountability).",
  },
  {
    regulationCode: "GDPR",
    articleRef: "GDPR Art. 6",
    heading: "Lawful Basis for Processing",
    topic: "Lawful Basis",
    content:
      "Every processing activity requires at least one valid legal ground: affirmative consent for specified aims, necessity for performing or entering into a contract with the individual, compliance with a binding legal obligation, protection of vital interests, performance of a public-interest task, or documented legitimate interests not overridden by the individual's fundamental rights (especially for children).",
  },
  {
    regulationCode: "GDPR",
    articleRef: "GDPR Art. 7",
    heading: "Valid Consent & Right to Withdraw",
    topic: "Consent",
    content:
      "When relying on consent, the controller must keep verifiable proof of it. Consent requests bundled inside broader terms must be clearly separated, written in plain language, and freely given without coercive tying to non-essential processing. Individuals must be able to withdraw consent at any time as easily as they gave it, and must be informed of this right beforehand.",
  },
  {
    regulationCode: "GDPR",
    articleRef: "GDPR Art. 13-14",
    heading: "Privacy Notice & Transparency Disclosures",
    topic: "Transparency",
    content:
      "At data collection (or within one month when obtained indirectly), controllers must disclose: controller identity and contact details, Data Protection Officer contact if applicable, processing purposes and specific legal bases, legitimate interests pursued, recipient categories, cross-border transfer safeguards, retention periods or criteria, data subject rights, right to complain to a supervisory authority, and details of any automated decision-making or profiling.",
  },
  {
    regulationCode: "GDPR",
    articleRef: "GDPR Art. 15-21",
    heading: "Data Subject Rights (Access, Erasure, Portability, Objection)",
    topic: "Individual Rights",
    content:
      "Individuals hold enforceable rights to obtain confirmation and a copy of their personal data (access), correct inaccurate records (rectification), demand deletion when data is no longer needed or consent is revoked (erasure), pause processing in contested cases (restriction), receive structured machine-readable copies (portability), and object to processing based on legitimate interests or direct marketing. Controllers generally must respond within one month.",
  },
  {
    regulationCode: "GDPR",
    articleRef: "GDPR Art. 22",
    heading: "Automated Decision-Making & Profiling",
    topic: "Automated Decisions",
    content:
      "Individuals have the right not to be governed solely by automated processing, including profiling, that produces legal or similarly significant effects, unless necessary for a contract, authorized by EU/Member State law, or based on explicit consent. Where permitted, controllers must provide meaningful human review, allow individuals to express their view, and enable contesting the outcome.",
  },
  {
    regulationCode: "GDPR",
    articleRef: "GDPR Art. 28",
    heading: "Data Processor Contracts & Sub-Processors",
    topic: "Vendor Governance",
    content:
      "Engaging a processor requires a binding Data Processing Agreement stipulating subject matter, duration, nature, purpose, data categories, and controller rights. Processors may act only on documented instructions, ensure staff confidentiality, implement appropriate security, obtain prior authorization for sub-processors while flowing down equivalent obligations, assist with rights requests and audits, and delete or return data at contract end.",
  },
  {
    regulationCode: "GDPR",
    articleRef: "GDPR Art. 32",
    heading: "Technical & Organizational Security Measures",
    topic: "Security",
    content:
      "Controllers and processors must implement risk-calibrated technical and organizational safeguards, such as pseudonymization, encryption, confidentiality/integrity/availability controls, resilience testing, rapid restoration after incidents, and periodic security effectiveness assessments.",
  },
  {
    regulationCode: "GDPR",
    articleRef: "GDPR Art. 33-34",
    heading: "Personal Data Breach Notification",
    topic: "Incident Response",
    content:
      "Controllers must report personal data breaches to the competent supervisory authority without undue delay and within 72 hours of awareness unless unlikely to risk individual rights, detailing scope, DPO contact, likely consequences, and mitigation steps. Processors must alert controllers promptly. High-risk breaches must also be communicated directly to affected individuals in clear language.",
  },
  {
    regulationCode: "GDPR",
    articleRef: "GDPR Art. 35",
    heading: "Data Protection Impact Assessments (DPIA)",
    topic: "Risk Assessment",
    content:
      "Before launching processing likely to pose high risk to individuals—such as systematic profiling with legal effects, large-scale special-category data handling, or public-area monitoring—the controller must conduct a DPIA evaluating necessity, proportionality, risks, and mitigating safeguards.",
  },
  {
    regulationCode: "GDPR",
    articleRef: "GDPR Art. 44-46",
    heading: "International Data Transfers Outside the EEA",
    topic: "Cross-Border Transfers",
    content:
      "Transfers of personal data outside the EEA are restricted unless the destination has an EU adequacy decision or the exporter applies valid safeguards such as EU Standard Contractual Clauses (SCCs) or Binding Corporate Rules, accompanied by transfer impact assessments and supplementary measures where destination laws undermine EU-equivalent protection.",
  },
  {
    regulationCode: "EU_AI_ACT",
    articleRef: "EU AI Act Art. 4",
    heading: "AI Literacy Obligations",
    topic: "Governance & Training",
    content:
      "Both providers and deployers of AI systems must take reasonable measures to ensure a sufficient level of AI literacy among staff and other personnel operating or overseeing AI systems on their behalf, tailored to their technical background, role, and deployment context.",
  },
  {
    regulationCode: "EU_AI_ACT",
    articleRef: "EU AI Act Art. 5",
    heading: "Prohibited AI Practices",
    topic: "Prohibited Practices",
    content:
      "Strictly bans AI practices posing unacceptable risk, including subliminal or manipulative techniques causing significant harm, exploiting age or disability vulnerabilities, social scoring leading to detrimental treatment, untargeted scraping of facial images for recognition databases, workplace or educational emotion inference (with narrow medical/safety exceptions), and sensitive-attribute biometric categorization.",
  },
  {
    regulationCode: "EU_AI_ACT",
    articleRef: "EU AI Act Art. 6 & Annex III",
    heading: "High-Risk AI System Classification",
    topic: "Risk Classification",
    content:
      "AI systems are classified as high-risk if they serve as safety components in regulated products or fall within Annex III sensitive domains—including biometric identification, critical infrastructure, education/admissions, employment/HR screening, creditworthiness and essential services, law enforcement, migration, and judicial administration—unless a narrow non-material-influence exception applies and is documented.",
  },
  {
    regulationCode: "EU_AI_ACT",
    articleRef: "EU AI Act Art. 9-10",
    heading: "High-Risk AI Risk Management & Data Governance",
    topic: "Risk & Data Governance",
    content:
      "High-risk AI systems require a continuous lifecycle risk management framework that identifies, analyzes, and mitigates foreseeable risks and misuse. Training, validation, and testing datasets must follow strict governance covering provenance, relevance, representativeness, error reduction, and bias examination/mitigation.",
  },
  {
    regulationCode: "EU_AI_ACT",
    articleRef: "EU AI Act Art. 11-12",
    heading: "Technical Documentation & Automatic Logging",
    topic: "Documentation & Logging",
    content:
      "Providers of high-risk AI systems must prepare up-to-date technical documentation demonstrating regulatory conformity prior to market placement, and design systems with automatic event logging capable of recording operational traceability over the system's lifecycle.",
  },
  {
    regulationCode: "EU_AI_ACT",
    articleRef: "EU AI Act Art. 13-15",
    heading: "Transparency, Human Oversight & Robustness for High-Risk AI",
    topic: "Oversight & Security",
    content:
      "High-risk AI must include clear instructions for deployers explaining capabilities, limitations, accuracy metrics, and oversight measures; incorporate effective human-in-the-loop controls allowing operators to understand outputs, override decisions, or halt operation; and achieve appropriate accuracy, robustness, and cybersecurity against adversarial manipulation.",
  },
  {
    regulationCode: "EU_AI_ACT",
    articleRef: "EU AI Act Art. 26-27",
    heading: "Deployer Obligations & Fundamental Rights Impact Assessment",
    topic: "Deployer Duties",
    content:
      "Organizations deploying high-risk AI must follow provider instructions, assign competent human oversight, ensure input data relevance, monitor operation and report serious incidents, retain automatically generated logs for at least six months, inform workers before workplace AI deployment, and—for public bodies or certain banking/insurance deployers—complete a Fundamental Rights Impact Assessment (FRIA).",
  },
  {
    regulationCode: "EU_AI_ACT",
    articleRef: "EU AI Act Art. 50",
    heading: "Transparency for Chatbots, Deepfakes & Synthetic Content",
    topic: "AI Transparency",
    content:
      "Natural persons interacting directly with an AI system (such as a customer chatbot) must be informed they are interacting with AI unless obvious from context. Providers of generative AI must mark synthetic audio, image, video, or text outputs in a machine-readable format as artificially generated, and deployers of deepfakes or public-interest AI text must clearly disclose artificial generation.",
  },
  {
    regulationCode: "EU_AI_ACT",
    articleRef: "EU AI Act Art. 53",
    heading: "General-Purpose AI (GPAI) Model Obligations",
    topic: "GPAI Models",
    content:
      "Providers of general-purpose AI models must maintain technical documentation, supply downstream integrators with clear capability and limitation specs, adopt a policy complying with EU copyright law (including text-and-data-mining opt-outs), and publish a sufficiently detailed public summary of training data content.",
  },
];

export const AUDIT_CHECKLIST: AuditRequirement[] = [
  {
    key: "gdpr_lawful_basis",
    framework: "GDPR",
    title: "Lawful Basis & Purpose Limitation",
    articleRef: "GDPR Art. 5 & Art. 6",
    query: "lawful basis legal ground processing purposes consent legitimate interest contract",
    evaluationGuidance:
      "Check whether the client policy clearly maps processing purposes to specific GDPR Art. 6 legal bases and restricts secondary incompatible use.",
  },
  {
    key: "gdpr_transparency_retention",
    framework: "GDPR",
    title: "Privacy Notice Completeness & Data Retention",
    articleRef: "GDPR Art. 5(1)(e) & Art. 13-14",
    query: "retention period storage duration controller contact DPO supervisory authority complaint",
    evaluationGuidance:
      "Check if concrete retention periods/criteria, controller/DPO contact info, recipients, and right to lodge a complaint with a supervisory authority are disclosed.",
  },
  {
    key: "gdpr_subject_rights",
    framework: "GDPR",
    title: "Data Subject Rights & Withdrawal of Consent",
    articleRef: "GDPR Art. 7 & Art. 15-21",
    query: "data subject rights access erasure deletion portability rectification object withdraw consent",
    evaluationGuidance:
      "Verify that access, rectification, erasure, restriction, portability, objection, and easy consent withdrawal are explained with a clear mechanism and response timeline.",
  },
  {
    key: "gdpr_automated_decisions",
    framework: "GDPR",
    title: "Automated Decision-Making & Profiling Safeguards",
    articleRef: "GDPR Art. 22",
    query: "automated decision making profiling human review contest decision algorithm scoring",
    evaluationGuidance:
      "Check whether automated decision-making or profiling is disclosed and whether human review and the right to contest decisions are guaranteed.",
  },
  {
    key: "gdpr_processors_transfers",
    framework: "GDPR",
    title: "Sub-Processors & Cross-Border Transfers",
    articleRef: "GDPR Art. 28 & Art. 44-46",
    query: "international transfers outside EEA Standard Contractual Clauses SCC adequacy sub-processors DPA",
    evaluationGuidance:
      "Check if international transfers specify legal mechanisms (adequacy, SCCs) and whether vendor/sub-processor governance is addressed.",
  },
  {
    key: "gdpr_security_breach",
    framework: "GDPR",
    title: "Security Safeguards & 72-Hour Breach Notification",
    articleRef: "GDPR Art. 32 & Art. 33-34",
    query: "security encryption technical organizational measures data breach 72 hours incident notification",
    evaluationGuidance:
      "Verify concrete security controls (encryption, access controls) and whether breach reporting timelines (72h to regulator, prompt notice to individuals) are defined.",
  },
  {
    key: "ai_prohibited_practices",
    framework: "EU_AI_ACT",
    title: "Prohibited AI Practices Screening",
    articleRef: "EU AI Act Art. 5",
    query: "prohibited AI emotion recognition social scoring facial scraping biometric manipulation",
    evaluationGuidance:
      "Flag any mention of workplace/education emotion inference, social scoring, untargeted facial scraping, or lack of explicit bans on prohibited AI uses.",
  },
  {
    key: "ai_risk_classification",
    framework: "EU_AI_ACT",
    title: "High-Risk AI Classification & Governance",
    articleRef: "EU AI Act Art. 6, 9-10 & Annex III",
    query: "high-risk AI recruitment HR screening credit scoring risk management bias dataset governance",
    evaluationGuidance:
      "Check whether high-risk AI use cases (e.g., HR/hiring, credit, biometrics) are identified and governed by risk management and bias/data governance controls.",
  },
  {
    key: "ai_human_oversight_deployers",
    framework: "EU_AI_ACT",
    title: "Human Oversight, Logging & Deployer Duties",
    articleRef: "EU AI Act Art. 14 & Art. 26-27",
    query: "human oversight override AI logs monitoring six months workplace notice FRIA deployer",
    evaluationGuidance:
      "Check if human oversight, ability to override AI outputs, automatic log retention (minimum 6 months), and worker notice / FRIA obligations are addressed.",
  },
  {
    key: "ai_transparency_literacy",
    framework: "EU_AI_ACT",
    title: "AI Transparency Disclosures & Staff AI Literacy",
    articleRef: "EU AI Act Art. 4 & Art. 50",
    query: "AI chatbot disclosure synthetic content watermark deepfake AI literacy staff training",
    evaluationGuidance:
      "Verify whether users are informed when interacting with AI/chatbots, whether synthetic content is labeled, and whether staff AI literacy training is required.",
  },
];

export const SAMPLE_CLIENT_POLICY = `# NovaHire SaaS — Privacy & AI Usage Policy (Draft v1.2)

## 1. About Us
NovaHire Technologies Inc. ("NovaHire", "we") provides a cloud-based recruiting and talent screening platform to corporate customers in Europe and North America. For privacy inquiries, email info@novahire.example.

## 2. Data We Collect & How We Use It
We collect candidate resumes, contact details, interview video recordings, and usage telemetry. We use this data to operate our platform, improve our proprietary machine-learning models, and send promotional newsletters to candidates. By uploading a resume or creating an account, you agree to all uses described in this policy.

## 3. Automated Candidate Screening & AI Assistant
NovaHire uses an automated AI ranking engine to score and filter job applicants based on resume keywords and video interview facial expressions to detect candidate engagement and enthusiasm. Candidates interact with our automated "NovaBot" interview assistant during screening. Scores generated by the AI engine may automatically reject applicants who fall below a configured threshold without manual recruiter review.

## 4. Data Sharing & International Storage
All platform data is hosted on cloud servers located in the United States. We share candidate data with third-party analytics and cloud vendors as needed to deliver our services.

## 5. Data Retention
We retain candidate profiles, video recordings, and AI training logs indefinitely so we can continuously retrain our models and help employers rediscover past applicants.

## 6. Security
We take reasonable steps to protect user data using password-protected databases and HTTPS encryption in transit.

## 7. Your Rights
Users may email us to request updates to their profile information. We aim to respond to inquiries as soon as our support team has capacity.
`;
