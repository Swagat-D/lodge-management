import { Types } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { Floor } from "@/lib/db/models/floor";
import { Room } from "@/lib/db/models/room";
import { Stay } from "@/lib/db/models/stay";
import { toId, toIso } from "@/lib/db/serialize";
import type { GuestRegisterRow, OccupancyReport, StayLedgerRow } from "@/lib/dto/reports";
import {
  computeOccupancy,
  nightsOfStay,
  type ReportRoom,
  type ReportStay,
} from "@/lib/reports/occupancy";
import { addDaysYmd, parseYmd } from "@/lib/reports/ranges";
import { getSettings } from "@/lib/services/settings";
import type { StayStatus } from "@/lib/types";

const REGISTER_HARD_CAP = 50_000;

type StayAggRow = {
  _id: Types.ObjectId;
  roomId: Types.ObjectId;
  status: StayStatus;
  checkInAt: Date;
  checkOutAt: Date | null;
  guestCount: number;
  guests?: Array<{
    fullName: string;
    phone: string;
    gender?: string | null;
    age?: number | null;
    idType: string;
    idNumber: string;
    nationality?: string | null;
    address?: string | null;
    isPrimary: boolean;
  }>;
};

async function loadReportRooms(): Promise<ReportRoom[]> {
  const rooms = await Room.find({ isArchived: false }).lean();
  const floorIds = [...new Set(rooms.map((room) => String(room.floorId)))];
  const floors = await Floor.find({
    _id: { $in: floorIds.map((id) => new Types.ObjectId(id)) },
  }).lean();
  const floorNameById = new Map(floors.map((floor) => [String(floor._id), floor.name] as const));

  return rooms.map((room) => ({
    id: toId(room._id),
    number: room.number,
    floorId: toId(room.floorId),
    floorName: floorNameById.get(String(room.floorId)) ?? "",
  }));
}

async function loadOverlappingStays(from: string, to: string, tz: string, withGuests: boolean) {
  const windowStart = parseYmd(from, tz);
  const windowEnd = parseYmd(addDaysYmd(to, 1, tz), tz);

  const project: Record<string, unknown> = {
    roomId: 1,
    status: 1,
    checkInAt: 1,
    checkOutAt: 1,
    guestCount: { $size: "$guests" },
  };
  if (withGuests) {
    project.guests = 1;
  }

  return Stay.aggregate<StayAggRow>([
    {
      $match: {
        status: { $ne: "CANCELLED" },
        checkInAt: { $lt: windowEnd },
        $or: [
          { checkOutAt: null },
          { checkOutAt: { $exists: false } },
          { checkOutAt: { $gte: windowStart } },
        ],
      },
    },
    { $project: project },
  ]);
}

function toReportStay(row: StayAggRow): ReportStay {
  return {
    id: toId(row._id),
    roomId: toId(row.roomId),
    status: row.status,
    checkInAt: row.checkInAt,
    checkOutAt: row.checkOutAt ?? null,
    guestCount: row.guestCount,
  };
}

export async function getOccupancyReport(
  range: { from: string; to: string },
  now = new Date(),
): Promise<OccupancyReport> {
  await connectDB();
  const settings = await getSettings();
  const tz = settings.timezone;
  const [rooms, stayRows] = await Promise.all([
    loadReportRooms(),
    loadOverlappingStays(range.from, range.to, tz, false),
  ]);

  return computeOccupancy({
    stays: stayRows.map(toReportStay),
    rooms,
    from: range.from,
    to: range.to,
    now,
    tz,
  });
}

export async function getGuestRegister(input: {
  from: string;
  to: string;
  page?: number;
  pageSize?: number;
}): Promise<GuestRegisterRow[]> {
  await connectDB();
  const settings = await getSettings();
  const tz = settings.timezone;
  const rooms = await loadReportRooms();
  const roomById = new Map(rooms.map((room) => [room.id, room] as const));
  const stayRows = await loadOverlappingStays(input.from, input.to, tz, true);

  const rows: GuestRegisterRow[] = [];
  for (const stay of stayRows) {
    const room = roomById.get(toId(stay.roomId));
    if (!room) continue;
    const guests = stay.guests ?? [];
    for (const guest of guests) {
      rows.push({
        stayId: toId(stay._id),
        roomNumber: room.number,
        floorName: room.floorName,
        fullName: guest.fullName,
        phone: guest.phone,
        gender: guest.gender ?? null,
        age: guest.age ?? null,
        idType: guest.idType,
        idNumber: guest.idNumber,
        nationality: guest.nationality ?? null,
        address: guest.address ?? null,
        isPrimary: guest.isPrimary,
        checkInAt: toIso(stay.checkInAt)!,
        checkOutAt: toIso(stay.checkOutAt),
        status: stay.status,
      });
    }
  }

  rows.sort((a, b) => a.checkInAt.localeCompare(b.checkInAt));

  if (input.page == null) {
    return rows.slice(0, REGISTER_HARD_CAP);
  }

  const page = Math.max(1, input.page);
  const pageSize = Math.min(Math.max(1, input.pageSize ?? 50), 200);
  const start = (page - 1) * pageSize;
  return rows.slice(start, start + pageSize);
}

export async function getStayLedger(input: { from: string; to: string }): Promise<StayLedgerRow[]> {
  await connectDB();
  const settings = await getSettings();
  const tz = settings.timezone;
  const rooms = await loadReportRooms();
  const roomById = new Map(rooms.map((room) => [room.id, room] as const));
  const stayRows = await loadOverlappingStays(input.from, input.to, tz, true);

  const rows: StayLedgerRow[] = [];
  for (const stay of stayRows) {
    const room = roomById.get(toId(stay.roomId));
    if (!room) continue;
    const primary = (stay.guests ?? []).find((guest) => guest.isPrimary);
    const reportStay = toReportStay(stay);
    rows.push({
      roomNumber: room.number,
      floorName: room.floorName,
      primaryGuestName: primary?.fullName ?? "",
      guestCount: stay.guestCount,
      checkInAt: toIso(stay.checkInAt)!,
      checkOutAt: toIso(stay.checkOutAt),
      nights: nightsOfStay(reportStay, new Date(), tz).length,
      status: stay.status,
    });
  }

  rows.sort((a, b) => a.checkInAt.localeCompare(b.checkInAt));
  return rows;
}
