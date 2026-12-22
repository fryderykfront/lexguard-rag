import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  chunkParsedPages,
  htmlToStructuredText,
  parseUploadedDocument,
} from "../chunker";

describe("htmlToStructuredText", () => {
  it("preserves h1-h4 headings as Markdown and decodes entities", () => {
    const html =
      "<h1>Privacy &amp; AI Policy</h1><p>We process &lt;data&gt; carefully.</p><h2>Section 2: Retention</h2><ul><li>30 days</li></ul>";
    const result = htmlToStructuredText(html);
    assert.match(result, /^# Privacy & AI Policy/m);
    assert.match(result, /We process <data> carefully\./);
    assert.match(result, /^## Section 2: Retention/m);
    assert.match(result, /^- 30 days/m);
  });
});

describe("chunkParsedPages", () => {
  it("tracks section headings and page numbers across chunks", () => {
    const pages = [
      {
        pageNumber: 1,
        text: "## Data Retention\n\nWe retain candidate records for 12 months unless deletion is requested earlier by the data subject under applicable EU law and internal retention schedules.\n\n## Security\n\nAll data is encrypted at rest.",
      },
      {
        pageNumber: 2,
        text: "Additional security controls include MFA and key rotation.",
      },
    ];

    const chunks = chunkParsedPages(pages, 120, 20);
    assert.ok(chunks.length >= 3);
    assert.equal(chunks[0].pageNumber, 1);
    assert.equal(chunks[0].sectionHeading, "Data Retention");
    assert.equal(chunks[chunks.length - 1].pageNumber, 2);
    assert.equal(chunks[chunks.length - 1].sectionHeading, "Security");
  });

  it("splits very long single paragraphs with overlap", () => {
    const longPara = "A".repeat(250);
    const chunks = chunkParsedPages([{ pageNumber: 1, text: longPara }], 100, 20);
    assert.ok(chunks.length >= 3);
    assert.equal(chunks[0].content.length, 100);
  });

  it("flushes short buffers before switching headings so prior text keeps its own heading", () => {
    const pages = [
      {
        pageNumber: 1,
        text: "§ 1 Postanowienia ogólne\n\nKrótki wstęp.\n\nArt. 14 Nadzór człowieka\n\nSystem AI podlega nadzorowi.",
      },
    ];
    const chunks = chunkParsedPages(pages, 950, 100);
    assert.equal(chunks.length, 2);
    assert.equal(chunks[0].sectionHeading, "§ 1 Postanowienia ogólne");
    assert.match(chunks[0].content, /Krótki wstęp/);
    assert.equal(chunks[1].sectionHeading, "Art. 14 Nadzór człowieka");
    assert.match(chunks[1].content, /nadzorowi/);
  });
});

describe("parseUploadedDocument", () => {
  it("parses UTF-8 markdown buffers", async () => {
    const md = "# Title\n\nBody paragraph for testing.";
    const { pages, totalChars } = await parseUploadedDocument(
      Buffer.from(md, "utf-8"),
      "policy.md",
      "text/markdown"
    );
    assert.equal(pages.length, 1);
    assert.equal(pages[0].pageNumber, 1);
    assert.equal(totalChars, md.length);
  });
});
