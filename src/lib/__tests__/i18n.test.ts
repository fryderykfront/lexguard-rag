import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  formatSeverityLabel,
  formatStatusLabel,
  TRANSLATIONS,
} from "../i18n";

describe("i18n translations", () => {
  it("has identical keys in en and pl dictionaries", () => {
    const enKeys = Object.keys(TRANSLATIONS.en).sort();
    const plKeys = Object.keys(TRANSLATIONS.pl).sort();
    assert.deepEqual(plKeys, enKeys);
  });

  it("formats status and severity labels in Polish and English", () => {
    assert.equal(formatStatusLabel("Conflict", "en"), "Conflict");
    assert.equal(formatStatusLabel("Conflict", "pl"), "Konflikt");
    assert.equal(formatStatusLabel("Compliant", "pl"), "Zgodne");
    assert.equal(formatSeverityLabel("High", "en"), "High Risk");
    assert.equal(formatSeverityLabel("High", "pl"), "Wysokie ryzyko");
  });
});
