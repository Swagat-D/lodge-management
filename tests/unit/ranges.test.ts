import { describe, expect, it } from "vitest";
import { AppError } from "@/lib/errors";
import { resolveRange } from "@/lib/reports/ranges";

const TZ = "Asia/Kolkata";
const NOW = new Date("2026-12-08T06:30:00Z");

describe("resolveRange", () => {
  it("this-month → 2026-12-01..2026-12-31 labelled December 2026", () => {
    expect(resolveRange("this-month", NOW, TZ)).toEqual({
      from: "2026-12-01",
      to: "2026-12-31",
      label: "December 2026",
    });
  });

  it("last-month → 2026-11-01..2026-11-30", () => {
    expect(resolveRange("last-month", NOW, TZ)).toEqual({
      from: "2026-11-01",
      to: "2026-11-30",
      label: "November 2026",
    });
  });

  it("this-year → 2026-01-01..2026-12-31; last-year → 2025", () => {
    expect(resolveRange("this-year", NOW, TZ)).toEqual({
      from: "2026-01-01",
      to: "2026-12-31",
      label: "2026",
    });
    expect(resolveRange("last-year", NOW, TZ)).toEqual({
      from: "2025-01-01",
      to: "2025-12-31",
      label: "2025",
    });
  });

  it("last-7-days → 2026-12-02..2026-12-08", () => {
    expect(resolveRange("last-7-days", NOW, TZ)).toMatchObject({
      from: "2026-12-02",
      to: "2026-12-08",
    });
  });

  it("custom > 366 days throws; from > to throws", () => {
    expect(() => resolveRange("custom", NOW, TZ, { from: "2025-01-01", to: "2026-12-31" })).toThrow(
      AppError,
    );
    expect(() => resolveRange("custom", NOW, TZ, { from: "2025-01-01", to: "2026-12-31" })).toThrow(
      /up to one year/,
    );

    expect(() => resolveRange("custom", NOW, TZ, { from: "2026-12-10", to: "2026-12-01" })).toThrow(
      AppError,
    );
    expect(() => resolveRange("custom", NOW, TZ, { from: "2026-12-10", to: "2026-12-01" })).toThrow(
      /up to one year/,
    );
  });

  it("month boundary uses lodge tz", () => {
    // 2026-11-30T19:00:00Z = 1 Dec 00:30 IST
    const boundary = new Date("2026-11-30T19:00:00Z");
    expect(resolveRange("this-month", boundary, TZ)).toEqual({
      from: "2026-12-01",
      to: "2026-12-31",
      label: "December 2026",
    });
  });
});
