import { describe, expect, it } from "vitest";
import { Floor } from "@/lib/db/models/floor";
import { Room } from "@/lib/db/models/room";
import { Session } from "@/lib/db/models/session";
import { Settings } from "@/lib/db/models/settings";
import { Stay } from "@/lib/db/models/stay";
import { User } from "@/lib/db/models/user";

function primaryGuest(overrides: Record<string, unknown> = {}) {
  return {
    fullName: "Ada Lovelace",
    phone: "+919876543210",
    idType: "AADHAAR" as const,
    idNumber: "1234-5678-9012",
    isPrimary: true,
    ...overrides,
  };
}

async function seedRoomRefs() {
  const floor = await Floor.create({ name: "First", level: 1, sortOrder: 1 });
  const room = await Room.create({
    number: "101",
    floorId: floor._id,
    type: "DOUBLE",
    capacity: 2,
    sortOrder: 1,
  });
  const user = await User.create({
    name: "Admin",
    email: "admin@lodge.test",
    passwordHash: "hash",
    role: "ADMIN",
  });
  return { floor, room, user };
}

describe("models", () => {
  it("User email is unique and lowercased", async () => {
    await User.create({
      name: "A",
      email: "A@X.com",
      passwordHash: "hash",
      role: "STAFF",
    });
    const saved = await User.findOne({ email: "a@x.com" });
    expect(saved?.email).toBe("a@x.com");

    await expect(
      User.create({
        name: "B",
        email: "a@x.com",
        passwordHash: "hash",
        role: "STAFF",
      }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it("User toJSON hides passwordHash", async () => {
    const user = await User.create({
      name: "Hide",
      email: "hide@lodge.test",
      passwordHash: "secret-hash",
      role: "STAFF",
    });
    const json = user.toJSON() as unknown as { passwordHash?: string; email: string };
    expect(json.passwordHash).toBeUndefined();
    expect(json.email).toBe("hide@lodge.test");
  });

  it("Room number is uppercased and unique", async () => {
    const floor = await Floor.create({ name: "First", level: 1, sortOrder: 1 });
    const room = await Room.create({
      number: " 101a ",
      floorId: floor._id,
      type: "SINGLE",
      capacity: 1,
      sortOrder: 1,
    });
    expect(room.number).toBe("101A");

    await expect(
      Room.create({
        number: "101a",
        floorId: floor._id,
        type: "SINGLE",
        capacity: 1,
        sortOrder: 2,
      }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it("Room capacity must be 1–20", async () => {
    const floor = await Floor.create({ name: "First", level: 1, sortOrder: 1 });
    await expect(
      Room.create({
        number: "102",
        floorId: floor._id,
        type: "SINGLE",
        capacity: 0,
        sortOrder: 1,
      }),
    ).rejects.toThrow(/Capacity must be between 1 and 20/);

    await expect(
      Room.create({
        number: "103",
        floorId: floor._id,
        type: "SINGLE",
        capacity: 21,
        sortOrder: 1,
      }),
    ).rejects.toThrow(/Capacity must be between 1 and 20/);
  });

  it("Floor level is unique", async () => {
    await Floor.create({ name: "First", level: 1, sortOrder: 1 });
    await expect(
      Floor.create({ name: "Also first", level: 1, sortOrder: 2 }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it("Stay requires at least one guest", async () => {
    const { room, user } = await seedRoomRefs();
    await expect(
      Stay.create({
        roomId: room._id,
        checkInAt: new Date("2026-01-01T12:00:00Z"),
        expectedCheckOutAt: new Date("2026-01-02T11:00:00Z"),
        guests: [],
        createdBy: user._id,
      }),
    ).rejects.toThrow(/At least one guest is required/);
  });

  it("Stay requires exactly one primary guest", async () => {
    const { room, user } = await seedRoomRefs();
    const base = {
      roomId: room._id,
      checkInAt: new Date("2026-01-01T12:00:00Z"),
      expectedCheckOutAt: new Date("2026-01-02T11:00:00Z"),
      createdBy: user._id,
    };

    await expect(
      Stay.create({
        ...base,
        guests: [primaryGuest({ isPrimary: false })],
      }),
    ).rejects.toThrow(/Exactly one primary guest is required/);

    await expect(
      Stay.create({
        ...base,
        guests: [
          primaryGuest({ fullName: "One" }),
          primaryGuest({ fullName: "Two", phone: "+919876543211" }),
        ],
      }),
    ).rejects.toThrow(/Exactly one primary guest is required/);
  });

  it("Stay expected check-out must be after check-in", async () => {
    const { room, user } = await seedRoomRefs();
    await expect(
      Stay.create({
        roomId: room._id,
        checkInAt: new Date("2026-01-02T12:00:00Z"),
        expectedCheckOutAt: new Date("2026-01-01T11:00:00Z"),
        guests: [primaryGuest()],
        createdBy: user._id,
      }),
    ).rejects.toThrow(/Expected check-out must be after check-in/);
  });

  it("Only one ACTIVE stay per room", async () => {
    const { room, user } = await seedRoomRefs();
    const payload = {
      roomId: room._id,
      checkInAt: new Date("2026-01-01T12:00:00Z"),
      expectedCheckOutAt: new Date("2026-01-02T11:00:00Z"),
      guests: [primaryGuest()],
      createdBy: user._id,
      status: "ACTIVE" as const,
    };
    await Stay.create(payload);
    await expect(Stay.create(payload)).rejects.toMatchObject({ code: 11000 });
  });

  it("Multiple CHECKED_OUT stays per room are allowed", async () => {
    const { room, user } = await seedRoomRefs();
    const base = {
      roomId: room._id,
      guests: [primaryGuest()],
      createdBy: user._id,
      status: "CHECKED_OUT" as const,
      checkOutAt: new Date("2026-01-02T11:00:00Z"),
    };
    await Stay.create({
      ...base,
      checkInAt: new Date("2026-01-01T12:00:00Z"),
      expectedCheckOutAt: new Date("2026-01-02T11:00:00Z"),
    });
    await Stay.create({
      ...base,
      checkInAt: new Date("2026-01-03T12:00:00Z"),
      expectedCheckOutAt: new Date("2026-01-04T11:00:00Z"),
      guests: [primaryGuest({ phone: "+919876543299" })],
    });
    expect(await Stay.countDocuments({ roomId: room._id, status: "CHECKED_OUT" })).toBe(2);
  });

  it("Session expiresAt has a TTL index", async () => {
    const indexes = await Session.collection.indexes();
    const ttl = indexes.find(
      (idx) =>
        idx.key &&
        typeof idx.key === "object" &&
        "expiresAt" in idx.key &&
        idx.expireAfterSeconds === 0,
    );
    expect(ttl).toBeDefined();
  });

  it("Settings singleton key unique", async () => {
    await Settings.create({ key: "lodge" });
    await expect(Settings.create({ key: "lodge" })).rejects.toMatchObject({ code: 11000 });
  });
});
