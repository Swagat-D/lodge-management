import { describe, expect, it } from "vitest";
import { assertSeedAllowed } from "@/lib/seed/assert-seed-allowed";

describe("assertSeedAllowed", () => {
  it("allows non-production", () => {
    expect(() => assertSeedAllowed({ NODE_ENV: "development" }, [])).not.toThrow();
    expect(() => assertSeedAllowed({ NODE_ENV: "test" }, [])).not.toThrow();
  });

  it("blocks production without --force", () => {
    expect(() => assertSeedAllowed({ NODE_ENV: "production" }, [])).toThrow(/Refusing to seed/);
  });

  it("allows production with --force", () => {
    expect(() =>
      assertSeedAllowed({ NODE_ENV: "production" }, ["node", "seed.ts", "--force"]),
    ).not.toThrow();
  });
});
