"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/_run";
import { requirePermission } from "@/lib/auth/guards";
import { listAvailableRooms } from "@/lib/services/rooms";
import {
  addGuest,
  cancelStay,
  checkIn,
  checkOut,
  getStayById,
  listMoveTargets,
  listStaysForRoom,
  moveStay,
  removeGuest,
  updateGuest,
  updateStay,
} from "@/lib/services/stays";
import {
  addGuestSchema,
  cancelStaySchema,
  checkInSchema,
  checkOutSchema,
  moveStaySchema,
  removeGuestSchema,
  updateGuestSchema,
  updateStaySchema,
} from "@/lib/validation/stays";
import { z } from "zod";
import { objectIdSchema } from "@/lib/validation/layout";

function revalidateStayPaths(roomIds: string[]) {
  revalidatePath("/dashboard");
  revalidatePath("/stays");
  for (const roomId of [...new Set(roomIds)]) {
    revalidatePath(`/rooms/${roomId}`);
  }
}

export async function checkInAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("stay:write");
    const parsed = checkInSchema.parse(input);
    const stay = await checkIn(parsed, actor);
    revalidateStayPaths([stay.roomId]);
    return stay;
  });
}

export async function updateStayAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("stay:write");
    const parsed = updateStaySchema.parse(input);
    const stay = await updateStay(parsed, actor);
    revalidateStayPaths([stay.roomId]);
    return stay;
  });
}

export async function addGuestAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("stay:write");
    const parsed = addGuestSchema.parse(input);
    const stay = await addGuest(parsed, actor);
    revalidateStayPaths([stay.roomId]);
    return stay;
  });
}

export async function updateGuestAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("stay:write");
    const parsed = updateGuestSchema.parse(input);
    const stay = await updateGuest(parsed, actor);
    revalidateStayPaths([stay.roomId]);
    return stay;
  });
}

export async function removeGuestAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("stay:write");
    const parsed = removeGuestSchema.parse(input);
    const stay = await removeGuest(parsed, actor);
    revalidateStayPaths([stay.roomId]);
    return stay;
  });
}

export async function moveStayAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("stay:write");
    const parsed = moveStaySchema.parse(input);
    const before = await getStayById(parsed.stayId);
    const stay = await moveStay(parsed, actor);
    revalidateStayPaths([stay.roomId, ...(before ? [before.roomId] : [])]);
    return stay;
  });
}

export async function checkOutAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("stay:write");
    const parsed = checkOutSchema.parse(input);
    const stay = await checkOut(parsed, actor);
    revalidateStayPaths([stay.roomId]);
    return stay;
  });
}

export async function cancelStayAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("stay:write");
    const parsed = cancelStaySchema.parse(input);
    const stay = await cancelStay(parsed, actor);
    revalidateStayPaths([stay.roomId]);
    return stay;
  });
}

const listMoveTargetsSchema = z.object({
  stayId: objectIdSchema,
});

export async function listAvailableRoomsAction(input?: unknown) {
  return runAction(async () => {
    await requirePermission("stay:write");
    z.object({}).parse(input ?? {});
    return listAvailableRooms();
  });
}

export async function listMoveTargetsAction(input: unknown) {
  return runAction(async () => {
    await requirePermission("stay:write");
    const parsed = listMoveTargetsSchema.parse(input);
    return listMoveTargets(parsed.stayId);
  });
}

const listRoomHistorySchema = z.object({
  roomId: objectIdSchema,
  page: z.coerce.number().int().min(1).default(1),
});

export async function listRoomHistoryAction(input: unknown) {
  return runAction(async () => {
    await requirePermission("guest:read");
    const parsed = listRoomHistorySchema.parse(input);
    const history = await listStaysForRoom(parsed.roomId, {
      page: parsed.page,
      pageSize: 10,
    });
    return {
      total: history.total,
      page: history.page,
      pageSize: history.pageSize,
      timeline: history.timeline,
    };
  });
}
