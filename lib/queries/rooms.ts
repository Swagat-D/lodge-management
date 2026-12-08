import "server-only";

import { can } from "@/lib/auth/permissions";
import { requirePagePermission, requireUser } from "@/lib/auth/guards";
import { connectDB } from "@/lib/db/connect";
import { Floor } from "@/lib/db/models/floor";
import { Room } from "@/lib/db/models/room";
import { Stay } from "@/lib/db/models/stay";
import { toId } from "@/lib/db/serialize";
import {
  toAdminRoomView,
  toRestrictedRoomView,
  type DashboardTempData,
  type DashboardTempFloor,
  type MoveTargetRoom,
} from "@/lib/dto/rooms";
import { getSettings } from "@/lib/services/settings";
import { listMoveTargets } from "@/lib/services/stays";

export type {
  DashboardTempData,
  DashboardTempFloor,
  DashboardTempRoom,
  MoveTargetRoom,
} from "@/lib/dto/rooms";

export async function getDashboardTemp(): Promise<DashboardTempData> {
  const user = await requirePagePermission("dashboard:read");
  await connectDB();

  const [settings, floors, rooms, activeStays] = await Promise.all([
    getSettings(),
    Floor.find({ isArchived: false }).sort({ sortOrder: 1, level: 1 }).lean().exec(),
    Room.find({ isArchived: false }).lean().exec(),
    Stay.find({ status: "ACTIVE" }).lean().exec(),
  ]);

  const stayByRoom = new Map(activeStays.map((stay) => [toId(stay.roomId), stay]));
  const now = new Date();
  const full = can(user.role, "guest:read");

  const floorsOut: DashboardTempFloor[] = floors.map((floor) => {
    const floorRooms = rooms
      .filter((room) => toId(room.floorId) === toId(floor._id))
      .sort((a, b) =>
        a.number.localeCompare(b.number, undefined, { numeric: true, sensitivity: "base" }),
      )
      .map((room) => {
        const stay = stayByRoom.get(toId(room._id)) ?? null;
        const view = full
          ? toAdminRoomView(room, stay, now, settings.timezone)
          : toRestrictedRoomView(room, stay, now, settings.timezone);
        return { ...view, floorName: floor.name };
      });

    return {
      id: toId(floor._id),
      name: floor.name,
      level: floor.level,
      rooms: floorRooms,
    };
  });

  return {
    mode: full ? "full" : "restricted",
    timezone: settings.timezone,
    checkoutTime: settings.checkoutTime,
    lodgeName: settings.lodgeName,
    floors: floorsOut,
  };
}

export async function getAvailableRoomsForMove(stayId: string): Promise<MoveTargetRoom[]> {
  await requireUser();
  return listMoveTargets(stayId);
}
