import "server-only";

import { can } from "@/lib/auth/permissions";
import { requirePagePermission } from "@/lib/auth/guards";
import type { GuestRegisterRow, OccupancyReport } from "@/lib/dto/reports";
import { AppError } from "@/lib/errors";
import { TZDate } from "@date-fns/tz";
import { endOfMonth, endOfYear, startOfMonth, startOfYear, subMonths, subYears } from "date-fns";
import {
  addDaysYmd,
  parseYmd,
  resolveRange,
  todayYmd,
  ymd,
  type RangePreset,
} from "@/lib/reports/ranges";
import { getGuestRegister, getOccupancyReport } from "@/lib/services/reports";
import { getSettings } from "@/lib/services/settings";
import { reportQuerySchema } from "@/lib/validation/reports";

export type ReportsPageData = {
  range: { from: string; to: string; label: string; preset: RangePreset };
  report: OccupancyReport;
  timezone: string;
  canSeeGuests: boolean;
  /** Occupancy of the period just before this one, for comparison. */
  previous: { label: string; avgOccupancyPct: number } | null;
  /** Rooms occupied tonight, when the range includes today. */
  tonight: number | null;
  guestRegister?: {
    items: GuestRegisterRow[];
    /** Rows after the search and status filter. */
    total: number;
    /** Rows in the period before filtering. */
    all: number;
    page: number;
    pageSize: number;
    q: string;
    status: RegisterStatus;
  };
};

export type RegisterStatus = "all" | "in-house" | "checked-out";

/** The period just before `from`: the previous month or year for those presets, else the same number of days. */
function previousRange(
  preset: RangePreset,
  from: string,
  to: string,
  tz: string,
): { from: string; to: string; label: string } {
  const start = parseYmd(from, tz);
  if (preset === "this-month" || preset === "last-month") {
    const prev = subMonths(start, 1) as TZDate;
    return {
      from: ymd(startOfMonth(prev) as TZDate),
      to: ymd(endOfMonth(prev) as TZDate),
      label: "last month",
    };
  }
  if (preset === "this-year" || preset === "last-year") {
    const prev = subYears(start, 1) as TZDate;
    return {
      from: ymd(startOfYear(prev) as TZDate),
      to: ymd(endOfYear(prev) as TZDate),
      label: "last year",
    };
  }
  const days = Math.round((parseYmd(to, tz).getTime() - start.getTime()) / 86_400_000) + 1;
  return {
    from: addDaysYmd(from, -days, tz),
    to: addDaysYmd(from, -1, tz),
    label: "the period before",
  };
}

function matchesRegister(row: GuestRegisterRow, q: string, status: RegisterStatus): boolean {
  if (status === "in-house" && row.status !== "ACTIVE") return false;
  if (status === "checked-out" && row.status !== "CHECKED_OUT") return false;
  if (!q) return true;
  const needle = q.toLowerCase();
  const digits = needle.replace(/\D+/g, "");
  return (
    row.fullName.toLowerCase().includes(needle) ||
    row.roomNumber.toLowerCase().includes(needle) ||
    (digits.length >= 3 && row.phone.replace(/\D+/g, "").includes(digits))
  );
}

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

  const prev = previousRange(preset, range.from, range.to, tz);
  const [report, prevReport] = await Promise.all([
    getOccupancyReport({ from: range.from, to: range.to }),
    getOccupancyReport({ from: prev.from, to: prev.to }),
  ]);
  const canSeeGuests = can(user.role, "report:guests");
  const today = todayYmd(new Date(), tz);
  const todayRow = report.days.find((d) => d.date === today);

  const result: ReportsPageData = {
    range: { ...range, preset },
    report,
    timezone: tz,
    canSeeGuests,
    previous:
      prevReport.totals.totalRooms > 0 && prevReport.totals.days > 0
        ? { label: prev.label, avgOccupancyPct: prevReport.totals.avgOccupancyPct }
        : null,
    tonight: todayRow ? todayRow.occupiedRooms : null,
  };

  if (canSeeGuests) {
    const page = Math.max(1, Number(one(searchParams, "gpage") || 1) || 1);
    const pageSize = Math.min(100, Math.max(1, Number(one(searchParams, "gsize") || 25) || 25));
    const q = (one(searchParams, "q") ?? "").trim().slice(0, 60);
    const statusRaw = one(searchParams, "gstatus");
    const status: RegisterStatus =
      statusRaw === "in-house" || statusRaw === "checked-out" ? statusRaw : "all";
    // Newest check-ins first on screen; exports keep the register's date order.
    const all = (await getGuestRegister({ from: range.from, to: range.to })).reverse();
    const filtered = all.filter((row) => matchesRegister(row, q, status));
    const start = (page - 1) * pageSize;
    result.guestRegister = {
      items: filtered.slice(start, start + pageSize),
      total: filtered.length,
      all: all.length,
      page,
      pageSize,
      q,
      status,
    };
  }

  return result;
}
