"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/lib/actions/_run";
import { requirePermission } from "@/lib/auth/guards";
import { archiveFloor, createFloor, reorderFloors, updateFloor } from "@/lib/services/floors";
import {
  archiveRoom,
  bulkCreateRooms,
  createRoom,
  setMaintenance,
  updateRoom,
} from "@/lib/services/rooms";
import {
  archiveFloorSchema,
  archiveRoomSchema,
  bulkRoomsSchema,
  createFloorSchema,
  createRoomSchema,
  maintenanceSchema,
  reorderFloorsSchema,
  updateFloorSchema,
  updateRoomSchema,
} from "@/lib/validation/layout";

function revalidateLayout() {
  revalidatePath("/layout-manager");
  revalidatePath("/dashboard");
}

export async function createFloorAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("layout:manage");
    const parsed = createFloorSchema.parse(input);
    const floor = await createFloor(parsed, actor);
    revalidateLayout();
    return floor;
  });
}

export async function updateFloorAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("layout:manage");
    const parsed = updateFloorSchema.parse(input);
    const { id, ...rest } = parsed;
    const floor = await updateFloor(id, rest, actor);
    revalidateLayout();
    return floor;
  });
}

export async function archiveFloorAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("layout:manage");
    const parsed = archiveFloorSchema.parse(input);
    const floor = await archiveFloor(parsed.id, actor);
    revalidateLayout();
    return floor;
  });
}

export async function reorderFloorsAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("layout:manage");
    const parsed = reorderFloorsSchema.parse(input);
    const floors = await reorderFloors(parsed.orderedIds, actor);
    revalidateLayout();
    return floors;
  });
}

export async function createRoomAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("layout:manage");
    const parsed = createRoomSchema.parse(input);
    const room = await createRoom(parsed, actor);
    revalidateLayout();
    return room;
  });
}

export async function bulkCreateRoomsAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("layout:manage");
    const parsed = bulkRoomsSchema.parse(input);
    const result = await bulkCreateRooms(parsed, actor);
    revalidateLayout();
    return result;
  });
}

export async function updateRoomAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("layout:manage");
    const parsed = updateRoomSchema.parse(input);
    const { id, ...patch } = parsed;
    const room = await updateRoom(id, patch, actor);
    revalidateLayout();
    return room;
  });
}

export async function archiveRoomAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("layout:manage");
    const parsed = archiveRoomSchema.parse(input);
    const room = await archiveRoom(parsed.id, actor);
    revalidateLayout();
    return room;
  });
}

export async function setMaintenanceAction(input: unknown) {
  return runAction(async () => {
    const actor = await requirePermission("layout:manage");
    const parsed = maintenanceSchema.parse(input);
    const room = await setMaintenance(parsed, actor);
    revalidateLayout();
    return room;
  });
}
