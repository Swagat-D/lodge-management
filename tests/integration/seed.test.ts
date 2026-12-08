import { describe, expect, it } from "vitest";
import { Floor } from "@/lib/db/models/floor";
import { Room } from "@/lib/db/models/room";
import { Session } from "@/lib/db/models/session";
import { Stay } from "@/lib/db/models/stay";
import { User } from "@/lib/db/models/user";
import { createSessionRecord } from "@/lib/services/auth";
import { seedDatabase } from "@/lib/seed";

describe("seed", () => {
  it("seed creates 3 users, 3 floors, 30 rooms, 4 active stays, 40 past stays", async () => {
    const counts = await seedDatabase({ now: new Date("2026-06-15T06:00:00.000Z") });
    expect(counts).toEqual({
      users: 3,
      floors: 3,
      rooms: 30,
      activeStays: 4,
      pastStays: 40,
    });
    expect(await User.countDocuments({})).toBe(3);
    expect(await Floor.countDocuments({})).toBe(3);
    expect(await Room.countDocuments({})).toBe(30);
    expect(await Stay.countDocuments({ status: "ACTIVE" })).toBe(4);
    expect(await Stay.countDocuments({ status: "CHECKED_OUT" })).toBe(40);
  });

  it("seed is idempotent", async () => {
    const now = new Date("2026-06-15T06:00:00.000Z");
    const first = await seedDatabase({ now });
    const second = await seedDatabase({ now });
    expect(second).toEqual(first);
    expect(await User.countDocuments({})).toBe(3);
    expect(await Room.countDocuments({})).toBe(30);
    expect(await Stay.countDocuments({ status: "ACTIVE" })).toBe(4);
    expect(await Stay.countDocuments({ status: "CHECKED_OUT" })).toBe(40);
  });

  it("keepUsers preserves user ids and sessions", async () => {
    await seedDatabase({ now: new Date("2026-06-15T06:00:00.000Z") });
    const admin = await User.findOne({ email: "admin@lodge.test" });
    expect(admin).toBeTruthy();
    await createSessionRecord(String(admin!._id));
    const beforeSessions = await Session.countDocuments({ userId: admin!._id });
    expect(beforeSessions).toBe(1);

    await seedDatabase({ now: new Date("2026-06-15T06:00:00.000Z"), keepUsers: true });
    const adminAfter = await User.findOne({ email: "admin@lodge.test" });
    expect(String(adminAfter!._id)).toBe(String(admin!._id));
    expect(await Session.countDocuments({ userId: admin!._id })).toBe(1);
  });

  it("no two stays in the same room overlap in time", async () => {
    await seedDatabase({ now: new Date("2026-06-15T06:00:00.000Z") });
    const stays = await Stay.find({}).lean();
    const byRoom = new Map<string, typeof stays>();
    for (const stay of stays) {
      const key = String(stay.roomId);
      const list = byRoom.get(key) ?? [];
      list.push(stay);
      byRoom.set(key, list);
    }

    for (const roomStays of byRoom.values()) {
      for (let i = 0; i < roomStays.length; i += 1) {
        for (let j = i + 1; j < roomStays.length; j += 1) {
          const a = roomStays[i]!;
          const b = roomStays[j]!;
          const aEnd = a.checkOutAt ?? a.expectedCheckOutAt;
          const bEnd = b.checkOutAt ?? b.expectedCheckOutAt;
          const overlaps = a.checkInAt < bEnd && b.checkInAt < aEnd;
          expect(overlaps).toBe(false);
        }
      }
    }
  });
});
