import mongoose, { Types } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { Floor } from "@/lib/db/models/floor";
import { Room } from "@/lib/db/models/room";
import { Stay } from "@/lib/db/models/stay";
import { toId } from "@/lib/db/serialize";
import type { RoomAdminRow } from "@/lib/dto/layout";
import { AppError } from "@/lib/errors";
import { logAudit } from "@/lib/services/audit";
import type { Actor, RoomType } from "@/lib/types";
import type { BulkRoomsInput, MaintenanceInput, RoomInput } from "@/lib/validation/layout";
import { generateRoomNumbers } from "@/lib/utils/room-numbers";

export { generateRoomNumbers } from "@/lib/utils/room-numbers";

export function naturalRoomNumberCompare(a: string, b: string): number {
  return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
}

function normalizeRoomNumber(number: string): string {
  return number.trim().toUpperCase();
}

type RoomLean = {
  _id: unknown;
  number: string;
  floorId: unknown;
  type: RoomType;
  capacity: number;
  amenities: string[];
  isUnderMaintenance: boolean;
  maintenanceNote?: string;
  isArchived: boolean;
  sortOrder: number;
};

function toRoomAdminRow(room: RoomLean, floorName: string, hasActiveStay: boolean): RoomAdminRow {
  return {
    id: toId(room._id),
    number: room.number,
    floorId: toId(room.floorId),
    floorName,
    type: room.type,
    capacity: room.capacity,
    amenities: room.amenities ?? [],
    isUnderMaintenance: room.isUnderMaintenance,
    maintenanceNote: room.maintenanceNote ?? null,
    isArchived: room.isArchived,
    hasActiveStay,
  };
}

export async function listRooms(
  options: {
    floorId?: string;
    includeArchived?: boolean;
  } = {},
): Promise<RoomAdminRow[]> {
  const includeArchived = options.includeArchived ?? false;
  await connectDB();

  const roomFilter: Record<string, unknown> = {};
  if (!includeArchived) roomFilter.isArchived = false;
  if (options.floorId) roomFilter.floorId = options.floorId;

  const rooms = (await Room.find(roomFilter).lean().exec()) as RoomLean[];
  const floorIds = [...new Set(rooms.map((r) => toId(r.floorId)))];
  const floors = await Floor.find({ _id: { $in: floorIds } })
    .select("name sortOrder")
    .lean();
  const floorById = new Map(
    floors.map((f) => [toId(f._id), { name: f.name, sortOrder: f.sortOrder }]),
  );

  const roomIds = rooms.map((r) => new Types.ObjectId(toId(r._id)));
  const activeStays = await Stay.find({
    roomId: { $in: roomIds },
    status: "ACTIVE",
  })
    .select("roomId")
    .lean();
  const activeRoomIds = new Set(activeStays.map((s) => toId(s.roomId)));

  rooms.sort((a, b) => {
    const floorA = floorById.get(toId(a.floorId))?.sortOrder ?? 0;
    const floorB = floorById.get(toId(b.floorId))?.sortOrder ?? 0;
    if (floorA !== floorB) return floorA - floorB;
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return naturalRoomNumberCompare(a.number, b.number);
  });

  return rooms.map((room) =>
    toRoomAdminRow(
      room,
      floorById.get(toId(room.floorId))?.name ?? "",
      activeRoomIds.has(toId(room._id)),
    ),
  );
}

async function assertFloorUsable(floorId: string) {
  const floor = await Floor.findById(floorId);
  if (!floor || floor.isArchived) {
    throw new AppError("NOT_FOUND", "Floor not found.");
  }
  return floor;
}

