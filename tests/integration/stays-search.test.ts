import { describe, expect, it } from "vitest";
import { hashPassword } from "@/lib/auth/password";
import { Stay } from "@/lib/db/models/stay";
import { User } from "@/lib/db/models/user";
import { createFloor } from "@/lib/services/floors";
import { createRoom } from "@/lib/services/rooms";
import { cancelStay, checkIn, searchStays } from "@/lib/services/stays";
import type { Actor } from "@/lib/types";
import { guestSchema, type GuestInput } from "@/lib/validation/stays";

const TZ = "Asia/Kolkata";

async function seedAdmin(): Promise<Actor> {
  const user = await User.create({
    name: "Admin",
    email: `admin-search-${Date.now()}-${Math.random()}@lodge.test`,
    passwordHash: await hashPassword("Password123!"),
    role: "ADMIN",
    isActive: true,
  });
  return { id: String(user._id), role: "ADMIN" };
}

function guest(overrides: Partial<GuestInput> = {}): GuestInput {
  return guestSchema.parse({
    fullName: overrides.fullName ?? "Search Guest",
    phone: overrides.phone ?? "9876500999",
    idType: "AADHAAR",
    idNumber: overrides.idNumber ?? "SRCH1001",
    isPrimary: overrides.isPrimary ?? true,
    ...overrides,
  });
}

let floorLevel = 10;

async function makeRoom(actor: Actor, number: string) {
  floorLevel += 1;
  const floor = await createFloor({ name: `Floor ${number}`, level: floorLevel }, actor);
  return createRoom(
    {
      floorId: floor.id,
      number,
      type: "DOUBLE",
      capacity: 2,
      amenities: [],
    },
    actor,
  );
}

