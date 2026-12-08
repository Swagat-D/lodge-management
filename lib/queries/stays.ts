import "server-only";

import { notFound } from "next/navigation";
import { can } from "@/lib/auth/permissions";
import { requirePagePermission, requireUser } from "@/lib/auth/guards";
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
import type { FloorOption, StayListItem, StayTimelineItem } from "@/lib/dto/stays";
import { AppError } from "@/lib/errors";
import {
  countStaysByTab,
  getStaySummary,
  listStaysForRoom,
  searchStays,
  type StaySummary,
} from "@/lib/services/stays";
import { getSettings } from "@/lib/services/settings";
import { staySearchSchema, type StaySearchInput } from "@/lib/validation/stays";
import { toId } from "@/lib/db/serialize";

export type { FloorOption };

export type StaysPageData = {
  items: StayListItem[];
  total: number;
  page: number;
  pageSize: number;
  activeCount: number;
  pastCount: number;
  timezone: string;
  floors: FloorOption[];
  query: StaySearchInput;
  summary: StaySummary;
  canCheckOut: boolean;
  checkoutTime: string;
  generatedAt: string;
};

export type RoomPageData =
  | {
      mode: "full";
      room: AdminRoomView & { floorName: string };
      timezone: string;
      checkoutTime: string;
      history: {
        total: number;
        page: number;
        pageSize: number;
        timeline: StayTimelineItem[];
      };
    }
  | {
      mode: "restricted";
      room: RestrictedRoomView & { floorName: string };
      timezone: string;
      checkoutTime: string;
    };

function parseSearchParams(raw: Record<string, string | string[] | undefined>): StaySearchInput {
  const one = (key: string) => {
    const value = raw[key];
    return Array.isArray(value) ? value[0] : value;
  };
  return staySearchSchema.parse({
    tab: one("tab") || "active",
    q: one("q") || undefined,
    from: one("from") || undefined,
    to: one("to") || undefined,
    floorId: one("floorId") || undefined,
    page: one("page") || 1,
    pageSize: one("pageSize") || 25,
  });
}

export async function getStaysPage(
  searchParams: Record<string, string | string[] | undefined>,
): Promise<StaysPageData> {
  const user = await requirePagePermission("guest:read");
  const query = parseSearchParams(searchParams);
  const settings = await getSettings();
  await connectDB();

  const [result, counts, floors, summary] = await Promise.all([
    searchStays(query, settings.timezone),
    countStaysByTab(),
    Floor.find({ isArchived: false }).sort({ level: 1 }).select("name level").lean().exec(),
    getStaySummary(settings.timezone),
  ]);

  return {
    canCheckOut: can(user.role, "stay:write"),
    summary,
    checkoutTime: settings.checkoutTime,
    generatedAt: new Date().toISOString(),
    items: result.items,
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
    activeCount: counts.active,
    pastCount: counts.past,
    timezone: settings.timezone,
    floors: floors.map((floor) => ({
      id: toId(floor._id),
      name: floor.name,
      level: floor.level,
    })),
    query,
  };
}

export async function getRoomPage(roomId: string, historyPage = 1): Promise<RoomPageData> {
  const user = await requireUser();
  await connectDB();

  const room = await Room.findById(roomId).lean().exec();
  if (!room || room.isArchived) {
    notFound();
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
    const history = await listStaysForRoom(roomId, { page: historyPage, pageSize: 10 });
    return {
      mode: "full",
      room: {
        ...view,
        floorName,
      },
      timezone: settings.timezone,
      checkoutTime: settings.checkoutTime,
      history: {
        total: history.total,
        page: history.page,
        pageSize: history.pageSize,
        timeline: history.timeline,
      },
    };
  }

  const view = toRestrictedRoomView(room, activeStay, now, tz);
  return {
    mode: "restricted",
    room: {
      ...view,
      floorName,
    },
    timezone: settings.timezone,
    checkoutTime: settings.checkoutTime,
  };
}

export type RoomDetailResult =
  | { mode: "full"; room: AdminRoomView & { floorName: string } }
  | { mode: "restricted"; room: RestrictedRoomView & { floorName: string } };

/** @deprecated Prefer getRoomPage for the room detail route. Kept for room sheet callers. */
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
        ...view,
        floorName,
      },
    };
  }

  const view = toRestrictedRoomView(room, activeStay, now, tz);
  return {
    mode: "restricted",
    room: {
      ...view,
      floorName,
    },
  };
}
