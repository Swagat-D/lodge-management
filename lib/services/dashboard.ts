import { connectDB } from "@/lib/db/connect";
import { Floor } from "@/lib/db/models/floor";
import { Room } from "@/lib/db/models/room";
import { Settings } from "@/lib/db/models/settings";
import { Stay } from "@/lib/db/models/stay";
import { toId, toIso } from "@/lib/db/serialize";
import type { DashboardData, DashboardKpis } from "@/lib/dto/dashboard";
import { toAdminRoomView, toRestrictedRoomView } from "@/lib/dto/rooms";
import type { Gender, IdType, RoomStatus } from "@/lib/types";

export function computeKpis(rooms: { status: RoomStatus; guestCount: number }[]): DashboardKpis {
  let available = 0;
  let occupied = 0;
  let dueOut = 0;
  let maintenance = 0;
  let guestsInHouse = 0;

  for (const room of rooms) {
    switch (room.status) {
      case "AVAILABLE":
        available += 1;
        break;
      case "OCCUPIED":
        occupied += 1;
        guestsInHouse += room.guestCount;
        break;
      case "DUE_OUT":
        dueOut += 1;
        guestsInHouse += room.guestCount;
        break;
      case "MAINTENANCE":
        maintenance += 1;
        break;
    }
  }

  const totalRooms = rooms.length;
  const denominator = totalRooms - maintenance;
  const occupancyPct =
    denominator === 0 ? 0 : Math.round(((occupied + dueOut) / denominator) * 1000) / 10;

  return {
    totalRooms,
    available,
    occupied,
    dueOut,
    maintenance,
    occupancyPct,
    guestsInHouse,
  };
}

type RestrictedStayLean = {
  _id: unknown;
  roomId: unknown;
  expectedCheckOutAt: Date;
  guestCount: number;
};

type FullStayLean = {
  _id: unknown;
  roomId: unknown;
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

function naturalRoomSort(a: { number: string }, b: { number: string }) {
  return a.number.localeCompare(b.number, undefined, { numeric: true, sensitivity: "base" });
}

export async function getDashboard(opts: {
  mode: "full" | "restricted";
  now?: Date;
}): Promise<DashboardData> {
  await connectDB();
  const now = opts.now ?? new Date();

  const floorsQuery = Floor.find({ isArchived: false }).sort({ sortOrder: 1, level: 1 }).lean();
  const roomsQuery = Room.find({ isArchived: false }).lean();
  const settingsQuery = Settings.findOne({ key: "lodge" }).lean();

  const staysQuery =
    opts.mode === "restricted"
      ? Stay.aggregate<RestrictedStayLean>([
          { $match: { status: "ACTIVE" } },
          {
            $project: {
              roomId: 1,
              expectedCheckOutAt: 1,
              guestCount: { $size: "$guests" },
            },
          },
        ])
      : Stay.find({ status: "ACTIVE" })
          .select("roomId checkInAt expectedCheckOutAt guests purpose notes")
          .lean<FullStayLean[]>();

  const [settingsDoc, floors, rooms, stays] = await Promise.all([
    settingsQuery.exec(),
    floorsQuery.exec(),
    roomsQuery.exec(),
    staysQuery,
  ]);

  if (!settingsDoc) {
    throw new Error("Lodge settings are missing");
  }

  const timezone = settingsDoc.timezone;
  const lodgeName = settingsDoc.lodgeName;
  const stayByRoom = new Map(stays.map((stay) => [toId(stay.roomId), stay] as const));

  if (opts.mode === "full") {
    const floorsOut = floors.map((floor) => {
      const floorRooms = rooms
        .filter((room) => toId(room.floorId) === toId(floor._id))
        .sort(naturalRoomSort)
        .map((room) => {
          const stay = (stayByRoom.get(toId(room._id)) as FullStayLean | undefined) ?? null;
          return toAdminRoomView(room, stay, now, timezone);
        });

      return {
        id: toId(floor._id),
        name: floor.name,
        level: floor.level,
        rooms: floorRooms,
      };
    });

    const flatRooms = floorsOut.flatMap((floor) => floor.rooms);
    return {
      mode: "full",
      generatedAt: toIso(now)!,
      timezone,
      lodgeName,
      kpis: computeKpis(flatRooms),
      floors: floorsOut,
    };
  }

  const floorsOut = floors.map((floor) => {
    const floorRooms = rooms
      .filter((room) => toId(room.floorId) === toId(floor._id))
      .sort(naturalRoomSort)
      .map((room) => {
        const stay = (stayByRoom.get(toId(room._id)) as RestrictedStayLean | undefined) ?? null;
        return toRestrictedRoomView(
          room,
          stay
            ? {
                _id: stay._id,
                expectedCheckOutAt: stay.expectedCheckOutAt,
                guestCount: stay.guestCount,
              }
            : null,
          now,
          timezone,
        );
      });

    return {
      id: toId(floor._id),
      name: floor.name,
      level: floor.level,
      rooms: floorRooms,
    };
  });

  const flatRooms = floorsOut.flatMap((floor) => floor.rooms);
  return {
    mode: "restricted",
    generatedAt: toIso(now)!,
    timezone,
    lodgeName,
    kpis: computeKpis(flatRooms),
    floors: floorsOut,
  };
}
