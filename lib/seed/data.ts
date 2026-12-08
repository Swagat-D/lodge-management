import type { IdType, Role, RoomType } from "@/lib/types";

export const SEED_PASSWORD = "Password123!";

export const SEED_USERS: ReadonlyArray<{
  email: string;
  name: string;
  role: Role;
}> = [
  { email: "superadmin@lodge.test", name: "Super Admin", role: "SUPER_ADMIN" },
  { email: "admin@lodge.test", name: "Asha Admin", role: "ADMIN" },
  { email: "staff@lodge.test", name: "Sam Staff", role: "STAFF" },
];

export const SEED_LODGE = {
  lodgeName: "Sunrise Lodge",
  timezone: "Asia/Kolkata",
  checkoutTime: "11:00",
} as const;

export type SeedRoomSpec = {
  number: string;
  type: RoomType;
  capacity: number;
  isUnderMaintenance?: boolean;
  maintenanceNote?: string;
};

export type SeedFloorSpec = {
  name: string;
  level: number;
  rooms: SeedRoomSpec[];
};

function roomTypeForSuffix(suffix: number): { type: RoomType; capacity: number } {
  if (suffix <= 2) return { type: "SINGLE", capacity: 1 };
  if (suffix <= 8) return { type: "DOUBLE", capacity: 2 };
  return { type: "TRIPLE", capacity: 3 };
}

function buildRooms(start: number, count: number): SeedRoomSpec[] {
  const rooms: SeedRoomSpec[] = [];
  for (let i = 0; i < count; i += 1) {
    const number = String(start + i);
    const suffix = (start + i) % 100;
    const { type, capacity } = roomTypeForSuffix(suffix);
    const room: SeedRoomSpec = { number, type, capacity };
    if (number === "304") {
      room.isUnderMaintenance = true;
      room.maintenanceNote = "AC repair";
    }
    rooms.push(room);
  }
  return rooms;
}

export const SEED_FLOORS: ReadonlyArray<SeedFloorSpec> = [
  { name: "First", level: 1, rooms: buildRooms(101, 10) },
  { name: "Second", level: 2, rooms: buildRooms(201, 12) },
  { name: "Third", level: 3, rooms: buildRooms(301, 8) },
];

export type SeedGuest = {
  fullName: string;
  phone: string;
  idType: IdType;
  idNumber: string;
  isPrimary: boolean;
};

export type SeedActiveStay = {
  roomNumber: string;
  guests: SeedGuest[];
  checkInOffsetMs: number;
  expectedOutOffsetMs: number | "todayCheckout";
};

const DAY = 24 * 60 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

export const SEED_ACTIVE_STAYS: ReadonlyArray<SeedActiveStay> = [
  {
    roomNumber: "101",
    guests: [
      {
        fullName: "Aarav Sharma",
        phone: "9876500001",
        idType: "AADHAAR",
        idNumber: "AAAA11110001",
        isPrimary: true,
      },
    ],
    checkInOffsetMs: -1 * DAY,
    expectedOutOffsetMs: 2 * DAY,
  },
  {
    roomNumber: "103",
    guests: [
      {
        fullName: "Priya Nair",
        phone: "9876500002",
        idType: "AADHAAR",
        idNumber: "AAAA11110002",
        isPrimary: true,
      },
      {
        fullName: "Rahul Nair",
        phone: "9876500003",
        idType: "AADHAAR",
        idNumber: "AAAA11110003",
        isPrimary: false,
      },
    ],
    checkInOffsetMs: -2 * DAY,
    expectedOutOffsetMs: "todayCheckout",
  },
  {
    roomNumber: "203",
    guests: [
      {
        fullName: "Meera Iyer",
        phone: "9876500004",
        idType: "PASSPORT",
        idNumber: "P11110004",
        isPrimary: true,
      },
      {
        fullName: "Kiran Iyer",
        phone: "9876500005",
        idType: "PASSPORT",
        idNumber: "P11110005",
        isPrimary: false,
      },
    ],
    checkInOffsetMs: -3 * HOUR,
    expectedOutOffsetMs: 1 * DAY,
  },
  {
    roomNumber: "209",
    guests: [
      {
        fullName: "Vikram Rao",
        phone: "9876500006",
        idType: "AADHAAR",
        idNumber: "AAAA11110006",
        isPrimary: true,
      },
      {
        fullName: "Anita Rao",
        phone: "9876500007",
        idType: "AADHAAR",
        idNumber: "AAAA11110007",
        isPrimary: false,
      },
      {
        fullName: "Dev Rao",
        phone: "9876500008",
        idType: "AADHAAR",
        idNumber: "AAAA11110008",
        isPrimary: false,
      },
    ],
    checkInOffsetMs: -1 * DAY,
    expectedOutOffsetMs: 4 * DAY,
  },
];

export const SEED_PAST_STAY_COUNT = 40;

export const SEED_EXPECTED_KPIS = {
  totalRooms: 30,
  available: 25,
  occupied: 3,
  dueOut: 1,
  maintenance: 1,
  guestsInHouse: 8,
  occupancyPct: 13.8,
} as const;

const activePii = SEED_ACTIVE_STAYS.flatMap((stay) =>
  stay.guests.flatMap((g) => [g.fullName, g.phone]),
);

const pastPii = Array.from({ length: SEED_PAST_STAY_COUNT }, (_, i) => {
  const n = i + 1;
  return [`Past Guest ${n}`, `90000000${String(n).padStart(2, "0")}`];
}).flat();

export const SEED_PII_STRINGS: readonly string[] = [...activePii, ...pastPii];
