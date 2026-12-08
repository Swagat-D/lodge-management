import { TZDate } from "@date-fns/tz";
import { format, formatDistanceToNowStrict } from "date-fns";

function toTzDate(iso: string, timezone: string): TZDate {
  return new TZDate(new Date(iso), timezone);
}

export function formatShortDate(iso: string, timezone: string): string {
  return format(toTzDate(iso, timezone), "d MMM");
}

export function formatDate(iso: string, timezone: string): string {
  return format(toTzDate(iso, timezone), "d MMM yyyy");
}

export function formatDateTime(iso: string, timezone: string): string {
  return format(toTzDate(iso, timezone), "d MMM yyyy, h:mm a");
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return "Never";
  return formatDistanceToNowStrict(new Date(iso), { addSuffix: true });
}
