import "server-only";

import { can } from "@/lib/auth/permissions";
import { requireUser } from "@/lib/auth/guards";
import { connectDB } from "@/lib/db/connect";
import { Floor } from "@/lib/db/models/floor";
import { Room } from "@/lib/db/models/room";
import { Stay } from "@/lib/db/models/stay";
import {
  toAdminRoomView,
  toRestrictedRoomView,
  type AdminRoomView,
  type RestrictedRoomView,
} from "@/lib/dto/rooms";
import { AppError } from "@/lib/errors";
import { getSettings } from "@/lib/services/settings";

export type RoomDetailResult =
  | { mode: "full"; room: AdminRoomView & { floorName: string } }
  | { mode: "restricted"; room: RestrictedRoomView & { floorName: string } };

export async function getRoomDetail(roomId: string): Promise<RoomDetailResult> {
  const user = await requireUser();
  await connectDB();

  const room = await Room.findById(roomId).lean().exec();
  if (!room || room.isArchived) {
    throw new AppError("NOT_FOUND", "Room not found.");
  }

  const [floor, activeStay, settings] = await Promise.all([
    Floor.findById(room.floorId).select("name").lean().exec(),
    Stay.findOne({ roomId: room._id, status: "ACTIVE" }).lean().exec(),
    getSettings(),
  ]);

  const floorName = floor?.name ?? "";
  const now = new Date();
  const tz = settings.timezone;

  if (can(user.role, "guest:read")) {
    const view = toAdminRoomView(room, activeStay, now, tz);
    return {
      mode: "full",
      room: {
        id: view.id,
        number: view.number,
        floorId: view.floorId,
        type: view.type,
        capacity: view.capacity,
        status: view.status,
        guestCount: view.guestCount,
        expectedCheckOutAt: view.expectedCheckOutAt,
        isUnderMaintenance: view.isUnderMaintenance,
        maintenanceNote: view.maintenanceNote,
        stay: view.stay,
        floorName,
      },
    };
  }

  const view = toRestrictedRoomView(room, activeStay, now, tz);
  return {
    mode: "restricted",
    room: {
      id: view.id,
      number: view.number,
      floorId: view.floorId,
      type: view.type,
      capacity: view.capacity,
      status: view.status,
      guestCount: view.guestCount,
      expectedCheckOutAt: view.expectedCheckOutAt,
      isUnderMaintenance: view.isUnderMaintenance,
      maintenanceNote: view.maintenanceNote,
      floorName,
    },
  };
}
