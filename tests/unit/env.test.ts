import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { getEnv, resetEnvCache } from "@/lib/env";

const ORIGINAL_ENV = { ...process.env };

beforeEach(() => {
  resetEnvCache();
  process.env = { ...ORIGINAL_ENV };
  delete process.env.MONGODB_URI;
  delete process.env.SEED_SUPERADMIN_EMAIL;
  delete process.env.SEED_SUPERADMIN_PASSWORD;
  delete process.env.SESSION_TTL_DAYS;
});

afterEach(() => {
  resetEnvCache();
  process.env = { ...ORIGINAL_ENV };
});

describe("getEnv", () => {
  it("getEnv throws listing MONGODB_URI when missing", () => {
    expect(() => getEnv()).toThrow(/Invalid environment:.*MONGODB_URI/);
  });

  it("getEnv applies defaults for SESSION_TTL_DAYS and seed vars", () => {
    process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/lodge";
    const env = getEnv();
    expect(env.SESSION_TTL_DAYS).toBe(7);
    expect(env.SEED_SUPERADMIN_EMAIL).toBe("superadmin@lodge.test");
    expect(env.SEED_SUPERADMIN_PASSWORD).toBe("Password123!");
  });

  it("getEnv caches the parsed result", () => {
    process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/lodge";
    const first = getEnv();
    process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/changed";
    const second = getEnv();
    expect(second).toBe(first);
    expect(second.MONGODB_URI).toBe("mongodb://127.0.0.1:27017/lodge");
  });
});
