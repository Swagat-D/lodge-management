import { z } from "zod";
import { RANGE_PRESETS } from "@/lib/validation/reports";

export const exportQuerySchema = z
  .object({
    type: z.enum(["occupancy", "guests", "stays"]),
    format: z.enum(["csv", "xlsx"]),
    preset: z.enum(RANGE_PRESETS).optional(),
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
    if (value.preset === "custom" && (!value.from || !value.to)) {
      ctx.addIssue({
        code: "custom",
        message: "Custom range requires from and to dates.",
        path: ["from"],
      });
    }
  });

export type ExportQueryInput = z.infer<typeof exportQuerySchema>;
