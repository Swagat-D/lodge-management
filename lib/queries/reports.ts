import "server-only";

import { can } from "@/lib/auth/permissions";
import { requirePagePermission } from "@/lib/auth/guards";
import type { GuestRegisterRow, OccupancyReport } from "@/lib/dto/reports";
import { AppError } from "@/lib/errors";
import { resolveRange, type RangePreset } from "@/lib/reports/ranges";
import { getGuestRegister, getOccupancyReport } from "@/lib/services/reports";
import { getSettings } from "@/lib/services/settings";
import { reportQuerySchema } from "@/lib/validation/reports";

export type ReportsPageData = {
  range: { from: string; to: string; label: string; preset: RangePreset };
  report: OccupancyReport;
  timezone: string;
  canSeeGuests: boolean;
  guestRegister?: {
    items: GuestRegisterRow[];
    total: number;
    page: number;
    pageSize: number;
  };
};

function one(raw: Record<string, string | string[] | undefined>, key: string): string | undefined {
  const value = raw[key];
  return Array.isArray(value) ? value[0] : value;
}

export async function getReportsPageData(
  searchParams: Record<string, string | string[] | undefined>,
): Promise<ReportsPageData> {
  const user = await requirePagePermission("report:read");
  const settings = await getSettings();
  const tz = settings.timezone;

  const presetRaw = one(searchParams, "preset") ?? "this-month";
  const fromRaw = one(searchParams, "from");
  const toRaw = one(searchParams, "to");

  const parsed = reportQuerySchema.safeParse({
    preset: presetRaw,
    from: fromRaw,
    to: toRaw,
  });

  let preset: RangePreset = parsed.success ? parsed.data.preset : "this-month";
  const custom = preset === "custom" && fromRaw && toRaw ? { from: fromRaw, to: toRaw } : undefined;

  let range: { from: string; to: string; label: string };
  try {
    range = resolveRange(preset, new Date(), tz, custom);
  } catch (error) {
    if (!(error instanceof AppError) || error.code !== "VALIDATION") throw error;
    preset = "this-month";
    range = resolveRange("this-month", new Date(), tz);
  }

  const report = await getOccupancyReport({ from: range.from, to: range.to });
  const canSeeGuests = can(user.role, "report:guests");

  const result: ReportsPageData = {
    range: { ...range, preset },
    report,
    timezone: tz,
    canSeeGuests,
  };

  if (canSeeGuests) {
    const page = Math.max(1, Number(one(searchParams, "gpage") || 1) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(one(searchParams, "gsize") || 25) || 25));
    const all = await getGuestRegister({ from: range.from, to: range.to });
    const start = (page - 1) * pageSize;
    result.guestRegister = {
      items: all.slice(start, start + pageSize),
      total: all.length,
      page,
      pageSize,
    };
  }

  return result;
}