export async function createRoom(input: RoomInput, actor: Actor): Promise<RoomAdminRow> {
  await connectDB();
  const floor = await assertFloorUsable(input.floorId);
  const number = normalizeRoomNumber(input.number);

  const existing = await Room.findOne({ number }).lean();
  if (existing) {
    throw new AppError("CONFLICT", `Room ${number} already exists.`);
  }

  const maxSort = await Room.findOne({ floorId: floor._id })
    .sort({ sortOrder: -1 })
    .select("sortOrder")
    .lean();
  const sortOrder = (maxSort?.sortOrder ?? 0) + 1;

  let created;
  try {
    created = await Room.create({
      number,
      floorId: floor._id,
      type: input.type,
      capacity: input.capacity,
      amenities: input.amenities ?? [],
      isUnderMaintenance: false,
      isArchived: false,
      sortOrder,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: unknown }).code === 11000
    ) {
      throw new AppError("CONFLICT", `Room ${number} already exists.`);
    }
    throw error;
  }

  const view = toRoomAdminRow(created, floor.name, false);
  await logAudit({
    actorId: actor.id,
    action: "ROOM_CREATE",
    entity: "room",
    entityId: view.id,
    summary: `Created room ${view.number}`,
  });
  return view;
}

export async function bulkCreateRooms(
  input: BulkRoomsInput,
  actor: Actor,
): Promise<{ created: number; numbers: string[]; skipped: string[] }> {
  await connectDB();
  const floor = await assertFloorUsable(input.floorId);

  const numbers = generateRoomNumbers({
    prefix: input.prefix ?? "",
    start: input.start,
    end: input.end,
    padTo: input.padTo,
  }).map(normalizeRoomNumber);

  // Archived rooms keep their numbers too: a number is only ever used once.
  const existing = await Room.find({ number: { $in: numbers } })
    .select("number")
    .lean();
  const taken = new Set(existing.map((room) => room.number));
  const skipped = input.skipExisting
    ? numbers.filter((number) => taken.has(number)).sort(naturalRoomNumberCompare)
    : [];
  const toCreate = input.skipExisting ? numbers.filter((number) => !taken.has(number)) : numbers;
  if (toCreate.length === 0) {
    throw new AppError("CONFLICT", "All of these room numbers already exist.");
  }
  if (!input.skipExisting && existing.length > 0) {
    const listed = existing
      .map((r) => r.number)
      .sort(naturalRoomNumberCompare)
      .slice(0, 5);
    throw new AppError("CONFLICT", `Rooms ${listed.join(", ")} already exist.`);
  }

  const maxSort = await Room.findOne({ floorId: floor._id })
    .sort({ sortOrder: -1 })
    .select("sortOrder")
    .lean();
  let nextSort = (maxSort?.sortOrder ?? 0) + 1;

  const docs = toCreate.map((number) => ({
    number,
    floorId: floor._id,
    type: input.type,
    capacity: input.capacity,
    amenities: [] as string[],
    isUnderMaintenance: false,
    isArchived: false,
    sortOrder: nextSort++,
  }));

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await Room.insertMany(docs, { session });
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: unknown }).code === 11000
    ) {
      throw new AppError("CONFLICT", "One or more rooms already exist.");
    }
    throw error;
  } finally {
    await session.endSession();
  }

  await logAudit({
    actorId: actor.id,
    action: "ROOM_BULK_CREATE",
    entity: "room",
    entityId: toId(floor._id),
    summary: `Added ${toCreate.length} rooms to ${floor.name}${
      skipped.length > 0 ? ` (skipped ${skipped.join(", ")})` : ""
    }`,
  });

  return { created: toCreate.length, numbers: toCreate, skipped };
}

