export const ROLES = ["SUPER_ADMIN", "ADMIN", "STAFF"] as const;
export type Role = (typeof ROLES)[number];

export const ROOM_STATUSES = ["AVAILABLE", "OCCUPIED", "DUE_OUT", "MAINTENANCE"] as const;
export type RoomStatus = (typeof ROOM_STATUSES)[number];

export const STAY_STATUSES = ["ACTIVE", "CHECKED_OUT", "CANCELLED"] as const;
export type StayStatus = (typeof STAY_STATUSES)[number];

export const ID_TYPES = [
  "AADHAAR",
  "PASSPORT",
  "DRIVING_LICENSE",
  "VOTER_ID",
  "PAN",
  "OTHER",
] as const;
export type IdType = (typeof ID_TYPES)[number];

export const GENDERS = ["MALE", "FEMALE", "OTHER"] as const;
export type Gender = (typeof GENDERS)[number];

export const ROOM_TYPES = ["SINGLE", "DOUBLE", "TRIPLE", "FAMILY", "DORM", "SUITE"] as const;
export type RoomType = (typeof ROOM_TYPES)[number];

export type Actor = { id: string; role: Role };
export type SessionUser = { id: string; name: string; email: string; role: Role };

export type AppErrorCode =
  "NOT_FOUND" | "CONFLICT" | "VALIDATION" | "FORBIDDEN" | "UNAUTHENTICATED" | "RATE_LIMITED";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; code: AppErrorCode; error: string; fieldErrors?: Record<string, string[]> };
