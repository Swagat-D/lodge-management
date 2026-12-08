import mongoose from "mongoose";
import { describe, expect, it } from "vitest";
import { Floor } from "@/lib/db/models/floor";
import { Room } from "@/lib/db/models/room";
import { SEED_EXPECTED_KPIS, SEED_PII_STRINGS } from "@/lib/seed/data";
import { seedDatabase } from "@/lib/seed";
import { getDashboard } from "@/lib/services/dashboard";

const FIXED_NOW = new Date("2026-06-15T06:00:00.000Z");

describe("dashboard service", () => {
  it("kpis match SEED_EXPECTED_KPIS", async () => {
    await seedDatabase({ now: FIXED_NOW });
    const data = await getDashboard({ mode: "full", now: FIXED_NOW });
    expect(data.kpis).toEqual(SEED_EXPECTED_KPIS);
  });

  it("room 103 is DUE_OUT, 304 MAINTENANCE, 101 OCCUPIED, 102 AVAILABLE", async () => {
    await seedDatabase({ now: FIXED_NOW });
    const data = await getDashboard({ mode: "full", now: FIXED_NOW });
    const byNumber = new Map(
      data.floors.flatMap((floor) => floor.rooms.map((room) => [room.number, room] as const)),
    );

    expect(byNumber.get("103")?.status).toBe("DUE_OUT");
    expect(byNumber.get("304")?.status).toBe("MAINTENANCE");
    expect(byNumber.get("101")?.status).toBe("OCCUPIED");
    expect(byNumber.get("102")?.status).toBe("AVAILABLE");
  });

  it("restricted mode output contains no SEED_PII_STRINGS", async () => {
    await seedDatabase({ now: FIXED_NOW });
    const data = await getDashboard({ mode: "restricted", now: FIXED_NOW });
    const json = JSON.stringify(data);
    for (const value of SEED_PII_STRINGS) {
      expect(json.includes(value), `leaked: ${value}`).toBe(false);
    }
  });

  it("full mode includes the primary guest name for 101", async () => {
    await seedDatabase({ now: FIXED_NOW });
    const data = await getDashboard({ mode: "full", now: FIXED_NOW });
    expect(data.mode).toBe("full");
    if (data.mode !== "full") return;
    const room101 = data.floors
      .flatMap((floor) => floor.rooms)
      .find((room) => room.number === "101");
    expect(room101?.stay?.primaryGuestName).toBe("Aarav Sharma");
  });

  it("archived rooms and floors are excluded", async () => {
    await seedDatabase({ now: FIXED_NOW });
    const floor = await Floor.findOne({ name: "Third" });
    expect(floor).toBeTruthy();
    await Floor.updateOne({ _id: floor!._id }, { $set: { isArchived: true } });
    await Room.updateOne({ number: "102" }, { $set: { isArchived: true } });

    const data = await getDashboard({ mode: "full", now: FIXED_NOW });
    expect(data.floors.some((item) => item.name === "Third")).toBe(false);
    const numbers = data.floors.flatMap((item) => item.rooms.map((room) => room.number));
    expect(numbers).not.toContain("102");
    expect(numbers).not.toContain("301");
    expect(data.kpis.totalRooms).toBe(21);
  });

  it("uses at most 4 DB queries", async () => {
    await seedDatabase({ now: FIXED_NOW });

    const ops: string[] = [];
    const previous = mongoose.get("debug");
    mongoose.set("debug", (collectionName: string, methodName: string) => {
      ops.push(`${collectionName}.${methodName}`);
    });

    try {
      await getDashboard({ mode: "full", now: FIXED_NOW });
    } finally {
      mongoose.set("debug", previous ?? false);
    }

    expect(ops.length).toBeLessThanOrEqual(4);
  });
});