describe("searchStays", () => {
  it("active tab returns only ACTIVE sorted by expected checkout", async () => {
    const actor = await seedAdmin();
    const roomA = await makeRoom(actor, "501");
    const roomB = await makeRoom(actor, "502");
    const now = Date.now();
    await checkIn(
      {
        roomId: roomA.id,
        guests: [guest({ fullName: "Late Out", phone: "9000000001", idNumber: "L001" })],
        checkInAt: new Date(now - 3600_000),
        expectedCheckOutAt: new Date(now + 3 * 86_400_000),
      },
      actor,
    );
    await checkIn(
      {
        roomId: roomB.id,
        guests: [guest({ fullName: "Soon Out", phone: "9000000002", idNumber: "L002" })],
        checkInAt: new Date(now - 3600_000),
        expectedCheckOutAt: new Date(now + 86_400_000),
      },
      actor,
    );

    const result = await searchStays({ tab: "active", page: 1, pageSize: 25 }, TZ);
    expect(
      result.items.every((item) => item.status === "ACTIVE" || item.status === "DUE_OUT"),
    ).toBe(true);
    const names = result.items.map((item) => item.primaryGuestName);
    expect(names.indexOf("Soon Out")).toBeLessThan(names.indexOf("Late Out"));
  });

  it("past tab includes CANCELLED", async () => {
    const actor = await seedAdmin();
    const room = await makeRoom(actor, "503");
    const now = Date.now();
    const stay = await checkIn(
      {
        roomId: room.id,
        guests: [guest({ fullName: "Cancel Me", phone: "9000000003", idNumber: "C001" })],
        checkInAt: new Date(now - 3600_000),
        expectedCheckOutAt: new Date(now + 86_400_000),
      },
      actor,
    );
    await cancelStay({ stayId: stay.id, reason: "Mistake" }, actor);

    const result = await searchStays({ tab: "past", page: 1, pageSize: 25 }, TZ);
    expect(result.items.some((item) => item.primaryGuestName === "Cancel Me")).toBe(true);
    expect(result.items.find((item) => item.primaryGuestName === "Cancel Me")?.status).toBe(
      "CANCELLED",
    );
  });

  it("search by partial name, case-insensitive", async () => {
    const actor = await seedAdmin();
    const room = await makeRoom(actor, "504");
    const now = Date.now();
    await checkIn(
      {
        roomId: room.id,
        guests: [guest({ fullName: "Priya Nair", phone: "9000000004", idNumber: "N001" })],
        checkInAt: new Date(now - 3600_000),
        expectedCheckOutAt: new Date(now + 86_400_000),
      },
      actor,
    );

    const result = await searchStays({ tab: "active", q: "nair", page: 1, pageSize: 25 }, TZ);
    expect(result.items.some((item) => item.primaryGuestName === "Priya Nair")).toBe(true);
  });

  it("search by phone and by room number", async () => {
    const actor = await seedAdmin();
    const room = await makeRoom(actor, "505");
    const now = Date.now();
    await checkIn(
      {
        roomId: room.id,
        guests: [guest({ fullName: "Phone Guest", phone: "9111222333", idNumber: "P001" })],
        checkInAt: new Date(now - 3600_000),
        expectedCheckOutAt: new Date(now + 86_400_000),
      },
      actor,
    );

    const byPhone = await searchStays(
      { tab: "active", q: "9111222333", page: 1, pageSize: 25 },
      TZ,
    );
    expect(byPhone.items.some((item) => item.primaryGuestPhone === "9111222333")).toBe(true);

    const byRoom = await searchStays({ tab: "active", q: "505", page: 1, pageSize: 25 }, TZ);
    expect(byRoom.items.some((item) => item.roomNumber === "505")).toBe(true);
  });

  it("regex special chars in q do not throw", async () => {
    const actor = await seedAdmin();
    await expect(
      searchStays({ tab: "active", q: "(.*", page: 1, pageSize: 25 }, TZ),
    ).resolves.toMatchObject({ items: expect.any(Array), total: expect.any(Number) });
    void actor;
  });

  it("date range overlap filter", async () => {
    const actor = await seedAdmin();
    const room = await makeRoom(actor, "506");
    const checkInAt = new Date("2026-01-10T10:00:00.000Z");
    const checkOutAt = new Date("2026-01-12T10:00:00.000Z");
    await Stay.create({
      roomId: room.id,
      status: "CHECKED_OUT",
      checkInAt,
      expectedCheckOutAt: checkOutAt,
      checkOutAt,
      guests: [
        {
          fullName: "Range Guest",
          phone: "9000000006",
          idType: "AADHAAR",
          idNumber: "R001",
          isPrimary: true,
        },
      ],
      createdBy: actor.id,
      checkedOutBy: actor.id,
    });

    const hit = await searchStays(
      {
        tab: "past",
        from: new Date("2026-01-11T00:00:00.000Z"),
        to: new Date("2026-01-11T23:59:59.000Z"),
        page: 1,
        pageSize: 25,
      },
      TZ,
    );
    expect(hit.items.some((item) => item.primaryGuestName === "Range Guest")).toBe(true);

    const miss = await searchStays(
      {
        tab: "past",
        from: new Date("2026-02-01T00:00:00.000Z"),
        to: new Date("2026-02-05T00:00:00.000Z"),
        page: 1,
        pageSize: 25,
      },
      TZ,
    );
    expect(miss.items.some((item) => item.primaryGuestName === "Range Guest")).toBe(false);
  });

  it("pagination total and page slicing", async () => {
    const actor = await seedAdmin();
    const now = Date.now();
    for (let i = 0; i < 3; i += 1) {
      const room = await makeRoom(actor, `51${i}`);
      await checkIn(
        {
          roomId: room.id,
          guests: [
            guest({
              fullName: `Page Guest ${i}`,
              phone: `90000001${i}${i}`,
              idNumber: `PG0${i}`,
            }),
          ],
          checkInAt: new Date(now - 3600_000),
          expectedCheckOutAt: new Date(now + (i + 1) * 86_400_000),
        },
        actor,
      );
    }

    const page1 = await searchStays({ tab: "active", page: 1, pageSize: 10 }, TZ);
    expect(page1.total).toBeGreaterThanOrEqual(3);
    expect(page1.items.length).toBeLessThanOrEqual(10);
    expect(page1.page).toBe(1);
    expect(page1.pageSize).toBe(10);

    const tiny = await searchStays({ tab: "active", page: 1, pageSize: 10 }, TZ);
    const countBefore = await Stay.countDocuments({ status: "ACTIVE" });
    expect(tiny.total).toBe(countBefore);
  });
});
