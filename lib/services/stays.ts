import mongoose, { Types, type HydratedDocument } from "mongoose";
import { connectDB } from "@/lib/db/connect";
import { Floor } from "@/lib/db/models/floor";
import { Room } from "@/lib/db/models/room";
import { Stay, type GuestSubdoc, type StayDoc } from "@/lib/db/models/stay";
import { toId, toIso } from "@/lib/db/serialize";
import { toActiveStayView, type ActiveStayView } from "@/lib/dto/stays";
import { AppError } from "@/lib/errors";
import { logAudit } from "@/lib/services/audit";
import type { MoveTargetRoom } from "@/lib/dto/rooms";
import type { Actor } from "@/lib/types";
import type {
  AddGuestInput,
  CancelStayInput,
  CheckInInput,
  CheckOutInput,
  GuestInput,
  MoveStayInput,
  RemoveGuestInput,
  UpdateGuestInput,
  UpdateStayInput,
} from "@/lib/validation/stays";

export type StayResult = ActiveStayView & { roomId: string };

type RoomLean = {
  _id: Types.ObjectId;
  number: string;
  capacity: number;
  isUnderMaintenance: boolean;
  isArchived: boolean;
};

type StayDocument = HydratedDocument<StayDoc>;
type StayLean = StayDoc & { _id: Types.ObjectId };

function isDuplicateKey(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code: unknown }).code === 11000
  );
}

function guestFromInput(guest: GuestInput): Omit<GuestSubdoc, "_id"> {
  return {
    fullName: guest.fullName,
    phone: guest.phone,
    email: guest.email,
    gender: guest.gender,
    age: guest.age,
    idType: guest.idType,
    idNumber: guest.idNumber,
    address: guest.address,
    nationality: guest.nationality ?? "Indian",
    isPrimary: guest.isPrimary,
  };
}

function toStayResult(stay: StayLean | StayDocument): StayResult {
  const plain = "toObject" in stay ? (stay.toObject() as StayLean) : stay;
  return {
    ...toActiveStayView(plain),
    roomId: toId(plain.roomId),
  };
}

async function requireActiveStay(stayId: string): Promise<StayDocument> {
  await connectDB();
  const stay = await Stay.findById(stayId).exec();
  if (!stay) {
    throw new AppError("NOT_FOUND", "Stay not found.");
  }
  if (stay.status !== "ACTIVE") {
    throw new AppError("CONFLICT", "This stay is no longer active.");
  }
  return stay;
}

async function requireRoom(roomId: string): Promise<RoomLean> {
  await connectDB();
  const room = (await Room.findById(roomId).lean().exec()) as RoomLean | null;
  if (!room || room.isArchived) {
    throw new AppError("NOT_FOUND", "Room not found.");
  }
  return room;
}

export async function checkIn(input: CheckInInput, actor: Actor): Promise<StayResult> {
  const room = await requireRoom(input.roomId);
  if (room.isUnderMaintenance) {
    throw new AppError("CONFLICT", `Room ${room.number} is under maintenance.`);
  }
  if (input.guests.length > room.capacity) {
    throw new AppError("CONFLICT", `Room ${room.number} allows at most ${room.capacity} guests.`);
  }

  let created: StayDocument;
  try {
    const docs = await Stay.create([
      {
        roomId: room._id,
        status: "ACTIVE" as const,
        checkInAt: input.checkInAt,
        expectedCheckOutAt: input.expectedCheckOutAt,
        guests: input.guests.map(guestFromInput),
        purpose: input.purpose,
        notes: input.notes,
        createdBy: new Types.ObjectId(actor.id),
      },
    ]);
    created = docs[0]!;
  } catch (error) {
    if (isDuplicateKey(error)) {
      throw new AppError("CONFLICT", `Room ${room.number} is already occupied.`);
    }
    throw error;
  }

  await logAudit({
    actorId: actor.id,
    action: "STAY_CHECK_IN",
    entity: "stay",
    entityId: toId(created._id),
    summary: `Checked in ${input.guests.length} guests to room ${room.number}`,
    meta: { roomId: toId(room._id), roomNumber: room.number, guestCount: input.guests.length },
  });

  return toStayResult(created);
}

