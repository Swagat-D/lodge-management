import { connectDB } from "@/lib/db/connect";
import { Floor } from "@/lib/db/models/floor";
import { Room } from "@/lib/db/models/room";
import { Stay } from "@/lib/db/models/stay";
import { toId } from "@/lib/db/serialize";
import type { FloorView } from "@/lib/dto/layout";
import { AppError } from "@/lib/errors";
import { logAudit } from "@/lib/services/audit";
import type { Actor } from "@/lib/types";
import type { FloorInput } from "@/lib/validation/layout";

function toFloorView(
  doc: {
    _id: unknown;
    name: string;
    level: number;
    sortOrder: number;
    isArchived: boolean;
  },
  roomCount: number,
): FloorView {
  return {
    id: toId(doc._id),
    name: doc.name,
    level: doc.level,
    sortOrder: doc.sortOrder,
    roomCount,
    isArchived: doc.isArchived,
  };
}

export async function listFloors(
  options: {
    includeArchived?: boolean;
  } = {},
): Promise<FloorView[]> {
  const includeArchived = options.includeArchived ?? false;
  await connectDB();

  const filter = includeArchived ? {} : { isArchived: false };
  const floors = await Floor.find(filter).lean().exec();
  floors.sort((a, b) => {
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.level - b.level;
  });

  const floorIds = floors.map((f) => f._id);
  const roomCounts = await Room.aggregate<{ _id: unknown; count: number }>([
    {
      $match: {
        floorId: { $in: floorIds },
        isArchived: false,
      },
    },
    { $group: { _id: "$floorId", count: { $sum: 1 } } },
  ]);

  const countByFloor = new Map(roomCounts.map((row) => [toId(row._id), row.count]));

  return floors.map((floor) => toFloorView(floor, countByFloor.get(toId(floor._id)) ?? 0));
}

export async function createFloor(input: FloorInput, actor: Actor): Promise<FloorView> {
  await connectDB();

  const existingLevel = await Floor.findOne({ level: input.level }).lean();
  if (existingLevel) {
    throw new AppError("CONFLICT", `Floor level ${input.level} already exists.`);
  }

  const maxSort = await Floor.findOne({}).sort({ sortOrder: -1 }).select("sortOrder").lean();
  const sortOrder = (maxSort?.sortOrder ?? 0) + 1;

  let created;
  try {
    created = await Floor.create({
      name: input.name,
      level: input.level,
      sortOrder,
      isArchived: false,
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: unknown }).code === 11000
    ) {
      throw new AppError("CONFLICT", `Floor level ${input.level} already exists.`);
    }
    throw error;
  }

  const view = toFloorView(created, 0);
  await logAudit({
    actorId: actor.id,
    action: "FLOOR_CREATE",
    entity: "floor",
    entityId: view.id,
    summary: `Created floor ${view.name}`,
  });
  return view;
}

export async function updateFloor(id: string, input: FloorInput, actor: Actor): Promise<FloorView> {
  await connectDB();
  const floor = await Floor.findById(id);
  if (!floor) {
    throw new AppError("NOT_FOUND", "Floor not found.");
  }

  if (input.level !== floor.level) {
    const existingLevel = await Floor.findOne({
      level: input.level,
      _id: { $ne: floor._id },
    }).lean();
    if (existingLevel) {
      throw new AppError("CONFLICT", `Floor level ${input.level} already exists.`);
    }
  }

  floor.name = input.name;
  floor.level = input.level;
  try {
    await floor.save();
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code: unknown }).code === 11000
    ) {
      throw new AppError("CONFLICT", `Floor level ${input.level} already exists.`);
    }
    throw error;
  }

  const roomCount = await Room.countDocuments({ floorId: floor._id, isArchived: false });
  const view = toFloorView(floor, roomCount);
  await logAudit({
    actorId: actor.id,
    action: "FLOOR_UPDATE",
    entity: "floor",
    entityId: view.id,
    summary: `Updated floor ${view.name}`,
  });
  return view;
}

export async function archiveFloor(id: string, actor: Actor): Promise<FloorView> {
  await connectDB();
  const floor = await Floor.findById(id);
  if (!floor) {
    throw new AppError("NOT_FOUND", "Floor not found.");
  }
  if (floor.isArchived) {
    const roomCount = await Room.countDocuments({ floorId: floor._id, isArchived: false });
    return toFloorView(floor, roomCount);
  }

  const rooms = await Room.find({ floorId: floor._id, isArchived: false }).select("_id").lean();
  const roomIds = rooms.map((r) => r._id);
  if (roomIds.length > 0) {
    const activeStay = await Stay.findOne({
      roomId: { $in: roomIds },
      status: "ACTIVE",
    }).lean();
    if (activeStay) {
      throw new AppError("CONFLICT", "Check out all guests on this floor before archiving it.");
    }
  }

  floor.isArchived = true;
  await floor.save();
  await Room.updateMany({ floorId: floor._id, isArchived: false }, { $set: { isArchived: true } });

  await logAudit({
    actorId: actor.id,
    action: "FLOOR_ARCHIVE",
    entity: "floor",
    entityId: toId(floor._id),
    summary: `Archived floor ${floor.name}`,
  });

  return toFloorView(floor, 0);
}

export async function reorderFloors(orderedIds: string[], actor: Actor): Promise<FloorView[]> {
  await connectDB();

  const floors = await Floor.find({ isArchived: false }).lean();
  const currentIds = new Set(floors.map((f) => toId(f._id)));
  const orderedSet = new Set(orderedIds);

  if (
    orderedIds.length !== currentIds.size ||
    orderedIds.length !== orderedSet.size ||
    ![...currentIds].every((id) => orderedSet.has(id))
  ) {
    throw new AppError("VALIDATION", "Ordered ids must match the non-archived floors exactly.");
  }

  await Promise.all(
    orderedIds.map((id, index) => Floor.updateOne({ _id: id }, { $set: { sortOrder: index + 1 } })),
  );

  await logAudit({
    actorId: actor.id,
    action: "FLOOR_UPDATE",
    entity: "floor",
    summary: "Reordered floors",
  });

  return listFloors({ includeArchived: false });
}
