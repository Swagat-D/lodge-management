import { describe, expect, it } from "vitest";
import { hashPassword } from "@/lib/auth/password";
import { AuditLog } from "@/lib/db/models/audit-log";
import { Room } from "@/lib/db/models/room";
import { Stay } from "@/lib/db/models/stay";
import { User } from "@/lib/db/models/user";
import { createFloor } from "@/lib/services/floors";
import {
  archiveRoom,
  bulkCreateRooms,
  createRoom,
  listRooms,
  setMaintenance,
  updateRoom,
} from "@/lib/services/rooms";
import { bulkRoomsSchema } from "@/lib/validation/layout";
import type { Actor } from "@/lib/types";

async function seedAdmin(): Promise<Actor> {
  const user = await User.create({
    name: "Admin",
    email: "admin@lodge.test",
    passwordHash: await hashPassword("Password123!"),
    role: "ADMIN",
    isActive: true,
  });
  return { id: String(user._id), role: "ADMIN" };
}

describe("rooms service", () => {
  it("bulk creates 12 rooms 101–112", async () => {
    const actor = await seedAdmin();
    const floor = await createFloor({ name: "First", level: 1 }, actor);
    const result = await bulkCreateRooms(
      {
        floorId: floor.id,
        prefix: "",
        start: 101,
        end: 112,
        type: "DOUBLE",
        capacity: 2,
      },
      actor,
    );
    expect(result.created).toBe(12);
    expect(result.numbers).toHaveLength(12);
    expect(result.numbers[0]).toBe("101");
    expect(result.numbers[11]).toBe("112");
    expect(await Room.countDocuments({ floorId: floor.id })).toBe(12);
  });

  it("bulk is all-or-nothing on conflict, message lists the existing numbers", async () => {
    const actor = await seedAdmin();
    const floor = await createFloor({ name: "First", level: 1 }, actor);
    await createRoom(
      {
        number: "101",
        floorId: floor.id,
        type: "SINGLE",
        capacity: 1,
        amenities: [],
      },
      actor,
    );
    await createRoom(
      {
        number: "102",
        floorId: floor.id,
        type: "SINGLE",
        capacity: 1,
        amenities: [],
      },
      actor,
    );

    await expect(
      bulkCreateRooms(
        {
          floorId: floor.id,
          start: 101,
          end: 105,
          type: "DOUBLE",
          capacity: 2,
        },
        actor,
      ),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: "Rooms 101, 102 already exist.",
    });

    expect(await Room.countDocuments({ floorId: floor.id })).toBe(2);
  });

  it("bulk with skipExisting adds only the free numbers and reports the skipped ones", async () => {
    const actor = await seedAdmin();
    const floor = await createFloor({ name: "Second", level: 2 }, actor);
    await createRoom(
      { number: "203", floorId: floor.id, type: "SINGLE", capacity: 1, amenities: [] },
      actor,
    );

    const result = await bulkCreateRooms(
      { floorId: floor.id, start: 201, end: 205, type: "DOUBLE", capacity: 2, skipExisting: true },
      actor,
    );

    expect(result.created).toBe(4);
    expect(result.numbers).toEqual(["201", "202", "204", "205"]);
    expect(result.skipped).toEqual(["203"]);
    expect(await Room.countDocuments({ floorId: floor.id })).toBe(5);
    const kept = await Room.findOne({ number: "203" }).lean();
    expect(kept?.type).toBe("SINGLE");
  });

  it("bulk with skipExisting still refuses when every number is taken", async () => {
    const actor = await seedAdmin();
    const floor = await createFloor({ name: "First", level: 1 }, actor);
    await createRoom(
      { number: "101", floorId: floor.id, type: "SINGLE", capacity: 1, amenities: [] },
      actor,
    );

    await expect(
      bulkCreateRooms(
        {
          floorId: floor.id,
          start: 101,
          end: 101,
          type: "DOUBLE",
          capacity: 2,
          skipExisting: true,
        },
        actor,
      ),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("bulk rejects >100 rooms", async () => {
    const parsed = bulkRoomsSchema.safeParse({
      floorId: "507f1f77bcf86cd799439011",
      start: 1,
      end: 101,
      type: "SINGLE",
      capacity: 1,
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues.some((i) => i.message.includes("up to 100"))).toBe(true);
    }
  });

  it("natural sort order", async () => {
    const actor = await seedAdmin();
    const floor = await createFloor({ name: "First", level: 1 }, actor);
    await createRoom(
      { number: "2", floorId: floor.id, type: "SINGLE", capacity: 1, amenities: [] },
      actor,
    );
    await createRoom(
      { number: "10", floorId: floor.id, type: "SINGLE", capacity: 1, amenities: [] },
      actor,
    );
    await createRoom(
      { number: "1", floorId: floor.id, type: "SINGLE", capacity: 1, amenities: [] },
      actor,
    );

    // Equal sortOrder for first-created would order by creation; force same sortOrder.
    await Room.updateMany({ floorId: floor.id }, { $set: { sortOrder: 1 } });

    const listed = await listRooms({ floorId: floor.id });
    expect(listed.map((r) => r.number)).toEqual(["1", "2", "10"]);
  });

  it("cannot lower capacity below active guest count", async () => {
    const actor = await seedAdmin();
    const floor = await createFloor({ name: "First", level: 1 }, actor);
    const room = await createRoom(
      {
        number: "201",
        floorId: floor.id,
        type: "TRIPLE",
        capacity: 3,
        amenities: [],
      },
      actor,
    );

    await Stay.create({
      roomId: room.id,
      status: "ACTIVE",
      checkInAt: new Date("2026-01-01T10:00:00.000Z"),
      expectedCheckOutAt: new Date("2026-01-05T10:00:00.000Z"),
      guests: [
        {
          fullName: "Guest One",
          phone: "9876500001",
          idType: "AADHAAR",
          idNumber: "A1",
          isPrimary: true,
        },
        {
          fullName: "Guest Two",
          phone: "9876500002",
          idType: "AADHAAR",
          idNumber: "A2",
          isPrimary: false,
        },
        {
          fullName: "Guest Three",
          phone: "9876500003",
          idType: "AADHAAR",
          idNumber: "A3",
          isPrimary: false,
        },
      ],
      createdBy: actor.id,
    });

    await expect(updateRoom(room.id, { capacity: 2 }, actor)).rejects.toMatchObject({
      code: "CONFLICT",
      message: "Room has 3 guests; capacity can't be lower.",
    });
  });

  it("archive blocked with active stay", async () => {
    const actor = await seedAdmin();
    const floor = await createFloor({ name: "First", level: 1 }, actor);
    const room = await createRoom(
      {
        number: "101",
        floorId: floor.id,
        type: "DOUBLE",
        capacity: 2,
        amenities: [],
      },
      actor,
    );

    await Stay.create({
      roomId: room.id,
      status: "ACTIVE",
      checkInAt: new Date("2026-01-01T10:00:00.000Z"),
      expectedCheckOutAt: new Date("2026-01-03T10:00:00.000Z"),
      guests: [
        {
          fullName: "Test Guest",
          phone: "9876500001",
          idType: "AADHAAR",
          idNumber: "1234",
          isPrimary: true,
        },
      ],
      createdBy: actor.id,
    });

    await expect(archiveRoom(room.id, actor)).rejects.toMatchObject({
      code: "CONFLICT",
      message: "Check out guests before archiving room 101.",
    });
  });

  it("maintenance toggle writes an audit entry without PII", async () => {
    const actor = await seedAdmin();
    const floor = await createFloor({ name: "First", level: 1 }, actor);
    const room = await createRoom(
      {
        number: "304",
        floorId: floor.id,
        type: "DOUBLE",
        capacity: 2,
        amenities: [],
      },
      actor,
    );

    await Stay.create({
      roomId: room.id,
      status: "ACTIVE",
      checkInAt: new Date("2026-01-01T10:00:00.000Z"),
      expectedCheckOutAt: new Date("2026-01-03T10:00:00.000Z"),
      guests: [
        {
          fullName: "Secret Guest",
          phone: "9876599999",
          idType: "AADHAAR",
          idNumber: "SECRET",
          isPrimary: true,
        },
      ],
      createdBy: actor.id,
    });

    await setMaintenance({ roomId: room.id, isUnderMaintenance: true, note: "AC repair" }, actor);
    await setMaintenance({ roomId: room.id, isUnderMaintenance: false }, actor);

    const audits = await AuditLog.find({ action: "ROOM_MAINTENANCE" })
      .sort({ createdAt: 1 })
      .lean();
    expect(audits).toHaveLength(2);
    expect(audits[0]?.summary).toBe("Room 304 marked under maintenance");
    expect(audits[1]?.summary).toBe("Room 304 back in service");
    const blob = JSON.stringify(audits);
    expect(blob).not.toContain("Secret Guest");
    expect(blob).not.toContain("9876599999");
    expect(blob).not.toContain("SECRET");
  });

  it("duplicate room number including archived → CONFLICT", async () => {
    const actor = await seedAdmin();
    const floor = await createFloor({ name: "First", level: 1 }, actor);
    const room = await createRoom(
      {
        number: "101",
        floorId: floor.id,
        type: "SINGLE",
        capacity: 1,
        amenities: [],
      },
      actor,
    );
    await archiveRoom(room.id, actor);

    await expect(
      createRoom(
        {
          number: "101",
          floorId: floor.id,
          type: "SINGLE",
          capacity: 1,
          amenities: [],
        },
        actor,
      ),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: "Room 101 already exists.",
    });
  });
});
