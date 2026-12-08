import { TZDate } from "@date-fns/tz";
import { differenceInCalendarDays, format } from "date-fns";

export const PURPOSE_OPTIONS = ["Business", "Leisure", "Family", "Medical", "Other"] as const;

export function maskIdNumber(idNumber: string): string {
  const trimmed = idNumber.trim();
  if (trimmed.length <= 4) return trimmed;
  return `${"•".repeat(Math.min(trimmed.length - 4, 8))}${trimmed.slice(-4)}`;
}

export function nightsBetween(
  checkInAt: Date | string,
  checkOutAt: Date | string,
  timezone: string,
): number {
  const start = new TZDate(new Date(checkInAt), timezone);
  const end = new TZDate(new Date(checkOutAt), timezone);
  return Math.max(0, differenceInCalendarDays(end, start));
}

export function combineDateAndCheckoutTime(
  dateYmd: string,
  checkoutTime: string,
  timezone: string,
): Date {
  const [hours, minutes] = checkoutTime.split(":").map((part) => Number(part));
  const base = new TZDate(`${dateYmd}T00:00:00`, timezone);
  base.setHours(hours || 0, minutes || 0, 0, 0);
  return new Date(base.getTime());
}

export function addNightsFromCheckIn(
  checkInAt: Date,
  nights: number,
  checkoutTime: string,
  timezone: string,
): Date {
  const checkInLocal = new TZDate(checkInAt, timezone);
  const date = new TZDate(checkInLocal);
  date.setDate(date.getDate() + nights);
  const ymd = format(date, "yyyy-MM-dd");
  return combineDateAndCheckoutTime(ymd, checkoutTime, timezone);
}

export function toDateInputValue(isoOrDate: Date | string, timezone: string): string {
  return format(new TZDate(new Date(isoOrDate), timezone), "yyyy-MM-dd");
}

export function toTimeInputValue(isoOrDate: Date | string, timezone: string): string {
  return format(new TZDate(new Date(isoOrDate), timezone), "HH:mm");
}

export function toDateTimeLocalValue(isoOrDate: Date | string, timezone: string): string {
  return format(new TZDate(new Date(isoOrDate), timezone), "yyyy-MM-dd'T'HH:mm");
}

export function fromDateTimeLocalValue(value: string, timezone: string): Date {
  const local = new TZDate(value, timezone);
  return new Date(local.getTime());
}

export function emptyGuest(isPrimary: boolean, idType: string = "AADHAAR") {
  return {
    fullName: "",
    phone: "",
    email: "",
    gender: undefined as "MALE" | "FEMALE" | "OTHER" | undefined,
    age: undefined as number | undefined,
    idType: idType as "AADHAAR" | "PASSPORT" | "DRIVING_LICENSE" | "VOTER_ID" | "PAN" | "OTHER",
    idNumber: "",
    address: "",
    nationality: "Indian",
    isPrimary,
  };
}
