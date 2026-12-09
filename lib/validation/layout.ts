import { z } from "zod";
import { ROOM_TYPES } from "@/lib/types";

export const objectIdSchema = z.string().regex(/^[a-fA-F0-9]{24}$/, "Invalid id");

export const floorSchema = z.object({
  name: z.string().trim().min(1).max(40),
  level: z.number().int().min(-5).max(200),
});

export const createFloorSchema = floorSchema;

export const updateFloorSchema = floorSchema.extend({
  id: objectIdSchema,
});

export const archiveFloorSchema = z.object({
  id: objectIdSchema,
});

export const reorderFloorsSchema = z.object({
  orderedIds: z.array(objectIdSchema).max(200),
});

const amenitiesSchema = z.array(z.string().max(30)).max(20).default([]);

export const roomSchema = z.object({
  number: z
    .string()
    .trim()
    .min(1)
    .max(10)
    .regex(/^[A-Za-z0-9-]+$/, "Room number may only contain letters, numbers and hyphens"),
  floorId: objectIdSchema,
  type: z.enum(ROOM_TYPES),
  capacity: z.number().int().min(1).max(20),
  amenities: amenitiesSchema,
});

export const createRoomSchema = roomSchema;

export const updateRoomSchema = z.object({
  id: objectIdSchema,
  number: z
    .string()
    .trim()
    .min(1)
    .max(10)
    .regex(/^[A-Za-z0-9-]+$/, "Room number may only contain letters, numbers and hyphens")
    .optional(),
  floorId: objectIdSchema.optional(),
  type: z.enum(ROOM_TYPES).optional(),
  capacity: z.number().int().min(1).max(20).optional(),
  amenities: z.array(z.string().max(30)).max(20).optional(),
});

export const archiveRoomSchema = z.object({
  id: objectIdSchema,
});

export const bulkRoomsSchema = z
  .object({
    floorId: objectIdSchema,
    prefix: z.string().max(5).default(""),
    start: z.number().int().min(0).max(9999),
    end: z.number().int().min(0).max(9999),
    padTo: z.number().int().min(0).max(4).optional(),
    type: z.enum(ROOM_TYPES),
    capacity: z.number().int().min(1).max(20),
    /** Leave numbers that already exist alone and add the rest, instead of failing the batch. */
    skipExisting: z.boolean().default(false),
  })
  .superRefine((value, ctx) => {
    if (value.end < value.start) {
      ctx.addIssue({
        code: "custom",
        path: ["end"],
        message: "End must be greater than or equal to start",
      });
    }
    if (value.end - value.start + 1 > 100) {
      ctx.addIssue({
        code: "custom",
        path: ["end"],
        message: "You can add up to 100 rooms at a time",
      });
    }
  });

export const maintenanceSchema = z.object({
  roomId: objectIdSchema,
  isUnderMaintenance: z.boolean(),
  note: z.string().max(200).optional(),
});

export type FloorInput = z.infer<typeof floorSchema>;
export type RoomInput = z.infer<typeof roomSchema>;
export type BulkRoomsInput = z.input<typeof bulkRoomsSchema>;
export type MaintenanceInput = z.infer<typeof maintenanceSchema>;
