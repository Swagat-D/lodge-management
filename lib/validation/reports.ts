import { z } from "zod";

export const RANGE_PRESETS = [
  "this-month",
  "last-month",
  "this-year",
  "last-year",
  "last-7-days",
  "last-30-days",
  "custom",
] as const;

export const reportQuerySchema = z
  .object({
    preset: z.enum(RANGE_PRESETS),
    from: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    to: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
  })
  .superRefine((value, ctx) => {
    if (value.preset === "custom") {
      if (!value.from || !value.to) {
        ctx.addIssue({
          code: "custom",
          message: "Custom range requires from and to dates.",
          path: ["from"],
        });
      }
    }
  });

export type ReportQueryInput = z.infer<typeof reportQuerySchema>;
