import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { checkRateLimit, resetRateLimitStore } from "../rate-limit";

describe("checkRateLimit", () => {
  beforeEach(() => {
    resetRateLimitStore();
  });

  it("allows requests within the window and blocks once exceeded", () => {
    const cfg = { limit: 2, windowMs: 10_000 };
    const t0 = 1_000_000;

    const r1 = checkRateLimit("chat:1.2.3.4", cfg, t0);
    assert.equal(r1.allowed, true);
    assert.equal(r1.remaining, 1);

    const r2 = checkRateLimit("chat:1.2.3.4", cfg, t0 + 1000);
    assert.equal(r2.allowed, true);
    assert.equal(r2.remaining, 0);

    const r3 = checkRateLimit("chat:1.2.3.4", cfg, t0 + 2000);
    assert.equal(r3.allowed, false);
    assert.ok(r3.retryAfterSeconds >= 8);

    // After window slides past t0, a new request is allowed
    const r4 = checkRateLimit("chat:1.2.3.4", cfg, t0 + 10_001);
    assert.equal(r4.allowed, true);
  });
});
