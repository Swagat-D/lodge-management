import { z } from "zod";
import type { AuditCategory } from "@/lib/utils/audit-labels";

const categories = [
  "all",
  "stay",
  "layout",
  "user",
  "share",
  "auth",
  "settings",
  "export",
] as const satisfies readonly (AuditCategory | "all")[];

const datePresets = ["today", "last-7", "last-30", "custom"] as const;

export const auditSearchSchema = z.object({
  category: z.enum(categories).default("all"),
  actorId: z.string().max(40).optional(),
  range: z.enum(datePresets).default("last-30"),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
});

export type AuditSearchInput = z.infer<typeof auditSearchSchema>;

export function parseAuditSearchParams(
  raw: Record<string, string | string[] | undefined>,
): AuditSearchInput {
  const pick = (key: string) => {
    const value = raw[key];
    return Array.isArray(value) ? value[0] : value;
  };
  return auditSearchSchema.parse({
    category: pick("category") || undefined,
    actorId: pick("actorId") || undefined,
    range: pick("range") || undefined,
    from: pick("from") || undefined,
    to: pick("to") || undefined,
    page: pick("page") || undefined,
    pageSize: pick("pageSize") || undefined,
  });
}
