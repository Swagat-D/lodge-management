import { TZDate } from "@date-fns/tz";
import { differenceInCalendarDays, format } from "date-fns";

function zoned(iso: string, timezone: string) {
  return new TZDate(new Date(iso), timezone);
}

/** "7 Dec → 9 Dec"; adds weekdays when `long`. */
export function stayRange(fromIso: string, toIso: string, timezone: string, long = false): string {
  const pattern = long ? "EEE d MMM" : "d MMM";
  return `${format(zoned(fromIso, timezone), pattern)} → ${format(zoned(toIso, timezone), pattern)}`;
}

/** Plain-words departure: "Today, 11:00 AM" / "Tomorrow" / "Fri 11 Dec", with a quieter second line. */
export function leavesLabel(
  outIso: string,
  nowIso: string,
  timezone: string,
): { main: string; sub: string; tone: "overdue" | "today" | "later" } {
  const out = zoned(outIso, timezone);
  const now = zoned(nowIso, timezone);
  const days = differenceInCalendarDays(out, now);
  const time = format(out, "h:mm a");
  if (out.getTime() < now.getTime()) {
    return { main: "Overdue", sub: `since ${format(out, "EEE d MMM")}, ${time}`, tone: "overdue" };
  }
  if (days === 0) return { main: `Today, ${time}`, sub: "", tone: "today" };
  if (days === 1)
    return { main: "Tomorrow", sub: `${format(out, "EEE d MMM")} · ${time}`, tone: "later" };
  return { main: format(out, "EEE d MMM"), sub: time, tone: "later" };
}

export function monthKey(iso: string, timezone: string): string {
  return format(zoned(iso, timezone), "yyyy-MM");
}

export function monthLabel(iso: string, timezone: string): string {
  return format(zoned(iso, timezone), "MMMM yyyy");
}

export function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}
