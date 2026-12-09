import { z } from "zod";
import { GENDERS, ID_TYPES } from "@/lib/types";
import { objectIdSchema } from "@/lib/validation/layout";

const DAY_MS = 24 * 60 * 60 * 1000;

export const guestSchema = z.object({
  fullName: z.string().trim().min(1).max(100),
  phone: z
    .string()
    .max(30)
    .transform((value) => value.replace(/[\s-]/g, ""))
    .refine((value) => /^\+?\d{7,15}$/.test(value), {
      message: "Enter a valid phone number",
    }),
  email: z
    .union([z.string().email().max(254), z.literal("")])
    .optional()
    .transform((value) => (value === "" || value === undefined ? undefined : value)),
  gender: z.enum(GENDERS).optional(),
  age: z.number().int().min(0).max(120).optional(),
  idType: z.enum(ID_TYPES),
  idNumber: z
    .string()
    .trim()
    .min(1)
    .max(40)
    .transform((value) => value.toUpperCase()),
  address: z.string().max(300).optional(),
  nationality: z.string().max(50).optional(),
  isPrimary: z.boolean(),
});

export type GuestInput = z.output<typeof guestSchema>;

export const checkInSchema = z
  .object({
    roomId: objectIdSchema,
    guests: z.array(guestSchema).min(1).max(20),
    checkInAt: z.coerce.date(),
    expectedCheckOutAt: z.coerce.date(),
    purpose: z.string().max(200).optional(),
    notes: z.string().max(1000).optional(),
  })
  .superRefine((value, ctx) => {
    const primaryCount = value.guests.filter((guest) => guest.isPrimary).length;
    if (primaryCount !== 1) {
      ctx.addIssue({
        code: "custom",
        path: ["guests"],
        message: "Mark exactly one guest as primary",
      });
    }
    if (value.expectedCheckOutAt <= value.checkInAt) {
      ctx.addIssue({
        code: "custom",
        path: ["expectedCheckOutAt"],
        message: "Expected check-out must be after check-in",
      });
    }
    const now = Date.now();
    const earliest = now - 7 * DAY_MS;
    const latest = now + 1 * DAY_MS;
    const checkInMs = value.checkInAt.getTime();
    if (checkInMs < earliest || checkInMs > latest) {
      ctx.addIssue({
        code: "custom",
        path: ["checkInAt"],
        message: "Check-in time must be within the last 7 days",
      });
    }
  });

export type CheckInInput = z.infer<typeof checkInSchema>;

export const updateStaySchema = z.object({
  stayId: objectIdSchema,
  purpose: z.string().max(200).optional(),
  notes: z.string().max(1000).optional(),
  expectedCheckOutAt: z.coerce.date().optional(),
});

export type UpdateStayInput = z.infer<typeof updateStaySchema>;

export const addGuestSchema = z.object({
  stayId: objectIdSchema,
  guest: guestSchema,
});

export type AddGuestInput = z.infer<typeof addGuestSchema>;

export const updateGuestSchema = z.object({
  stayId: objectIdSchema,
  guestId: objectIdSchema,
  guest: guestSchema,
});

export type UpdateGuestInput = z.infer<typeof updateGuestSchema>;

export const removeGuestSchema = z.object({
  stayId: objectIdSchema,
  guestId: objectIdSchema,
});

export type RemoveGuestInput = z.infer<typeof removeGuestSchema>;

export const moveStaySchema = z.object({
  stayId: objectIdSchema,
  toRoomId: objectIdSchema,
});

export type MoveStayInput = z.infer<typeof moveStaySchema>;

export const checkOutSchema = z.object({
  stayId: objectIdSchema,
  checkOutAt: z.coerce.date().optional(),
});

export type CheckOutInput = z.infer<typeof checkOutSchema>;

export const cancelStaySchema = z.object({
  stayId: objectIdSchema,
  reason: z.string().trim().min(1).max(200),
});

export type CancelStayInput = z.infer<typeof cancelStaySchema>;

export const staySearchSchema = z.object({
  tab: z.enum(["active", "past"]).default("active"),
  q: z.string().trim().max(100).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  floorId: objectIdSchema.optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce
    .number()
    .int()
    .refine((value) => value === 10 || value === 25 || value === 50, {
      message: "pageSize must be 10, 25, or 50",
    })
    .default(25),
});

export type StaySearchInput = z.infer<typeof staySearchSchema>;
