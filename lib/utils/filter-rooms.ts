import type { DashboardFloor } from "@/lib/dto/dashboard";
import type { AdminRoomView, RestrictedRoomView } from "@/lib/dto/rooms";
import type { RoomStatus } from "@/lib/types";

export type FilterRoomsOptions = {
  q?: string;
  status?: RoomStatus | "ALL" | null;
  floorId?: string | null;
  mode: "full" | "restricted";
};

type AnyRoom = AdminRoomView | RestrictedRoomView;

function primaryGuestName(room: AnyRoom, mode: "full" | "restricted"): string | null {
  if (mode !== "full") return null;
  if (!("stay" in room) || !room.stay) return null;
  return room.stay.primaryGuestName ?? null;
}

function roomMatches(room: AnyRoom, opts: FilterRoomsOptions): boolean {
  const status = opts.status && opts.status !== "ALL" ? opts.status : null;
  if (status && room.status !== status) return false;

  const q = opts.q?.trim().toLowerCase();
  if (!q) return true;

  if (room.number.toLowerCase().startsWith(q)) return true;

  if (opts.mode === "full") {
    const name = primaryGuestName(room, opts.mode);
    if (name && name.toLowerCase().includes(q)) return true;
  }

  return false;
}

export function filterRooms<R extends AnyRoom>(
  floors: DashboardFloor<R>[],
  opts: FilterRoomsOptions,
): DashboardFloor<R>[] {
  const floorId = opts.floorId?.trim() || null;

  return floors
    .filter((floor) => (floorId ? floor.id === floorId : true))
    .map((floor) => ({
      ...floor,
      rooms: floor.rooms.filter((room) => roomMatches(room, opts)),
    }))
    .filter((floor) => floor.rooms.length > 0);
}
