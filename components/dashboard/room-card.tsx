"use client";

import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { STATUS_META } from "@/components/dashboard/status-meta";
import { nightsBetween } from "@/components/rooms/stay-helpers";
import type { RoomStatus, RoomType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { formatShortDate } from "@/lib/utils/dates";

export type RoomCardProps = {
  id: string;
  number: string;
  type: RoomType;
  capacity: number;
  status: RoomStatus;
  guestCount: number;
  expectedCheckOutAt: string | null;
  primaryGuestName?: string | null;
  /** Admin view only: drives the "Night 2 of 3" stay bar. */
  checkInAt?: string | null;
  /** The board's snapshot time, so progress is stable between server and client. */
  nowIso?: string;
  restricted?: boolean;
  timezone: string;
  onSelect?: () => void;
};

function guestLabel(count: number): string {
  return count === 1 ? "1 guest" : `${count} guests`;
}

export function formatGuestShortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  const first = parts[0];
  const lastInitial = parts[parts.length - 1]?.[0];
  return lastInitial ? `${first} ${lastInitial}.` : first;
}

function capitalizeType(type: RoomType): string {
  return type.charAt(0) + type.slice(1).toLowerCase();
}

export function stayProgress(
  checkInAt: string,
  expectedCheckOutAt: string,
  nowIso: string,
  timezone: string,
): { night: number; nights: number; fraction: number } {
  const nights = Math.max(1, nightsBetween(checkInAt, expectedCheckOutAt, timezone));
  const night = Math.min(nights, Math.max(1, nightsBetween(checkInAt, nowIso, timezone) + 1));
  const start = Date.parse(checkInAt);
  const end = Date.parse(expectedCheckOutAt);
  const now = Date.parse(nowIso);
  const fraction = end > start ? Math.min(1, Math.max(0.04, (now - start) / (end - start))) : 1;
  return { night, nights, fraction };
}

/** The violet "OUT 11:00" rubber stamp on rooms leaving today. */
export function DueStamp({
  at,
  timezone,
  className,
}: {
  at: string;
  timezone: string;
  className?: string;
}) {
  return (
    <span aria-hidden className={cn("stamp motion-safe:animate-stamp", className)}>
      <span>Out</span>
      <span>{format(new TZDate(new Date(at), timezone), "H:mm")}</span>
    </span>
  );
}

export function RoomCard({
  id,
  number,
  type,
  capacity,
  status,
  guestCount,
  expectedCheckOutAt,
  primaryGuestName,
  checkInAt,
  nowIso,
  restricted = false,
  timezone,
  onSelect,
}: RoomCardProps) {
  const meta = STATUS_META[status];
  const outDate = expectedCheckOutAt ? formatShortDate(expectedCheckOutAt, timezone) : null;
  const occupied = status === "OCCUPIED" || status === "DUE_OUT";

  const detail =
    restricted && guestCount > 0
      ? `${capitalizeType(type)} · ${guestLabel(guestCount)}`
      : `${capitalizeType(type)} · ${guestCount}/${capacity}`;

  const progress =
    status === "OCCUPIED" && checkInAt && expectedCheckOutAt && nowIso
      ? stayProgress(checkInAt, expectedCheckOutAt, nowIso, timezone)
      : null;

  return (
    <button
      type="button"
      data-testid={`room-card-${number}`}
      data-room-id={id}
      data-status={status}
      aria-label={`Room ${number}, ${meta.label}, ${guestCount} of ${capacity} guests`}
      onClick={onSelect}
      className={cn(
        "group/room relative flex min-h-24 flex-col gap-0.5 rounded-xl border p-3 text-left transition-[border-color,box-shadow,transform] duration-150 ease-out",
        "hover:shadow-[0_6px_16px_-10px_oklch(0.2_0.03_275/0.35)]",
        "focus-visible:ring-ring focus-visible:ring-offset-background focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
        "active:scale-[0.985]",
        meta.cardClass,
      )}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="font-display text-xl leading-none font-semibold">{number}</span>
        <span
          className={cn("flex items-center gap-1.5 text-xs font-semibold", meta.textClass)}
          data-testid="status-label"
        >
          <span className={cn("size-1.5 rounded-full", meta.dotClass)} aria-hidden />
          {meta.label}
        </span>
      </span>
      <span className="text-muted-foreground mt-1.5 text-xs">{detail}</span>

      {primaryGuestName ? (
        <span className="truncate pr-12 text-sm font-medium">
          {formatGuestShortName(primaryGuestName)}
          {!progress && outDate && status !== "DUE_OUT" ? (
            <span className="text-muted-foreground font-normal"> · out {outDate}</span>
          ) : null}
        </span>
      ) : null}

      {progress ? (
        <span className="mt-auto pt-2">
          <span className="bg-status-occupied/12 block h-[3px] overflow-hidden rounded-full">
            <span
              className="bg-status-occupied block h-full rounded-full"
              style={{ width: `${Math.round(progress.fraction * 100)}%` }}
            />
          </span>
          <span className="text-muted-foreground mt-1 block truncate text-[11px]">
            Night {progress.night} of {progress.nights} · out {outDate}
          </span>
        </span>
      ) : occupied && outDate && status !== "DUE_OUT" && !primaryGuestName ? (
        <span className="text-muted-foreground mt-auto pt-1 text-xs">Until {outDate}</span>
      ) : null}

      {status === "DUE_OUT" && expectedCheckOutAt ? (
        <DueStamp
          at={expectedCheckOutAt}
          timezone={timezone}
          className="absolute right-2.5 bottom-2.5"
        />
      ) : null}
    </button>
  );
}