export async function updateStay(input: UpdateStayInput, actor: Actor): Promise<StayResult> {
  const stay = await requireActiveStay(input.stayId);
  const room = await requireRoom(toId(stay.roomId));
  const extending =
    input.expectedCheckOutAt !== undefined &&
    input.expectedCheckOutAt.getTime() !== stay.expectedCheckOutAt.getTime();

  if (input.purpose !== undefined) stay.purpose = input.purpose;
  if (input.notes !== undefined) stay.notes = input.notes;
  if (input.expectedCheckOutAt !== undefined) {
    if (input.expectedCheckOutAt <= stay.checkInAt) {
      throw new AppError("VALIDATION", "Expected check-out must be after check-in");
    }
    stay.expectedCheckOutAt = input.expectedCheckOutAt;
  }

  await stay.save();

  await logAudit({
    actorId: actor.id,
    action: extending ? "STAY_EXTEND" : "STAY_UPDATE",
    entity: "stay",
    entityId: toId(stay._id),
    summary: extending
      ? `Extended stay in room ${room.number}`
      : `Updated stay in room ${room.number}`,
    meta: { roomId: toId(room._id), roomNumber: room.number },
  });

  return toStayResult(stay);
}

export async function addGuest(input: AddGuestInput, actor: Actor): Promise<StayResult> {
  const stay = await requireActiveStay(input.stayId);
  const room = await requireRoom(toId(stay.roomId));

  if (stay.guests.length >= room.capacity) {
    throw new AppError("CONFLICT", `Room ${room.number} allows at most ${room.capacity} guests.`);
  }

  if (input.guest.isPrimary) {
    for (const g of stay.guests) {
      g.isPrimary = false;
    }
  }

  stay.guests.push(guestFromInput(input.guest) as GuestSubdoc);
  await stay.save();

  await logAudit({
    actorId: actor.id,
    action: "STAY_GUEST_ADD",
    entity: "stay",
    entityId: toId(stay._id),
    summary: `Added a guest to stay in room ${room.number}`,
    meta: { roomId: toId(room._id), roomNumber: room.number },
  });

  return toStayResult(stay);
}

export async function updateGuest(input: UpdateGuestInput, actor: Actor): Promise<StayResult> {
  const stay = await requireActiveStay(input.stayId);
  const room = await requireRoom(toId(stay.roomId));
  const guests = stay.guests as Types.DocumentArray<GuestSubdoc>;
  const guest = guests.id(input.guestId);
  if (!guest) {
    throw new AppError("NOT_FOUND", "Guest not found.");
  }

  const next = guestFromInput(input.guest);
  if (!next.isPrimary) {
    const otherPrimary = stay.guests.some((g) => toId(g._id) !== input.guestId && g.isPrimary);
    if (!otherPrimary) {
      throw new AppError("VALIDATION", "Exactly one primary guest is required.");
    }
  } else {
    for (const g of stay.guests) {
      if (toId(g._id) !== input.guestId) g.isPrimary = false;
    }
  }

  guest.fullName = next.fullName;
  guest.phone = next.phone;
  guest.email = next.email;
  guest.gender = next.gender;
  guest.age = next.age;
  guest.idType = next.idType;
  guest.idNumber = next.idNumber;
  guest.address = next.address;
  guest.nationality = next.nationality;
  guest.isPrimary = next.isPrimary;

  await stay.save();

  await logAudit({
    actorId: actor.id,
    action: "STAY_UPDATE",
    entity: "stay",
    entityId: toId(stay._id),
    summary: `Updated a guest on stay in room ${room.number}`,
    meta: { roomId: toId(room._id), roomNumber: room.number },
  });

  return toStayResult(stay);
}

