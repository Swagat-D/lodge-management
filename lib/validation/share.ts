import { z } from "zod";
import { objectIdSchema } from "@/lib/validation/layout";

export const EXPIRES_IN_DAYS = [1, 7, 30, 90] as const;

export const createShareLinkSchema = z.object({
  label: z.string().trim().min(1).max(60),
  expiresInDays: z.union([z.literal(1), z.literal(7), z.literal(30), z.literal(90), z.null()]),
});

export type CreateShareLinkInput = z.infer<typeof createShareLinkSchema>;

export const revokeShareLinkSchema = z.object({
  id: objectIdSchema,
});

export type RevokeShareLinkInput = z.infer<typeof revokeShareLinkSchema>;
