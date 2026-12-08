import { describe, expect, it } from "vitest";
import { Room } from "@/lib/db/models/room";
import { Stay } from "@/lib/db/models/stay";
import { User } from "@/lib/db/models/user";
import { SEED_PII_STRINGS } from "@/lib/seed/data";
import { seedDatabase } from "@/lib/seed";
import { getToday } from "@/lib/services/today";

const FIXED_NOW = new Date("2026-06-15T06:00:00.000Z");
const DAY = 24 * 60 * 60 * 1000;

async function insertStay(roomNumber: string, checkInAt: Date, expectedCheckOutAt: Date) {
  const room = await Room.findOne({ number: roomNumber });
  const admin = await User.findOne({ email: "admin@lodge.test" });
  if (!room || !admin) throw new Error("seed missing room or admin");
  await Stay.create({
    roomId: room._id,
    status: "ACTIVE",
    checkInAt,
    expectedCheckOutAt,
    guests: [
      {
        fullName: "Late Guest",
        phone: "9000000099",
        idType: "OTHER",
        idNumber: "LATE1",
        isPrimary: true,
      },
    ],
    createdBy: admin._id,
  });
}

describe("today", () => {
  it("room 103 is dueToday", async () => {
    await seedDatabase({ now: FIXED_NOW });
    const today = await getToday({ mode: "full", now: FIXED_NOW });
    expect(today.mode).toBe("full");
    if (today.mode !== "full") return;
    expect(today.dueToday.map((row) => row.roomNumber)).toContain("103");
  });

  it("insert an overdue stay → appears in overdue", async () => {
    await seedDatabase({ now: FIXED_NOW });
    await insertStay(
      "105",
      new Date(FIXED_NOW.getTime() - 3 * DAY),
      new Date(FIXED_NOW.getTime() - DAY),
    );
    const today = await getToday({ mode: "full", now: FIXED_NOW });
    expect(today.mode).toBe("full");
    if (today.mode !== "full") return;
    expect(today.overdue.map((row) => row.roomNumber)).toContain("105");
  });

  it("arrivedToday includes 203 (checked in 3h ago)", async () => {
    await seedDatabase({ now: FIXED_NOW });
    const today = await getToday({ mode: "full", now: FIXED_NOW });
    expect(today.mode).toBe("full");
    if (today.mode !== "full") return;
    expect(today.arrivedToday.map((row) => row.roomNumber)).toContain("203");
  });

  it("restricted mode returns counts and JSON contains no SEED_PII_STRINGS", async () => {
    await seedDatabase({ now: FIXED_NOW });
    const today = await getToday({ mode: "restricted", now: FIXED_NOW });
    expect(today.mode).toBe("restricted");
    if (today.mode !== "restricted") return;
    expect(today.counts.dueToday).toBeGreaterThan(0);
    const json = JSON.stringify(today);
    for (const value of SEED_PII_STRINGS) {
      expect(json.includes(value), `leaked: ${value}`).toBe(false);
    }
  });

  it("timezone: a stay due 00:30 IST tomorrow is not dueToday", async () => {
    await seedDatabase({ now: FIXED_NOW });
    // 00:30 IST on 16 Jun 2026 is 19:00 UTC on 15 Jun — still "today" in UTC.
    await insertStay(
      "105",
      new Date(FIXED_NOW.getTime() - 2 * 60 * 60 * 1000),
      new Date("2026-06-15T19:00:00.000Z"),
    );
    const today = await getToday({ mode: "full", now: FIXED_NOW });
    expect(today.mode).toBe("full");
    if (today.mode !== "full") return;
    expect(today.dueToday.map((row) => row.roomNumber)).not.toContain("105");
    expect(today.overdue.map((row) => row.roomNumber)).not.toContain("105");
  });
});