export async function removeGuest(input: RemoveGuestInput, actor: Actor): Promise<StayResult> {
  const stay = await requireActiveStay(input.stayId);
  const room = await requireRoom(toId(stay.roomId));
  const guests = stay.guests as Types.DocumentArray<GuestSubdoc>;
  const guest = guests.id(input.guestId);
  if (!guest) {
    throw new AppError("NOT_FOUND", "Guest not found.");
  }
  if (stay.guests.length <= 1) {
    throw new AppError("CONFLICT", "A stay needs at least one guest. Check out instead.");
  }

  const wasPrimary = guest.isPrimary;
  guest.deleteOne();

  if (wasPrimary && stay.guests.length > 0) {
    stay.guests[0]!.isPrimary = true;
  }

  await stay.save();

  await logAudit({
    actorId: actor.id,
    action: "STAY_GUEST_REMOVE",
    entity: "stay",
    entityId: toId(stay._id),
    summary: `Removed a guest from stay in room ${room.number}`,
    meta: { roomId: toId(room._id), roomNumber: room.number },
  });

  return toStayResult(stay);
}

export async function moveStay(input: MoveStayInput, actor: Actor): Promise<StayResult> {
  const stay = await requireActiveStay(input.stayId);
  const fromRoom = await requireRoom(toId(stay.roomId));
  const toRoom = await requireRoom(input.toRoomId);

  if (toRoom.isUnderMaintenance) {
    throw new AppError("CONFLICT", `Room ${toRoom.number} is under maintenance.`);
  }
  if (stay.guests.length > toRoom.capacity) {
    throw new AppError(
      "CONFLICT",
      `Room ${toRoom.number} allows at most ${toRoom.capacity} guests.`,
    );
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const occupied = await Stay.findOne({
        roomId: toRoom._id,
        status: "ACTIVE",
        _id: { $ne: stay._id },
      })
        .session(session)
        .lean();
      if (occupied) {
        throw new AppError("CONFLICT", `Room ${toRoom.number} is already occupied.`);
      }

      stay.roomId = toRoom._id;
      await stay.save({ session });
    });
  } catch (error) {
    if (error instanceof AppError) throw error;
    if (isDuplicateKey(error)) {
      throw new AppError("CONFLICT", `Room ${toRoom.number} is already occupied.`);
    }
    throw error;
  } finally {
    await session.endSession();
  }

  await logAudit({
    actorId: actor.id,
    action: "STAY_MOVE",
    entity: "stay",
    entityId: toId(stay._id),
    summary: `Moved stay from room ${fromRoom.number} to ${toRoom.number}`,
    meta: {
      fromRoomId: toId(fromRoom._id),
      fromRoomNumber: fromRoom.number,
      toRoomId: toId(toRoom._id),
      toRoomNumber: toRoom.number,
    },
  });

  return toStayResult(stay);
}

export async function checkOut(input: CheckOutInput, actor: Actor): Promise<StayResult> {
  const stay = await requireActiveStay(input.stayId);
  const room = await requireRoom(toId(stay.roomId));
  const checkOutAt = input.checkOutAt ?? new Date();
  if (checkOutAt < stay.checkInAt) {
    throw new AppError("VALIDATION", "Check-out time cannot be before check-in.");
  }

  stay.status = "CHECKED_OUT";
  stay.checkOutAt = checkOutAt;
  stay.checkedOutBy = new Types.ObjectId(actor.id);
  await stay.save();

  await logAudit({
    actorId: actor.id,
    action: "STAY_CHECK_OUT",
    entity: "stay",
    entityId: toId(stay._id),
    summary: `Checked out room ${room.number}`,
    meta: { roomId: toId(room._id), roomNumber: room.number },
  });

  return toStayResult(stay);
}

