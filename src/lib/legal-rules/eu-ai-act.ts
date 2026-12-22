/**
 * Versioned EU AI Act regulatory rules & statutory deadlines metadata.
 * Keeping legal dates and amendment provenance in a dedicated data module
 * makes updates auditable without modifying classifier decision logic.
 */
export interface RegulatoryRuleMetadata {
  version: string;
  baseAct: string;
  sourceUrl: string;
  lastVerified: string;
  deadlines: {
    prohibitedPractices: { en: string; pl: string; iso: string };
    aiLiteracy: { en: string; pl: string; iso: string };
    gpai: { en: string; pl: string; iso: string };
    highRiskAnnexIII: { en: string; pl: string; iso: string };
    highRiskAnnexI: { en: string; pl: string; iso: string };
    transparencyArt50: { en: string; pl: string; iso: string };
  };
  notes: string;
}

export const EU_AI_ACT_RULES: RegulatoryRuleMetadata = {
  version: "2024/1689-v1",
  baseAct: "Regulation (EU) 2024/1689 (EU AI Act)",
  sourceUrl: "https://eur-lex.europa.eu/eli/reg/2024/1689/oj",
  lastVerified: "2026-12-22",
  deadlines: {
    prohibitedPractices: {
      en: "In force since 2 Feb 2025",
      pl: "Obowiązuje od 2 lutego 2025 r.",
      iso: "2025-02-02",
    },
    aiLiteracy: {
      en: "In force since 2 Feb 2025",
      pl: "Obowiązuje od 2 lutego 2025 r.",
      iso: "2025-02-02",
    },
    gpai: {
      en: "In force since 2 Aug 2025",
      pl: "Obowiązuje od 2 sierpnia 2025 r.",
      iso: "2025-08-02",
    },
    highRiskAnnexIII: {
      en: "2 Aug 2026 (Annex III)",
      pl: "2 sierpnia 2026 r. (Załącznik III)",
      iso: "2026-08-02",
    },
    highRiskAnnexI: {
      en: "2 Aug 2027 (Annex I)",
      pl: "2 sierpnia 2027 r. (Załącznik I)",
      iso: "2027-08-02",
    },
    transparencyArt50: {
      en: "2 Aug 2026",
      pl: "2 sierpnia 2026 r.",
      iso: "2026-08-02",
    },
  },
  notes:
    "Verify against the latest Official Journal consolidated text (including any Digital Omnibus amendments to Annex I/III application dates or Art. 5 prohibitions) before relying on deadlines in client advice.",
};
