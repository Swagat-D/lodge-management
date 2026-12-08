import { describe, expect, it } from "vitest";
import { createRateLimiter } from "@/lib/auth/rate-limit";

describe("rate-limit", () => {
  it("blocks after 5 failures", () => {
    const limiter = createRateLimiter({ max: 5, windowMs: 15 * 60_000 });
    for (let i = 0; i < 5; i += 1) {
      expect(limiter.check("a")).toBe(true);
      limiter.fail("a");
    }
    expect(limiter.check("a")).toBe(false);
  });

  it("unblocks after window", () => {
    let now = 1_000_000;
    const limiter = createRateLimiter({
      max: 5,
      windowMs: 1_000,
      now: () => now,
    });
    for (let i = 0; i < 5; i += 1) limiter.fail("b");
    expect(limiter.check("b")).toBe(false);
    now += 1_001;
    expect(limiter.check("b")).toBe(true);
  });

  it("reset clears", () => {
    const limiter = createRateLimiter({ max: 5, windowMs: 15 * 60_000 });
    for (let i = 0; i < 5; i += 1) limiter.fail("c");
    expect(limiter.check("c")).toBe(false);
    limiter.reset("c");
    expect(limiter.check("c")).toBe(true);
  });
});
