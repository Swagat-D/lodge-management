import { describe, expect, it } from "vitest";
import { hashPassword } from "@/lib/auth/password";
import { Floor } from "@/lib/db/models/floor";
import { Room } from "@/lib/db/models/room";
import { Stay } from "@/lib/db/models/stay";
import { User } from "@/lib/db/models/user";
import { archiveFloor, createFloor, listFloors, reorderFloors } from "@/lib/services/floors";
import { createRoom } from "@/lib/services/rooms";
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

describe("floors service", () => {
  it("creates floor with incremental sortOrder", async () => {
    const actor = await seedAdmin();
    const first = await createFloor({ name: "First", level: 1 }, actor);
    const second = await createFloor({ name: "Second", level: 2 }, actor);
    expect(first.sortOrder).toBe(1);
    expect(second.sortOrder).toBe(2);
    expect(typeof first.id).toBe("string");
  });

  it("duplicate level → CONFLICT", async () => {
    const actor = await seedAdmin();
    await createFloor({ name: "First", level: 2 }, actor);
    await expect(createFloor({ name: "Also two", level: 2 }, actor)).rejects.toMatchObject({
      code: "CONFLICT",
      message: "Floor level 2 already exists.",
    });
  });

  it("archive blocked when a room has an active stay", async () => {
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

    await expect(archiveFloor(floor.id, actor)).rejects.toMatchObject({
      code: "CONFLICT",
      message: "Check out all guests on this floor before archiving it.",
    });
  });

  it("archive cascades to rooms", async () => {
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

    await archiveFloor(floor.id, actor);

    const archivedFloor = await Floor.findById(floor.id).lean();
    const rooms = await Room.find({ floorId: floor.id }).lean();
    expect(archivedFloor?.isArchived).toBe(true);
    expect(rooms).toHaveLength(2);
    expect(rooms.every((r) => r.isArchived)).toBe(true);
  });

  it("reorder requires the exact id set", async () => {
    const actor = await seedAdmin();
    const first = await createFloor({ name: "First", level: 1 }, actor);
    const second = await createFloor({ name: "Second", level: 2 }, actor);

    await expect(reorderFloors([first.id], actor)).rejects.toMatchObject({
      code: "VALIDATION",
    });
    await expect(reorderFloors([first.id, second.id, first.id], actor)).rejects.toMatchObject({
      code: "VALIDATION",
    });

    const reordered = await reorderFloors([second.id, first.id], actor);
    expect(reordered.map((f) => f.id)).toEqual([second.id, first.id]);
    expect(reordered[0]?.sortOrder).toBe(1);
    expect(reordered[1]?.sortOrder).toBe(2);
  });

  it("listFloors returns roomCount", async () => {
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

    const listed = await listFloors();
    expect(listed).toHaveLength(1);
    expect(listed[0]?.roomCount).toBe(2);
  });
});
