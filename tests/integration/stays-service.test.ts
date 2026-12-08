import { describe, expect, it } from "vitest";
import { hashPassword } from "@/lib/auth/password";
import { AuditLog } from "@/lib/db/models/audit-log";
import { Stay } from "@/lib/db/models/stay";
import { User } from "@/lib/db/models/user";
import { createFloor } from "@/lib/services/floors";
import { createRoom, setMaintenance } from "@/lib/services/rooms";
import {
  addGuest,
  cancelStay,
  checkIn,
  checkOut,
  moveStay,
  removeGuest,
  updateGuest,
  updateStay,
} from "@/lib/services/stays";
import type { Actor } from "@/lib/types";
import { checkInSchema, guestSchema, type GuestInput } from "@/lib/validation/stays";

async function seedAdmin(): Promise<Actor> {
  const user = await User.create({
    name: "Admin",
    email: `admin-${Date.now()}-${Math.random()}@lodge.test`,
    passwordHash: await hashPassword("Password123!"),
    role: "ADMIN",
    isActive: true,
  });
  return { id: String(user._id), role: "ADMIN" };
}

function guest(
  overrides: Partial<{
    fullName: string;
    phone: string;
    idNumber: string;
    isPrimary: boolean;
  }> = {},
): GuestInput {
  return guestSchema.parse({
    fullName: overrides.fullName ?? "Test Guest",
    phone: overrides.phone ?? "9876500100",
    idType: "AADHAAR",
    idNumber: overrides.idNumber ?? "AAAA1001",
    isPrimary: overrides.isPrimary ?? true,
  });
}

async function makeRoom(
  actor: Actor,
  opts: { number: string; capacity?: number; level?: number } = { number: "101" },
) {
  const floor = await createFloor(
    { name: `Floor ${opts.level ?? 1}`, level: opts.level ?? 1 },
    actor,
  );
  return createRoom(
    {
      number: opts.number,
      floorId: floor.id,
      type: "DOUBLE",
      capacity: opts.capacity ?? 2,
      amenities: [],
    },
    actor,
  );
}

