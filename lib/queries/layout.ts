import "server-only";

import { requirePagePermission } from "@/lib/auth/guards";
import type { FloorView, RoomAdminRow } from "@/lib/dto/layout";
import { listFloors } from "@/lib/services/floors";
import { listRooms } from "@/lib/services/rooms";

export type LayoutManagerData = {
  floors: FloorView[];
  roomsByFloor: Record<string, RoomAdminRow[]>;
};

export async function getLayoutManagerData(): Promise<LayoutManagerData> {
  await requirePagePermission("layout:manage");
  const floors = await listFloors({ includeArchived: false });
  const rooms = await listRooms({ includeArchived: false });

  const roomsByFloor: Record<string, RoomAdminRow[]> = {};
  for (const floor of floors) {
    roomsByFloor[floor.id] = [];
  }
  for (const room of rooms) {
    const list = roomsByFloor[room.floorId] ?? (roomsByFloor[room.floorId] = []);
    list.push(room);
  }

  return { floors, roomsByFloor };
}
