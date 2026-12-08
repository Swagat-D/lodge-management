import { afterEach, describe, expect, it } from "vitest";
import { POST } from "@/app/api/test-reset/route";

describe("test-reset route", () => {
  const previous = process.env.E2E;

  afterEach(() => {
    if (previous === undefined) {
      delete process.env.E2E;
    } else {
      process.env.E2E = previous;
    }
  });

  it("returns 404 when E2E is not set", async () => {
    delete process.env.E2E;
    const response = await POST(new Request("http://localhost/api/test-reset", { method: "POST" }));
    expect(response.status).toBe(404);
  });
});
