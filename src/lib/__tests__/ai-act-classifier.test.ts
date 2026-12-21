import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  classifyAiSystemDeterministic,
  DEFAULT_CLASSIFIER_ANSWERS,
} from "../ai-act-classifier";

const WS_ID = "ws-test-123";

describe("EU AI Act Risk Tier Classifier", () => {
  it("classifies Art. 5 prohibited practices as Prohibited with €35M/7% penalty", () => {
    const res = classifyAiSystemDeterministic(
      {
        ...DEFAULT_CLASSIFIER_ANSWERS,
        systemName: "NovaHire Emotion Tracker",
        operatorRole: "Deployer",
        prohibitedPractices: ["art5_1f_emotion_workplace_edu"],
        annexIIIDomains: ["annex3_4_employment"],
      },
      WS_ID,
      "en"
    );

    assert.equal(res.risk_tier, "Prohibited");
    assert.match(res.penalty_tier, /35M/);
    assert.ok(
      res.triggered_provisions.some((p) => p.articleRef === "EU AI Act Art. 5(1)(f)")
    );
    assert.ok(res.obligations.some((o) => o.articleRef === "EU AI Act Art. 5"));
  });

  it("classifies Annex III employment screening as High-Risk with role-specific obligations", () => {
    const providerRes = classifyAiSystemDeterministic(
      {
        ...DEFAULT_CLASSIFIER_ANSWERS,
        systemName: "CV Ranker Pro",
        operatorRole: "Provider",
        annexIIIDomains: ["annex3_4_employment"],
      },
      WS_ID,
      "en"
    );

    assert.equal(providerRes.risk_tier, "High-Risk");
    assert.match(providerRes.compliance_deadline, /2 Aug 2026/);
    assert.ok(
      providerRes.obligations.some((o) => o.articleRef.includes("Art. 9–11"))
    );

    const deployerRes = classifyAiSystemDeterministic(
      {
        ...DEFAULT_CLASSIFIER_ANSWERS,
        systemName: "CV Ranker Pro",
        operatorRole: "Deployer",
        annexIIIDomains: ["annex3_4_employment"],
      },
      WS_ID,
      "en"
    );

    assert.equal(deployerRes.risk_tier, "High-Risk");
    assert.ok(
      deployerRes.obligations.some((o) => o.articleRef === "EU AI Act Art. 26")
    );
  });

  it("allows Art. 6(3) derogation when no profiling occurs, downgrading to Limited-Risk", () => {
    const res = classifyAiSystemDeterministic(
      {
        ...DEFAULT_CLASSIFIER_ANSWERS,
        systemName: "Resume Formatting Helper",
        operatorRole: "Provider",
        annexIIIDomains: ["annex3_4_employment"],
        art6DerogationClaimed: true,
        profilesNaturalPersons: false,
      },
      WS_ID,
      "en"
    );

    assert.equal(res.risk_tier, "Limited-Risk");
    assert.equal(res.art6_derogation_claimed, true);
    assert.ok(
      res.obligations.some((o) => o.articleRef.includes("Art. 6(4)"))
    );
  });

  it("bars Art. 6(3) derogation when profiling natural persons (remains High-Risk)", () => {
    const res = classifyAiSystemDeterministic(
      {
        ...DEFAULT_CLASSIFIER_ANSWERS,
        systemName: "Candidate Scorer",
        operatorRole: "Provider",
        annexIIIDomains: ["annex3_4_employment"],
        art6DerogationClaimed: true,
        profilesNaturalPersons: true,
      },
      WS_ID,
      "en"
    );

    assert.equal(res.risk_tier, "High-Risk");
    assert.equal(res.art6_derogation_claimed, false);
    assert.ok(
      res.triggered_provisions.some((p) =>
        p.articleRef.includes("Art. 6(3) subpara. 3")
      )
    );
  });

  it("classifies Annex I safety components as High-Risk with 2 Aug 2027 deadline", () => {
    const res = classifyAiSystemDeterministic(
      {
        ...DEFAULT_CLASSIFIER_ANSWERS,
        systemName: "Surgical Robot Vision",
        operatorRole: "Provider",
        annexISafetyComponent: true,
      },
      WS_ID,
      "en"
    );

    assert.equal(res.risk_tier, "High-Risk");
    assert.match(res.compliance_deadline, /2 Aug 2027/);
  });

  it("classifies Art. 50 chatbots as Limited-Risk and adds GPAI systemic obligations when flagged", () => {
    const res = classifyAiSystemDeterministic(
      {
        ...DEFAULT_CLASSIFIER_ANSWERS,
        systemName: "SupportBot Frontier",
        operatorRole: "Provider",
        transparencyTriggers: ["art50_1_human_interaction"],
        gpaiFlag: "gpai_systemic",
      },
      WS_ID,
      "en"
    );

    assert.equal(res.risk_tier, "Limited-Risk");
    assert.equal(res.gpai_flag, "gpai_systemic");
    assert.ok(res.obligations.some((o) => o.articleRef === "EU AI Act Art. 50"));
    assert.ok(res.obligations.some((o) => o.articleRef === "EU AI Act Art. 53"));
    assert.ok(
      res.obligations.some((o) => o.articleRef === "EU AI Act Art. 51 & Art. 55")
    );
  });

  it("classifies systems with no triggers as Minimal-Risk with Art. 4 AI Literacy in Polish", () => {
    const res = classifyAiSystemDeterministic(
      {
        ...DEFAULT_CLASSIFIER_ANSWERS,
        systemName: "Filtr Spamu",
        operatorRole: "Deployer",
      },
      WS_ID,
      "pl"
    );

    assert.equal(res.risk_tier, "Minimal-Risk");
    assert.match(res.summary, /MINIMALNEGO RYZYKA/);
    assert.ok(res.obligations.some((o) => o.articleRef === "EU AI Act Art. 4"));
    assert.ok(res.obligations.some((o) => o.articleRef === "EU AI Act Art. 95"));
  });
});