export async function updateRoom(
  id: string,
  patch: {
    number?: string;
    floorId?: string;
    type?: RoomType;
    capacity?: number;
    amenities?: string[];
  },
  actor: Actor,
): Promise<RoomAdminRow> {
  await connectDB();
  const room = await Room.findById(id);
  if (!room || room.isArchived) {
    throw new AppError("NOT_FOUND", "Room not found.");
  }

  if (patch.floorId !== undefined && toId(room.floorId) !== patch.floorId) {
    await assertFloorUsable(patch.floorId);
    room.floorId = new mongoose.Types.ObjectId(patch.floorId);
  }

  if (patch.number !== undefined) {
    const number = normalizeRoomNumber(patch.number);
    if (number !== room.number) {
      const existing = await Room.findOne({ number, _id: { $ne: room._id } }).lean();
      if (existing) {
        throw new AppError("CONFLICT", `Room ${number} already exists.`);
      }
      room.number = number;
    }
  }

  if (patch.capacity !== undefined) {
    const activeStay = await Stay.findOne({ roomId: room._id, status: "ACTIVE" }).lean();
    if (activeStay && activeStay.guests.length > patch.capacity) {
      throw new AppError(
        "CONFLICT",
        `Room has ${activeStay.guests.length} guests; capacity can't be lower.`,
      );
    }
  }

  if (patch.type !== undefined) room.type = patch.type;
  if (patch.capacity !== undefined) room.capacity = patch.capacity;
  if (patch.amenities !== undefined) room.amenities = patch.amenities;

  try {
    await room.save();
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: unknown }).code === 11000
    ) {
      throw new AppError("CONFLICT", `Room ${room.number} already exists.`);
    }
    throw error;
  }

  const floor = await Floor.findById(room.floorId).lean();
  const hasActiveStay = Boolean(await Stay.exists({ roomId: room._id, status: "ACTIVE" }));
  const view = toRoomAdminRow(room, floor?.name ?? "", hasActiveStay);
  await logAudit({
    actorId: actor.id,
    action: "ROOM_UPDATE",
    entity: "room",
    entityId: view.id,
    summary: `Updated room ${view.number}`,
  });
  return view;
}

export async function archiveRoom(id: string, actor: Actor): Promise<RoomAdminRow> {
  await connectDB();
  const room = await Room.findById(id);
  if (!room) {
    throw new AppError("NOT_FOUND", "Room not found.");
  }

  const activeStay = await Stay.findOne({ roomId: room._id, status: "ACTIVE" }).lean();
  if (activeStay) {
    throw new AppError("CONFLICT", `Check out guests before archiving room ${room.number}.`);
  }

  room.isArchived = true;
  await room.save();

  const floor = await Floor.findById(room.floorId).lean();
  const view = toRoomAdminRow(room, floor?.name ?? "", false);
  await logAudit({
    actorId: actor.id,
    action: "ROOM_ARCHIVE",
    entity: "room",
    entityId: view.id,
    summary: `Archived room ${view.number}`,
  });
  return view;
}

export async function setMaintenance(input: MaintenanceInput, actor: Actor): Promise<RoomAdminRow> {
  await connectDB();
  const room = await Room.findById(input.roomId);
  if (!room || room.isArchived) {
    throw new AppError("NOT_FOUND", "Room not found.");
  }

  room.isUnderMaintenance = input.isUnderMaintenance;
  if (input.isUnderMaintenance) {
    room.maintenanceNote = input.note?.trim() || undefined;
  } else {
    room.maintenanceNote = undefined;
  }
  await room.save();

  const floor = await Floor.findById(room.floorId).lean();
  const hasActiveStay = Boolean(await Stay.exists({ roomId: room._id, status: "ACTIVE" }));
  const view = toRoomAdminRow(room, floor?.name ?? "", hasActiveStay);

  const summary = input.isUnderMaintenance
    ? `Room ${room.number} marked under maintenance`
    : `Room ${room.number} back in service`;

  await logAudit({
    actorId: actor.id,
    action: "ROOM_MAINTENANCE",
    entity: "room",
    entityId: view.id,
    summary,
  });
  return view;
}

export type AvailableRoomOption = {
  id: string;
  number: string;
  floorName: string;
  type: RoomType;
  capacity: number;
};

export async function listAvailableRooms(): Promise<AvailableRoomOption[]> {
  await connectDB();
  const rooms = await Room.find({ isArchived: false, isUnderMaintenance: false }).lean().exec();
  const floors = await Floor.find({ isArchived: false }).select("name").lean().exec();
  const floorName = new Map(floors.map((floor) => [toId(floor._id), floor.name] as const));
  const active = await Stay.find({ status: "ACTIVE" }).select("roomId").lean().exec();
  const taken = new Set(active.map((stay) => toId(stay.roomId)));

  return rooms
    .filter((room) => !taken.has(toId(room._id)) && floorName.has(toId(room.floorId)))
    .map((room) => ({
      id: toId(room._id),
      number: room.number,
      floorName: floorName.get(toId(room.floorId)) ?? "",
      type: room.type,
      capacity: room.capacity,
    }))
    .sort((a, b) => naturalRoomNumberCompare(a.number, b.number));
}