export async function cancelStay(input: CancelStayInput, actor: Actor): Promise<StayResult> {
  const stay = await requireActiveStay(input.stayId);
  const room = await requireRoom(toId(stay.roomId));
  const reason = input.reason.slice(0, 200);

  stay.status = "CANCELLED";
  stay.checkOutAt = stay.checkInAt;
  stay.checkedOutBy = new Types.ObjectId(actor.id);
  await stay.save();

  await logAudit({
    actorId: actor.id,
    action: "STAY_CANCEL",
    entity: "stay",
    entityId: toId(stay._id),
    summary: `Cancelled stay in room ${room.number}`,
    meta: { roomId: toId(room._id), roomNumber: room.number, reason },
  });

  return toStayResult(stay);
}

export type { MoveTargetRoom };

export async function listMoveTargets(stayId: string): Promise<MoveTargetRoom[]> {
  await connectDB();
  const stay = await Stay.findById(stayId).lean().exec();
  if (!stay || stay.status !== "ACTIVE") {
    throw new AppError("NOT_FOUND", "Stay not found.");
  }

  const guestCount = stay.guests.length;
  const occupiedRoomIds = new Set(
    (
      await Stay.find({ status: "ACTIVE", _id: { $ne: stay._id } })
        .select("roomId")
        .lean()
        .exec()
    ).map((row) => toId(row.roomId)),
  );

  const rooms = await Room.find({
    isArchived: false,
    isUnderMaintenance: false,
    capacity: { $gte: guestCount },
    _id: { $ne: stay.roomId },
  })
    .lean()
    .exec();

  const available = rooms.filter((room) => !occupiedRoomIds.has(toId(room._id)));
  const floorIds = [...new Set(available.map((room) => toId(room.floorId)))];
  const floors = await Floor.find({ _id: { $in: floorIds } })
    .lean()
    .exec();
  const floorById = new Map(
    floors.map((floor) => [toId(floor._id), { name: floor.name, level: floor.level }]),
  );

  return available
    .map((room) => {
      const floor = floorById.get(toId(room.floorId));
      return {
        id: toId(room._id),
        number: room.number,
        type: room.type,
        capacity: room.capacity,
        floorId: toId(room.floorId),
        floorName: floor?.name ?? "",
        floorLevel: floor?.level ?? 0,
      };
    })
    .sort((a, b) => {
      if (a.floorLevel !== b.floorLevel) return a.floorLevel - b.floorLevel;
      return a.number.localeCompare(b.number, undefined, { numeric: true, sensitivity: "base" });
    });
}

export async function getActiveStayByRoom(roomId: string): Promise<StayResult | null> {
  await connectDB();
  const stay = (await Stay.findOne({ roomId, status: "ACTIVE" }).lean().exec()) as StayLean | null;
  if (!stay) return null;
  return toStayResult(stay);
}

export async function getStayById(id: string): Promise<StayResult | null> {
  await connectDB();
  const stay = (await Stay.findById(id).lean().exec()) as StayLean | null;
  if (!stay) return null;
  return toStayResult(stay);
}

export async function listStaysForRoom(
  roomId: string,
  options: { page: number; pageSize: number },
): Promise<{
  total: number;
  page: number;
  pageSize: number;
  items: Array<
    ActiveStayView & {
      roomId: string;
      status: StayDoc["status"];
      checkOutAt: string | null;
    }
  >;
}> {
  await connectDB();
  const filter = { roomId };
  const skip = (options.page - 1) * options.pageSize;
  const [items, total] = await Promise.all([
    Stay.find(filter).sort({ checkInAt: -1 }).skip(skip).limit(options.pageSize).lean().exec(),
    Stay.countDocuments(filter),
  ]);

  return {
    total,
    page: options.page,
    pageSize: options.pageSize,
    items: (items as StayLean[]).map((stay) => ({
      ...toActiveStayView(stay),
      roomId: toId(stay.roomId),
      status: stay.status,
      checkOutAt: toIso(stay.checkOutAt),
    })),
  };
}