describe("stays service", () => {
  it("check-in creates active stay and audit without PII", async () => {
    const actor = await seedAdmin();
    const room = await makeRoom(actor, { number: "101", level: 1 });
    const now = new Date();
    const stay = await checkIn(
      {
        roomId: room.id,
        guests: [guest({ fullName: "Aarav Sharma", phone: "9876500001" })],
        checkInAt: now,
        expectedCheckOutAt: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
      },
      actor,
    );

    expect(stay.primaryGuestName).toBe("Aarav Sharma");
    expect(stay.guests).toHaveLength(1);

    const audit = await AuditLog.findOne({ action: "STAY_CHECK_IN", entityId: stay.id }).lean();
    expect(audit).toBeTruthy();
    expect(audit!.summary).toBe("Checked in 1 guests to room 101");
    const blob = JSON.stringify(audit);
    expect(blob).not.toContain("Aarav Sharma");
    expect(blob).not.toContain("9876500001");
  });

  it("check-in rejects maintenance room", async () => {
    const actor = await seedAdmin();
    const room = await makeRoom(actor, { number: "304", level: 3 });
    await setMaintenance({ roomId: room.id, isUnderMaintenance: true, note: "Paint" }, actor);
    const now = new Date();
    await expect(
      checkIn(
        {
          roomId: room.id,
          guests: [guest()],
          checkInAt: now,
          expectedCheckOutAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
        },
        actor,
      ),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: "Room 304 is under maintenance.",
    });
  });

  it("check-in rejects over capacity", async () => {
    const actor = await seedAdmin();
    const room = await makeRoom(actor, { number: "101", capacity: 2, level: 1 });
    const now = new Date();
    await expect(
      checkIn(
        {
          roomId: room.id,
          guests: [
            guest({ fullName: "A", phone: "9876500001", idNumber: "A1", isPrimary: true }),
            guest({ fullName: "B", phone: "9876500002", idNumber: "A2", isPrimary: false }),
            guest({ fullName: "C", phone: "9876500003", idNumber: "A3", isPrimary: false }),
          ],
          checkInAt: now,
          expectedCheckOutAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
        },
        actor,
      ),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: "Room 101 allows at most 2 guests.",
    });
  });

  it("concurrent check-ins: exactly one succeeds", async () => {
    const actor = await seedAdmin();
    const room = await makeRoom(actor, { number: "105", level: 1 });
    const now = new Date();
    const out = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const results = await Promise.allSettled(
      Array.from({ length: 5 }, (_, i) =>
        checkIn(
          {
            roomId: room.id,
            guests: [
              guest({
                fullName: `Guest ${i}`,
                phone: `9876500${100 + i}`,
                idNumber: `ID${i}`,
              }),
            ],
            checkInAt: now,
            expectedCheckOutAt: out,
          },
          actor,
        ),
      ),
    );

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(4);
    for (const result of rejected) {
      expect(result.status).toBe("rejected");
      if (result.status === "rejected") {
        expect(result.reason).toMatchObject({
          code: "CONFLICT",
          message: "Room 105 is already occupied.",
        });
      }
    }
    expect(await Stay.countDocuments({ roomId: room.id, status: "ACTIVE" })).toBe(1);
  });

  it("add guest respects capacity", async () => {
    const actor = await seedAdmin();
    const room = await makeRoom(actor, { number: "101", capacity: 2, level: 1 });
    const now = new Date();
    const stay = await checkIn(
      {
        roomId: room.id,
        guests: [
          guest({ fullName: "A", phone: "9876500001", idNumber: "A1" }),
          guest({ fullName: "B", phone: "9876500002", idNumber: "A2", isPrimary: false }),
        ],
        checkInAt: now,
        expectedCheckOutAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      },
      actor,
    );

    await expect(
      addGuest(
        {
          stayId: stay.id,
          guest: guest({ fullName: "C", phone: "9876500003", idNumber: "A3", isPrimary: false }),
        },
        actor,
      ),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: "Room 101 allows at most 2 guests.",
    });
  });

  it("setting new primary unsets old primary", async () => {
    const actor = await seedAdmin();
    const room = await makeRoom(actor, { number: "102", capacity: 3, level: 1 });
    const now = new Date();
    const stay = await checkIn(
      {
        roomId: room.id,
        guests: [guest({ fullName: "Primary", phone: "9876500001", idNumber: "P1" })],
        checkInAt: now,
        expectedCheckOutAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      },
      actor,
    );

    const updated = await addGuest(
      {
        stayId: stay.id,
        guest: guest({
          fullName: "New Primary",
          phone: "9876500002",
          idNumber: "P2",
          isPrimary: true,
        }),
      },
      actor,
    );

    expect(updated.guests.filter((g) => g.isPrimary)).toHaveLength(1);
    expect(updated.primaryGuestName).toBe("New Primary");
  });

  it("removing primary promotes next guest", async () => {
    const actor = await seedAdmin();
    const room = await makeRoom(actor, { number: "103", capacity: 3, level: 1 });
    const now = new Date();
    const stay = await checkIn(
      {
        roomId: room.id,
        guests: [
          guest({ fullName: "Primary", phone: "9876500001", idNumber: "P1", isPrimary: true }),
          guest({ fullName: "Second", phone: "9876500002", idNumber: "P2", isPrimary: false }),
        ],
        checkInAt: now,
        expectedCheckOutAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      },
      actor,
    );
    const primaryId = stay.guests.find((g) => g.isPrimary)!.id;
    const updated = await removeGuest({ stayId: stay.id, guestId: primaryId }, actor);
    expect(updated.guests).toHaveLength(1);
    expect(updated.guests[0]!.isPrimary).toBe(true);
    expect(updated.primaryGuestName).toBe("Second");
  });

  it("cannot remove last guest", async () => {
    const actor = await seedAdmin();
    const room = await makeRoom(actor, { number: "104", level: 1 });
    const now = new Date();
    const stay = await checkIn(
      {
        roomId: room.id,
        guests: [guest()],
        checkInAt: now,
        expectedCheckOutAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      },
      actor,
    );
    await expect(
      removeGuest({ stayId: stay.id, guestId: stay.guests[0]!.id }, actor),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: "A stay needs at least one guest. Check out instead.",
    });
  });

  it("move to available room succeeds; to occupied room fails; to small room fails", async () => {
    const actor = await seedAdmin();
    const roomA = await makeRoom(actor, { number: "101", capacity: 2, level: 1 });
    const roomB = await makeRoom(actor, { number: "210", capacity: 2, level: 2 });
    const roomC = await makeRoom(actor, { number: "211", capacity: 2, level: 3 });
    const roomSmall = await makeRoom(actor, { number: "301", capacity: 1, level: 4 });
    const now = new Date();
    const out = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const stay = await checkIn(
      {
        roomId: roomA.id,
        guests: [
          guest({ fullName: "A", phone: "9876500001", idNumber: "A1", isPrimary: true }),
          guest({ fullName: "B", phone: "9876500002", idNumber: "A2", isPrimary: false }),
        ],
        checkInAt: now,
        expectedCheckOutAt: out,
      },
      actor,
    );

    await checkIn(
      {
        roomId: roomC.id,
        guests: [guest({ fullName: "Occ", phone: "9876500009", idNumber: "O1" })],
        checkInAt: now,
        expectedCheckOutAt: out,
      },
      actor,
    );

    const moved = await moveStay({ stayId: stay.id, toRoomId: roomB.id }, actor);
    expect(moved.roomId).toBe(roomB.id);

    await expect(moveStay({ stayId: moved.id, toRoomId: roomC.id }, actor)).rejects.toMatchObject({
      code: "CONFLICT",
      message: "Room 211 is already occupied.",
    });

    await expect(
      moveStay({ stayId: moved.id, toRoomId: roomSmall.id }, actor),
    ).rejects.toMatchObject({
      code: "CONFLICT",
      message: "Room 301 allows at most 1 guests.",
    });
  });

  it("check-out sets fields and frees the room (new check-in then succeeds)", async () => {
    const actor = await seedAdmin();
    const room = await makeRoom(actor, { number: "106", level: 1 });
    const now = new Date();
    const stay = await checkIn(
      {
        roomId: room.id,
        guests: [guest()],
        checkInAt: now,
        expectedCheckOutAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      },
      actor,
    );

    const checkedOut = await checkOut({ stayId: stay.id }, actor);
    expect(checkedOut.roomId).toBe(room.id);
    const doc = await Stay.findById(stay.id).lean();
    expect(doc!.status).toBe("CHECKED_OUT");
    expect(doc!.checkOutAt).toBeTruthy();
    expect(String(doc!.checkedOutBy)).toBe(actor.id);

    const again = await checkIn(
      {
        roomId: room.id,
        guests: [guest({ fullName: "Next", phone: "9876500999", idNumber: "N1" })],
        checkInAt: new Date(),
        expectedCheckOutAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
      actor,
    );
    expect(again.id).not.toBe(stay.id);
  });

  it("cannot check out twice", async () => {
    const actor = await seedAdmin();
    const room = await makeRoom(actor, { number: "107", level: 1 });
    const now = new Date();
    const stay = await checkIn(
      {
        roomId: room.id,
        guests: [guest()],
        checkInAt: now,
        expectedCheckOutAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      },
      actor,
    );
    await checkOut({ stayId: stay.id }, actor);
    await expect(checkOut({ stayId: stay.id }, actor)).rejects.toMatchObject({
      code: "CONFLICT",
      message: "This stay is no longer active.",
    });
  });

  it("cancel sets checkOutAt = checkInAt", async () => {
    const actor = await seedAdmin();
    const room = await makeRoom(actor, { number: "108", level: 1 });
    const now = new Date();
    const stay = await checkIn(
      {
        roomId: room.id,
        guests: [guest()],
        checkInAt: now,
        expectedCheckOutAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      },
      actor,
    );
    await cancelStay({ stayId: stay.id, reason: "Wrong room" }, actor);
    const doc = await Stay.findById(stay.id).lean();
    expect(doc!.status).toBe("CANCELLED");
    expect(doc!.checkOutAt!.getTime()).toBe(doc!.checkInAt.getTime());
  });

  it("extend stay writes STAY_EXTEND", async () => {
    const actor = await seedAdmin();
    const room = await makeRoom(actor, { number: "109", level: 1 });
    const now = new Date();
    const stay = await checkIn(
      {
        roomId: room.id,
        guests: [guest()],
        checkInAt: now,
        expectedCheckOutAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      },
      actor,
    );
    const extendedOut = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
    await updateStay({ stayId: stay.id, expectedCheckOutAt: extendedOut }, actor);
    const audit = await AuditLog.findOne({ action: "STAY_EXTEND", entityId: stay.id }).lean();
    expect(audit).toBeTruthy();
    expect(audit!.summary).toContain("109");
  });

  it("check-in time older than 7 days rejected", () => {
    const parsed = checkInSchema.safeParse({
      roomId: "507f1f77bcf86cd799439011",
      guests: [guest()],
      checkInAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
      expectedCheckOutAt: new Date(),
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.issues.some((i) => i.message.includes("within the last 7 days"))).toBe(
        true,
      );
    }
  });

  it("updateGuest setting primary unsets others", async () => {
    const actor = await seedAdmin();
    const room = await makeRoom(actor, { number: "110", capacity: 3, level: 1 });
    const now = new Date();
    const stay = await checkIn(
      {
        roomId: room.id,
        guests: [
          guest({ fullName: "A", phone: "9876500001", idNumber: "A1", isPrimary: true }),
          guest({ fullName: "B", phone: "9876500002", idNumber: "A2", isPrimary: false }),
        ],
        checkInAt: now,
        expectedCheckOutAt: new Date(now.getTime() + 24 * 60 * 60 * 1000),
      },
      actor,
    );
    const secondary = stay.guests.find((g) => !g.isPrimary)!;
    const updated = await updateGuest(
      {
        stayId: stay.id,
        guestId: secondary.id,
        guest: guestSchema.parse({
          fullName: secondary.fullName,
          phone: secondary.phone,
          idType: secondary.idType,
          idNumber: secondary.idNumber,
          isPrimary: true,
        }),
      },
      actor,
    );
    expect(updated.guests.filter((g) => g.isPrimary)).toHaveLength(1);
    expect(updated.primaryGuestName).toBe("B");
  });
});
