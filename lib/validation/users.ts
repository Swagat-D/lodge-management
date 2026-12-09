import { z } from "zod";
import { ROLES } from "@/lib/types";

export const passwordSchema = z
  .string()
  .min(8, "Use at least 8 characters with a letter and a number.")
  .max(100, "Use at least 8 characters with a letter and a number.")
  .refine((value) => /[A-Za-z]/.test(value) && /\d/.test(value), {
    message: "Use at least 8 characters with a letter and a number.",
  });

export const createUserSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.string().trim().toLowerCase().email().max(254),
  role: z.enum(ROLES),
  password: passwordSchema,
});

export const updateUserSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().trim().min(1).max(80).optional(),
  role: z.enum(ROLES).optional(),
  isActive: z.boolean().optional(),
});

export const resetPasswordSchema = z.object({
  id: z.string().min(1).max(40),
  password: passwordSchema,
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
