import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/reports/csv";

describe("toCsv", () => {
  it("quotes commas, quotes and newlines; uses CRLF; prefixes BOM", () => {
    const csv = toCsv(
      ["Name", "Note"],
      [
        ["Ada, Bob", 'Say "hi"'],
        ["Line\nBreak", null],
      ],
    );
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("\r\n");
    expect(csv).toContain('"Ada, Bob"');
    expect(csv).toContain('"Say ""hi"""');
    expect(csv).toContain('"Line\nBreak"');
  });

  it("guards CSV injection", () => {
    const csv = toCsv(["F"], [["=SUM(A1)"]]);
    expect(csv).toContain("'=SUM(A1)");
  });

  it("maps null to empty", () => {
    const csv = toCsv(["A", "B"], [[null, "x"]]);
    expect(csv).toContain(",x");
  });
});
