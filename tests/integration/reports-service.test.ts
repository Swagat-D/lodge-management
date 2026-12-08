import { describe, expect, it } from "vitest";
import { hashPassword } from "@/lib/auth/password";
import { Floor } from "@/lib/db/models/floor";
import { Room } from "@/lib/db/models/room";
import { Settings } from "@/lib/db/models/settings";
import { Stay } from "@/lib/db/models/stay";
import { User } from "@/lib/db/models/user";
import { getGuestRegister, getOccupancyReport, getStayLedger } from "@/lib/services/reports";

const TZ = "Asia/Kolkata";
const NOW = new Date("2026-03-20T06:30:00Z");

function guests(count: number, prefix: string) {
  return Array.from({ length: count }, (_, i) => ({
    fullName: `${prefix} Guest ${i + 1}`,
    phone: `98765${String(prefix.charCodeAt(0)).padStart(3, "0")}${i}`,
    idType: "AADHAAR" as const,
    idNumber: `${prefix}${i + 1}`,
    isPrimary: i === 0,
    nationality: "Indian",
  }));
}

async function seedFixture() {
  await Settings.create({ key: "lodge", timezone: TZ, lodgeName: "Fixture Lodge" });

  const user = await User.create({
    name: "Admin",
    email: `reports-${Date.now()}@lodge.test`,
    passwordHash: await hashPassword("Password123!"),
    role: "ADMIN",
    isActive: true,
  });
  const actorId = user._id;

  const first = await Floor.create({ name: "First", level: 1, sortOrder: 1 });
  const second = await Floor.create({ name: "Second", level: 2, sortOrder: 2 });

  const r1 = await Room.create({
    number: "R1",
    floorId: first._id,
    type: "DOUBLE",
    capacity: 4,
    amenities: [],
    sortOrder: 1,
  });
  const r2 = await Room.create({
    number: "R2",
    floorId: first._id,
    type: "DOUBLE",
    capacity: 4,
    amenities: [],
    sortOrder: 2,
  });
  const r3 = await Room.create({
    number: "R3",
    floorId: second._id,
    type: "DOUBLE",
    capacity: 4,
    amenities: [],
    sortOrder: 3,
  });
  const r4 = await Room.create({
    number: "R4",
    floorId: second._id,
    type: "DOUBLE",
    capacity: 4,
    amenities: [],
    sortOrder: 4,
  });

  const base = {
    createdBy: actorId,
    expectedCheckOutAt: new Date("2026-03-15T05:00:00Z"),
  };

  await Stay.create([
    {
      ...base,
      roomId: r1._id,
      status: "CHECKED_OUT",
      checkInAt: new Date("2026-03-01T08:30:00Z"),
      checkOutAt: new Date("2026-03-04T05:00:00Z"),
      guests: guests(2, "A"),
    },
    {
      ...base,
      roomId: r2._id,
      status: "CHECKED_OUT",
      checkInAt: new Date("2026-02-27T12:00:00Z"),
      checkOutAt: new Date("2026-03-02T04:30:00Z"),
      guests: guests(1, "B"),
    },
    {
      ...base,
      roomId: r1._id,
      status: "CHECKED_OUT",
      checkInAt: new Date("2026-03-04T09:00:00Z"),
      checkOutAt: new Date("2026-03-04T12:00:00Z"),
      guests: guests(1, "C"),
    },
    {
      ...base,
      roomId: r3._id,
      status: "CHECKED_OUT",
      checkInAt: new Date("2026-03-09T20:00:00Z"),
      checkOutAt: new Date("2026-03-12T05:00:00Z"),
      guests: guests(3, "D"),
    },
    {
      ...base,
      roomId: r4._id,
      status: "CANCELLED",
      checkInAt: new Date("2026-03-05T08:00:00Z"),
      checkOutAt: new Date("2026-03-05T08:00:00Z"),
      guests: guests(2, "E"),
    },
    {
      ...base,
      roomId: r2._id,
      status: "ACTIVE",
      checkInAt: new Date("2026-03-08T08:00:00Z"),
      guests: guests(2, "F"),
    },
  ]);
}

describe("reports service", () => {
  it("getOccupancyReport returns the same totals as the golden fixture", async () => {
    await seedFixture();
    const report = await getOccupancyReport({ from: "2026-03-01", to: "2026-03-10" }, NOW);
    expect(report.totals).toMatchObject({
      roomNights: 9,
      guestNights: 17,
      avgOccupancyPct: 22.5,
      peakDay: "2026-03-01",
      checkIns: 4,
      checkOuts: 3,
      avgLengthOfStay: 2.3,
    });
    expect(report.days.map((d) => d.occupiedRooms)).toEqual([2, 1, 1, 1, 0, 0, 0, 1, 1, 2]);
  });

  it("getGuestRegister returns one row per guest (9 rows, E excluded)", async () => {
    await seedFixture();
    const rows = await getGuestRegister({ from: "2026-03-01", to: "2026-03-10" });
    expect(rows).toHaveLength(9);
    expect(rows.every((row) => !row.fullName.startsWith("E "))).toBe(true);
  });

  it("getStayLedger returns 5 rows", async () => {
    await seedFixture();
    const rows = await getStayLedger({ from: "2026-03-01", to: "2026-03-10" });
    expect(rows).toHaveLength(5);
  });
});
