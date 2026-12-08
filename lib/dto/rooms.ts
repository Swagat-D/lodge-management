import { toId, toIso } from "@/lib/db/serialize";
import { toActiveStayView, type ActiveStayView } from "@/lib/dto/stays";
import type { Gender, IdType, RoomStatus, RoomType } from "@/lib/types";
import { deriveRoomStatus } from "@/lib/utils/status";

export type RestrictedRoomView = {
  id: string;
  number: string;
  floorId: string;
  type: RoomType;
  capacity: number;
  status: RoomStatus;
  guestCount: number;
  expectedCheckOutAt: string | null;
  isUnderMaintenance: boolean;
  maintenanceNote: string | null;
};

export type AdminRoomView = RestrictedRoomView & {
  stay: ActiveStayView | null;
};

export type MoveTargetRoom = {
  id: string;
  number: string;
  type: RoomType;
  capacity: number;
  floorId: string;
  floorName: string;
  floorLevel: number;
};

type RoomSource = {
  _id: unknown;
  number: string;
  floorId: unknown;
  type: RoomType;
  capacity: number;
  isUnderMaintenance: boolean;
  maintenanceNote?: string;
};

type GuestSource = {
  _id: unknown;
  fullName: string;
  phone: string;
  email?: string;
  gender?: Gender;
  age?: number;
  idType: IdType;
  idNumber: string;
  address?: string;
  nationality?: string;
  isPrimary: boolean;
};

/** Full active stay (admin) or guestCount-only stay (restricted aggregation). */
type ActiveStaySource = {
  _id: unknown;
  expectedCheckOutAt: Date;
  checkInAt?: Date;
  guests?: GuestSource[];
  guestCount?: number;
  purpose?: string;
  notes?: string;
};

function stayGuestCount(activeStay: ActiveStaySource): number {
  if (typeof activeStay.guestCount === "number") return activeStay.guestCount;
  return activeStay.guests?.length ?? 0;
}

export function toRestrictedRoomView(
  room: RoomSource,
  activeStay: ActiveStaySource | null,
  now: Date,
  tz: string,
): RestrictedRoomView {
  const status = deriveRoomStatus(
    {
      isUnderMaintenance: room.isUnderMaintenance,
      activeStay: activeStay ? { expectedCheckOutAt: activeStay.expectedCheckOutAt } : null,
    },
    now,
    tz,
  );

  return {
    id: toId(room._id),
    number: room.number,
    floorId: toId(room.floorId),
    type: room.type,
    capacity: room.capacity,
    status,
    guestCount: activeStay ? stayGuestCount(activeStay) : 0,
    expectedCheckOutAt: activeStay ? toIso(activeStay.expectedCheckOutAt) : null,
    isUnderMaintenance: room.isUnderMaintenance,
    maintenanceNote: room.maintenanceNote ?? null,
  };
}

export function toAdminRoomView(
  room: RoomSource,
  activeStay: ActiveStaySource | null,
  now: Date,
  tz: string,
): AdminRoomView {
  const restricted = toRestrictedRoomView(room, activeStay, now, tz);
  const stayForView =
    activeStay && activeStay.checkInAt && activeStay.guests
      ? {
          _id: activeStay._id,
          checkInAt: activeStay.checkInAt,
          expectedCheckOutAt: activeStay.expectedCheckOutAt,
          guests: activeStay.guests,
          purpose: activeStay.purpose,
          notes: activeStay.notes,
        }
      : null;

  return {
    id: restricted.id,
    number: restricted.number,
    floorId: restricted.floorId,
    type: restricted.type,
    capacity: restricted.capacity,
    status: restricted.status,
    guestCount: restricted.guestCount,
    expectedCheckOutAt: restricted.expectedCheckOutAt,
    isUnderMaintenance: restricted.isUnderMaintenance,
    maintenanceNote: restricted.maintenanceNote,
    stay: stayForView ? toActiveStayView(stayForView) : null,
  };
}
