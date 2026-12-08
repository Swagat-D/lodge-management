import { TZDate } from "@date-fns/tz";
import {
  addDays,
  endOfMonth,
  endOfYear,
  format,
  startOfMonth,
  startOfYear,
  subDays,
  subMonths,
  subYears,
} from "date-fns";
import { AppError } from "@/lib/errors";
import type { RANGE_PRESETS } from "@/lib/validation/reports";

export type RangePreset = (typeof RANGE_PRESETS)[number];

function ymd(date: TZDate): string {
  return format(date, "yyyy-MM-dd");
}

function lodgeNow(now: Date, tz: string): TZDate {
  return new TZDate(now, tz);
}

function parseYmd(ymdStr: string, tz: string): TZDate {
  const [y, m, d] = ymdStr.split("-").map(Number);
  return new TZDate(y!, m! - 1, d!, tz);
}

function daysBetweenInclusive(from: string, to: string, tz: string): number {
  const a = parseYmd(from, tz);
  const b = parseYmd(to, tz);
  const ms = b.getTime() - a.getTime();
  return Math.floor(ms / 86_400_000) + 1;
}

function monthLabel(date: TZDate): string {
  return format(date, "MMMM yyyy");
}

function yearLabel(date: TZDate): string {
  return format(date, "yyyy");
}

function spanLabel(from: TZDate, to: TZDate): string {
  if (from.getFullYear() === to.getFullYear()) {
    if (from.getMonth() === to.getMonth()) {
      return `${format(from, "d")} – ${format(to, "d MMM yyyy")}`;
    }
    return `${format(from, "d MMM")} – ${format(to, "d MMM yyyy")}`;
  }
  return `${format(from, "d MMM yyyy")} – ${format(to, "d MMM yyyy")}`;
}

export function resolveRange(
  preset: RangePreset,
  now: Date,
  tz: string,
  custom?: { from: string; to: string },
): { from: string; to: string; label: string } {
  const current = lodgeNow(now, tz);

  if (preset === "custom") {
    if (!custom?.from || !custom.to) {
      throw new AppError("VALIDATION", "Custom range requires from and to dates.");
    }
    if (custom.from > custom.to) {
      throw new AppError("VALIDATION", "Choose a range of up to one year.");
    }
    const span = daysBetweenInclusive(custom.from, custom.to, tz);
    if (span > 366) {
      throw new AppError("VALIDATION", "Choose a range of up to one year.");
    }
    const fromDate = parseYmd(custom.from, tz);
    const toDate = parseYmd(custom.to, tz);
    return { from: custom.from, to: custom.to, label: spanLabel(fromDate, toDate) };
  }

  if (preset === "this-month") {
    const from = startOfMonth(current) as TZDate;
    const to = endOfMonth(current) as TZDate;
    return { from: ymd(from), to: ymd(to), label: monthLabel(current) };
  }

  if (preset === "last-month") {
    const prev = subMonths(current, 1) as TZDate;
    const from = startOfMonth(prev) as TZDate;
    const to = endOfMonth(prev) as TZDate;
    return { from: ymd(from), to: ymd(to), label: monthLabel(prev) };
  }

  if (preset === "this-year") {
    const from = startOfYear(current) as TZDate;
    const to = endOfYear(current) as TZDate;
    return { from: ymd(from), to: ymd(to), label: yearLabel(current) };
  }

  if (preset === "last-year") {
    const prev = subYears(current, 1) as TZDate;
    const from = startOfYear(prev) as TZDate;
    const to = endOfYear(prev) as TZDate;
    return { from: ymd(from), to: ymd(to), label: yearLabel(prev) };
  }

  if (preset === "last-7-days") {
    const to = current;
    const from = subDays(current, 6) as TZDate;
    return { from: ymd(from), to: ymd(to), label: spanLabel(from, to) };
  }

  // last-30-days
  const to = current;
  const from = subDays(current, 29) as TZDate;
  return { from: ymd(from), to: ymd(to), label: spanLabel(from, to) };
}

export function todayYmd(now: Date, tz: string): string {
  return ymd(lodgeNow(now, tz));
}

export function addDaysYmd(ymdStr: string, days: number, tz: string): string {
  return ymd(addDays(parseYmd(ymdStr, tz), days) as TZDate);
}

export function calendarDateInTz(instant: Date, tz: string): string {
  return ymd(new TZDate(instant, tz));
}

export { parseYmd, ymd };
