import { TZDate } from "@date-fns/tz";
import { connectDB } from "@/lib/db/connect";
import { AuditLog } from "@/lib/db/models/audit-log";
import { Floor } from "@/lib/db/models/floor";
import { Room } from "@/lib/db/models/room";
import { Session } from "@/lib/db/models/session";
import { Settings } from "@/lib/db/models/settings";
import { ShareLink } from "@/lib/db/models/share-link";
import { Stay } from "@/lib/db/models/stay";
import { User } from "@/lib/db/models/user";
import { hashPassword } from "@/lib/auth/password";
import { getEnv } from "@/lib/env";
import { mulberry32 } from "@/lib/seed/prng";
import {
  SEED_ACTIVE_STAYS,
  SEED_FLOORS,
  SEED_LODGE,
  SEED_PASSWORD,
  SEED_PAST_STAY_COUNT,
  SEED_USERS,
} from "@/lib/seed/data";

export type SeedResult = {
  users: number;
  floors: number;
  rooms: number;
  activeStays: number;
  pastStays: number;
};

function todayCheckoutAt(now: Date, timezone: string, checkoutTime: string): Date {
  const tzNow = new TZDate(now, timezone);
  const [hours, minutes] = checkoutTime.split(":").map(Number);
  const checkout = new TZDate(
    tzNow.getFullYear(),
    tzNow.getMonth(),
    tzNow.getDate(),
    hours,
    minutes,
    0,
    0,
    timezone,
  );
  return new Date(checkout.getTime());
}

function intervalsOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export async function seedDatabase({
  now = new Date(),
  keepUsers = false,
  empty = false,
}: {
  now?: Date;
  keepUsers?: boolean;
  empty?: boolean;
} = {}): Promise<SeedResult> {
  await connectDB();

  if (!keepUsers) {
    await Promise.all([
      User.deleteMany({}),
      Session.deleteMany({}),
      Settings.deleteMany({}),
      Floor.deleteMany({}),
      Room.deleteMany({}),
      Stay.deleteMany({}),
      ShareLink.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);
  } else {
    await Promise.all([
      Settings.deleteMany({}),
      Floor.deleteMany({}),
      Room.deleteMany({}),
      Stay.deleteMany({}),
      ShareLink.deleteMany({}),
      AuditLog.deleteMany({}),
    ]);
  }

  const env = getEnv();
  const passwordHash = await hashPassword(SEED_PASSWORD);
  // E2E always uses SEED_PASSWORD so Playwright logins and storage restores stay in sync.
  const superAdminPasswordHash =
    process.env.E2E === "1" || env.SEED_SUPERADMIN_PASSWORD === SEED_PASSWORD
      ? passwordHash
      : await hashPassword(env.SEED_SUPERADMIN_PASSWORD);

  const usersByEmail = new Map<string, { id: string }>();

  for (const seedUser of SEED_USERS) {
    const isSuper = seedUser.role === "SUPER_ADMIN";
    const email = (isSuper ? env.SEED_SUPERADMIN_EMAIL : seedUser.email).toLowerCase();
    const hash = isSuper ? superAdminPasswordHash : passwordHash;

    const doc = await User.findOneAndUpdate(
      { email },
      {
        $set: {
          name: seedUser.name,
          email,
          passwordHash: hash,
          role: seedUser.role,
          isActive: true,
        },
      },
      { upsert: true, returnDocument: "after" },
    );
    usersByEmail.set(seedUser.email.toLowerCase(), { id: String(doc._id) });
    usersByEmail.set(email, { id: String(doc._id) });
  }

  if (empty) {
    await Settings.create({
      key: "lodge",
      lodgeName: "My Lodge",
      timezone: "Asia/Kolkata",
      checkoutTime: "11:00",
    });
    return {
      users: SEED_USERS.length,
      floors: 0,
      rooms: 0,
      activeStays: 0,
      pastStays: 0,
    };
  }

  await Settings.create({
    key: "lodge",
    lodgeName: SEED_LODGE.lodgeName,
    timezone: SEED_LODGE.timezone,
    checkoutTime: SEED_LODGE.checkoutTime,
  });

  const roomIdByNumber = new Map<string, string>();
  let roomCount = 0;

  for (const [index, floorSpec] of SEED_FLOORS.entries()) {
    const floor = await Floor.create({
      name: floorSpec.name,
      level: floorSpec.level,
      sortOrder: index + 1,
      isArchived: false,
    });

    for (const [roomIndex, roomSpec] of floorSpec.rooms.entries()) {
      const room = await Room.create({
        number: roomSpec.number,
        floorId: floor._id,
        type: roomSpec.type,
        capacity: roomSpec.capacity,
        amenities: [],
        isUnderMaintenance: roomSpec.isUnderMaintenance ?? false,
        maintenanceNote: roomSpec.maintenanceNote,
        isArchived: false,
        sortOrder: roomIndex + 1,
      });
      roomIdByNumber.set(roomSpec.number, String(room._id));
      roomCount += 1;
    }
  }

  const adminId = usersByEmail.get("admin@lodge.test")!.id;
  const checkoutToday = todayCheckoutAt(now, SEED_LODGE.timezone, SEED_LODGE.checkoutTime);
  const occupiedWindows = new Map<string, Array<{ start: Date; end: Date }>>();

  for (const stay of SEED_ACTIVE_STAYS) {
    const roomId = roomIdByNumber.get(stay.roomNumber);
    if (!roomId) throw new Error(`Missing room ${stay.roomNumber}`);
    const checkInAt = new Date(now.getTime() + stay.checkInOffsetMs);
    const expectedCheckOutAt =
      stay.expectedOutOffsetMs === "todayCheckout"
        ? checkoutToday
        : new Date(now.getTime() + stay.expectedOutOffsetMs);

    await Stay.create({
      roomId,
      status: "ACTIVE",
      checkInAt,
      expectedCheckOutAt,
      guests: stay.guests,
      createdBy: adminId,
    });

    const windows = occupiedWindows.get(stay.roomNumber) ?? [];
    windows.push({ start: checkInAt, end: expectedCheckOutAt });
    occupiedWindows.set(stay.roomNumber, windows);
  }

  const allRoomNumbers = [...roomIdByNumber.keys()].sort();
  const rand = mulberry32(42);
  let pastCreated = 0;

  for (let i = 0; i < SEED_PAST_STAY_COUNT; i += 1) {
    const guestNumber = i + 1;
    const roomNumber = allRoomNumbers[Math.floor(rand() * allRoomNumbers.length)]!;
    const roomId = roomIdByNumber.get(roomNumber)!;

    const daysAgo = 2 + Math.floor(rand() * 88);
    const nights = 1 + Math.floor(rand() * 3);
    let checkOutAt = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
    let checkInAt = new Date(checkOutAt.getTime() - nights * 24 * 60 * 60 * 1000);

    const existing = occupiedWindows.get(roomNumber) ?? [];
    let attempts = 0;
    while (
      attempts < 20 &&
      existing.some((w) => intervalsOverlap(checkInAt, checkOutAt, w.start, w.end))
    ) {
      const shiftDays = 4 + Math.floor(rand() * 10);
      checkOutAt = new Date(checkOutAt.getTime() - shiftDays * 24 * 60 * 60 * 1000);
      checkInAt = new Date(checkOutAt.getTime() - nights * 24 * 60 * 60 * 1000);
      attempts += 1;
    }

    // If still overlapping after shifts, place firmly before the earliest window
    if (existing.some((w) => intervalsOverlap(checkInAt, checkOutAt, w.start, w.end))) {
      const earliest = existing.reduce(
        (min, w) => (w.start < min ? w.start : min),
        existing[0]!.start,
      );
      checkOutAt = new Date(earliest.getTime() - (2 + i) * 24 * 60 * 60 * 1000);
      checkInAt = new Date(checkOutAt.getTime() - nights * 24 * 60 * 60 * 1000);
    }

    await Stay.create({
      roomId,
      status: "CHECKED_OUT",
      checkInAt,
      expectedCheckOutAt: checkOutAt,
      checkOutAt,
      guests: [
        {
          fullName: `Past Guest ${guestNumber}`,
          phone: `90000000${String(guestNumber).padStart(2, "0")}`,
          idType: "OTHER",
          idNumber: `PAST${String(guestNumber).padStart(4, "0")}`,
          isPrimary: true,
        },
      ],
      createdBy: adminId,
      checkedOutBy: adminId,
    });

    existing.push({ start: checkInAt, end: checkOutAt });
    occupiedWindows.set(roomNumber, existing);
    pastCreated += 1;
  }

  return {
    users: SEED_USERS.length,
    floors: SEED_FLOORS.length,
    rooms: roomCount,
    activeStays: SEED_ACTIVE_STAYS.length,
    pastStays: pastCreated,
  };
}
