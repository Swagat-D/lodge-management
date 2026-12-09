import { z } from "zod";

/** Accepts IANA names even when Node's supportedValuesOf uses a legacy alias. */
export function isValidTimeZone(value: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const settingsSchema = z.object({
  lodgeName: z.string().trim().min(1).max(80),
  address: z.string().trim().max(300).optional(),
  phone: z.string().trim().max(20).optional(),
  timezone: z
    .string()
    .min(1)
    .max(64)
    .refine((value) => isValidTimeZone(value), { message: "Invalid timezone" }),
  checkoutTime: z
    .string()
    .max(5)
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM (24-hour)"),
});

export type SettingsInput = z.infer<typeof settingsSchema>;
