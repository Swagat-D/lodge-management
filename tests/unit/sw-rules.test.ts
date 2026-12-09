import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { classifyRequest, SW_STATIC_PREFIXES } from "@/lib/pwa/sw-rules";

const ORIGIN = "http://localhost:3100";

describe("sw-rules", () => {
  it("navigations are network-only", () => {
    expect(
      classifyRequest({
        url: `${ORIGIN}/dashboard`,
        method: "GET",
        mode: "navigate",
        origin: ORIGIN,
      }),
    ).toBe("navigate-network-only");
  });

  it("/_next/static is cache-first", () => {
    expect(
      classifyRequest({
        url: `${ORIGIN}/_next/static/chunks/app.js`,
        method: "GET",
        mode: "cors",
        origin: ORIGIN,
      }),
    ).toBe("static-cache-first");
  });

  it("/api/export passes through", () => {
    expect(
      classifyRequest({
        url: `${ORIGIN}/api/export?type=occupancy`,
        method: "GET",
        mode: "cors",
        origin: ORIGIN,
      }),
    ).toBe("passthrough");
  });

  it("RSC requests pass through", () => {
    expect(
      classifyRequest({
        url: `${ORIGIN}/dashboard?_rsc=1`,
        method: "GET",
        mode: "cors",
        origin: ORIGIN,
      }),
    ).toBe("passthrough");
    expect(
      classifyRequest({
        url: `${ORIGIN}/dashboard`,
        method: "GET",
        mode: "cors",
        headers: { RSC: "1" },
        origin: ORIGIN,
      }),
    ).toBe("passthrough");
  });

  it("/share/x passes through", () => {
    expect(
      classifyRequest({
        url: `${ORIGIN}/share/abc`,
        method: "GET",
        mode: "cors",
        origin: ORIGIN,
      }),
    ).toBe("passthrough");
  });

  it("POST passes through", () => {
    expect(
      classifyRequest({
        url: `${ORIGIN}/dashboard`,
        method: "POST",
        mode: "navigate",
        origin: ORIGIN,
      }),
    ).toBe("passthrough");
  });

  it("cross-origin passes through", () => {
    expect(
      classifyRequest({
        url: "https://example.com/icons/icon-192.png",
        method: "GET",
        mode: "cors",
        origin: ORIGIN,
      }),
    ).toBe("passthrough");
  });

  it("sw.js contains the same prefixes as sw-rules", () => {
    const sw = readFileSync("public/sw.js", "utf8");
    for (const prefix of SW_STATIC_PREFIXES) {
      expect(sw).toContain(prefix);
    }
    expect(sw).toContain("/api/");
    expect(sw).toContain("/share/");
    expect(sw).toContain("_rsc");
  });
});
