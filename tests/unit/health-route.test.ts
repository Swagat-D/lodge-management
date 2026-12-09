import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db/connect", () => ({
  connectDB: vi.fn(),
}));

import { connectDB } from "@/lib/db/connect";
import { GET } from "@/app/api/health/route";

const connectDBMock = vi.mocked(connectDB);

describe("health route", () => {
  beforeEach(() => {
    connectDBMock.mockReset();
  });

  it("returns ok when the database is up", async () => {
    connectDBMock.mockResolvedValue({} as never);
    const response = await GET();
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ ok: true, db: "up" });
  });

  it("returns 503 when the database is down", async () => {
    connectDBMock.mockRejectedValue(new Error("connection failed"));
    const response = await GET();
    expect(response.status).toBe(503);
    await expect(response.json()).resolves.toEqual({ ok: false, db: "down" });
  });
});
