import { describe, expect, it } from "vitest";
import { mulberry32 } from "@/lib/seed/prng";

describe("prng", () => {
  it("mulberry32 is deterministic", () => {
    const a = mulberry32(42);
    const b = mulberry32(42);
    const sequenceA = Array.from({ length: 5 }, () => a());
    const sequenceB = Array.from({ length: 5 }, () => b());
    expect(sequenceA).toEqual(sequenceB);
    expect(sequenceA[0]).not.toBe(sequenceA[1]);
  });
});
