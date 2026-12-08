import { describe, expect, it } from "vitest";
import { computeOccupancy, type ReportRoom, type ReportStay } from "@/lib/reports/occupancy";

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

describe("computeOccupancy golden fixture", () => {
  const report = computeOccupancy({
    stays,
    rooms,
    from: "2026-03-01",
    to: "2026-03-10",
    now: NOW,
    tz: TZ,
  });

  it("per-day occupiedRooms and guestCount", () => {
    expect(report.days.map((d) => d.occupiedRooms)).toEqual([2, 1, 1, 1, 0, 0, 0, 1, 1, 2]);
    expect(report.days.map((d) => d.guestCount)).toEqual([3, 2, 2, 1, 0, 0, 0, 2, 2, 5]);
  });

  it("totals match hand-computed numbers", () => {
    expect(report.clippedToToday).toBe(false);
    expect(report.totals).toMatchObject({
      roomNights: 9,
      guestNights: 17,
      avgOccupancyPct: 22.5,
      peakDay: "2026-03-01",
      checkIns: 4,
      checkOuts: 3,
      avgLengthOfStay: 2.3,
      totalRooms: 4,
      days: 10,
    });
  });

  it("byRoom and byFloor breakdowns", () => {
    const byNumber = Object.fromEntries(report.byRoom.map((r) => [r.roomNumber, r]));
    expect(byNumber.R1).toMatchObject({ nights: 4, utilisationPct: 40 });
    expect(byNumber.R2).toMatchObject({ nights: 4, utilisationPct: 40 });
    expect(byNumber.R3).toMatchObject({ nights: 1, utilisationPct: 10 });
    expect(byNumber.R4).toMatchObject({ nights: 0, utilisationPct: 0 });

    const byFloor = Object.fromEntries(report.byFloor.map((f) => [f.floorName, f]));
    expect(byFloor.First.roomNights).toBe(8);
    expect(byFloor.Second.roomNights).toBe(1);
  });

  it("window extending past today is clipped", () => {
    const clipped = computeOccupancy({
      stays,
      rooms,
      from: "2026-03-01",
      to: "2026-03-31",
      now: NOW,
      tz: TZ,
    });
    expect(clipped.clippedToToday).toBe(true);
    expect(clipped.to).toBe("2026-03-20");
    expect(clipped.days.at(-1)?.date).toBe("2026-03-20");
  });

  it("zero rooms gives 0% without NaN", () => {
    const empty = computeOccupancy({
      stays: [],
      rooms: [],
      from: "2026-03-01",
      to: "2026-03-10",
      now: NOW,
      tz: TZ,
    });
    expect(empty.totals.avgOccupancyPct).toBe(0);
    expect(empty.days.every((d) => d.occupancyPct === 0)).toBe(true);
    expect(Number.isNaN(empty.totals.avgOccupancyPct)).toBe(false);
  });

  it("stay D counts on 10 Mar, not 9 Mar (timezone trap)", () => {
    const mar9 = report.days.find((d) => d.date === "2026-03-09")!;
    const mar10 = report.days.find((d) => d.date === "2026-03-10")!;
    expect(mar9.occupiedRooms).toBe(1); // only F on R2
    expect(mar10.occupiedRooms).toBe(2); // F + D
    expect(mar10.guestCount).toBe(5);
  });
});
