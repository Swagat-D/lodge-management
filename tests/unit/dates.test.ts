import { describe, expect, it } from "vitest";
import { formatDate, formatDateTime, formatShortDate } from "@/lib/utils/dates";

describe("dates", () => {
  it("formats in Asia/Kolkata not UTC", () => {
    const iso = "2026-12-12T20:00:00Z";
    expect(formatShortDate(iso, "Asia/Kolkata")).toBe("13 Dec");
    expect(formatDate(iso, "Asia/Kolkata")).toBe("13 Dec 2026");
    expect(formatDateTime(iso, "Asia/Kolkata")).toBe("13 Dec 2026, 1:30 AM");
  });
});
