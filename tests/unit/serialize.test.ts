import { Types } from "mongoose";
import { describe, expect, it } from "vitest";
import { toId, toIso } from "@/lib/db/serialize";

describe("serialize", () => {
  it("toId converts ObjectId and string", () => {
    const id = new Types.ObjectId();
    expect(toId(id)).toBe(id.toHexString());
    expect(toId(id.toHexString())).toBe(id.toHexString());
  });

  it("toIso converts Date and string, null → null", () => {
    expect(toIso(null)).toBeNull();
    expect(toIso(undefined)).toBeNull();
    const date = new Date("2026-01-15T10:00:00.000Z");
    expect(toIso(date)).toBe("2026-01-15T10:00:00.000Z");
    expect(toIso("2026-01-15T10:00:00.000Z")).toBe("2026-01-15T10:00:00.000Z");
  });
});
