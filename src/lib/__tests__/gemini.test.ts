import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { toPgVector, withRetry } from "../gemini";

describe("toPgVector", () => {
  it("formats embedding arrays as pgvector literals", () => {
    assert.equal(toPgVector([0.1, -0.25, 1]), "[0.1,-0.25,1]");
  });
});

describe("withRetry", () => {
  it("retries transient 429 errors and resolves on success", async () => {
    let attempts = 0;
    const result = await withRetry(
      async () => {
        attempts++;
        if (attempts < 3) {
          const err = new Error("429 RESOURCE_EXHAUSTED");
          throw err;
        }
        return "ok";
      },
      3,
      5
    );
    assert.equal(result, "ok");
    assert.equal(attempts, 3);
  });

  it("does not retry non-transient 400 errors", async () => {
    let attempts = 0;
    await assert.rejects(
      () =>
        withRetry(
          async () => {
            attempts++;
            const err = Object.assign(new Error("Invalid argument"), {
              status: 400,
            });
            throw err;
          },
          3,
          5
        ),
      /Invalid argument/
    );
    assert.equal(attempts, 1);
  });
});
