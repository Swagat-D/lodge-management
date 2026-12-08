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

export type DashboardTempRoom = (AdminRoomView | RestrictedRoomView) & {
  floorName: string;
};

export type DashboardTempFloor = {
  id: string;
  name: string;
  level: number;
  rooms: DashboardTempRoom[];
};

export type DashboardTempData = {
  mode: "full" | "restricted";
  timezone: string;
  checkoutTime: string;
  lodgeName: string;
  floors: DashboardTempFloor[];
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

type ActiveStaySource = {
  _id: unknown;
  checkInAt: Date;
  expectedCheckOutAt: Date;
  guests: Array<{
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
  }>;
  purpose?: string;
  notes?: string;
};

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
    guestCount: activeStay ? activeStay.guests.length : 0,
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
    stay: activeStay ? toActiveStayView(activeStay) : null,
  };
}
