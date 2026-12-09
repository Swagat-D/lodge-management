import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import { computeOccupancy, type ReportRoom, type ReportStay } from "@/lib/reports/occupancy";
import { buildOccupancyExport } from "@/lib/reports/export-builders";
import { toXlsxBuffer } from "@/lib/reports/xlsx";

const TZ = "Asia/Kolkata";
const NOW = new Date("2026-03-20T06:30:00Z");

const rooms: ReportRoom[] = [
  { id: "R1", number: "R1", floorId: "F1", floorName: "First" },
  { id: "R2", number: "R2", floorId: "F1", floorName: "First" },
  { id: "R3", number: "R3", floorId: "F2", floorName: "Second" },
  { id: "R4", number: "R4", floorId: "F2", floorName: "Second" },
];

const stays: ReportStay[] = [
  {
    id: "A",
    roomId: "R1",
    status: "CHECKED_OUT",
    checkInAt: new Date("2026-03-01T08:30:00Z"),
    checkOutAt: new Date("2026-03-04T05:00:00Z"),
    guestCount: 2,
  },
  {
    id: "B",
    roomId: "R2",
    status: "CHECKED_OUT",
    checkInAt: new Date("2026-02-27T12:00:00Z"),
    checkOutAt: new Date("2026-03-02T04:30:00Z"),
    guestCount: 1,
  },
  {
    id: "C",
    roomId: "R1",
    status: "CHECKED_OUT",
    checkInAt: new Date("2026-03-04T09:00:00Z"),
    checkOutAt: new Date("2026-03-04T12:00:00Z"),
    guestCount: 1,
  },
  {
    id: "D",
    roomId: "R3",
    status: "CHECKED_OUT",
    checkInAt: new Date("2026-03-09T20:00:00Z"),
    checkOutAt: new Date("2026-03-12T05:00:00Z"),
    guestCount: 3,
  },
  {
    id: "E",
    roomId: "R4",
    status: "CANCELLED",
    checkInAt: new Date("2026-03-05T08:00:00Z"),
    checkOutAt: new Date("2026-03-05T08:00:00Z"),
    guestCount: 2,
  },
  {
    id: "F",
    roomId: "R2",
    status: "ACTIVE",
    checkInAt: new Date("2026-03-08T08:00:00Z"),
    checkOutAt: null,
    guestCount: 2,
  },
];

describe("toXlsxBuffer", () => {
  it("writes sheets with bold headers and numeric occupancy %", async () => {
    const report = computeOccupancy({
      stays,
      rooms,
      from: "2026-03-01",
      to: "2026-03-10",
      now: NOW,
      tz: TZ,
    });
    const doc = buildOccupancyExport(report, {
      lodgeName: "Fixture Lodge",
      periodLabel: "1 – 10 Mar 2026",
      from: "2026-03-01",
      to: "2026-03-10",
      generatedAt: NOW,
      timezone: TZ,
    });
    const buf = await toXlsxBuffer(doc);
    const wb = new ExcelJS.Workbook();
    // exceljs typings expect an older Node Buffer shape
    await wb.xlsx.load(Buffer.from(buf) as never);

    expect(wb.worksheets.map((s) => s.name)).toEqual(["Summary", "Daily", "By floor", "By room"]);

    const daily = wb.getWorksheet("Daily")!;
    expect(daily.rowCount).toBe(11); // header + 10
    const headerCell = daily.getRow(1).getCell(1);
    expect(headerCell.font?.bold).toBe(true);

    const occCell = daily.getRow(2).getCell(4);
    expect(typeof occCell.value).toBe("number");
  });
});
