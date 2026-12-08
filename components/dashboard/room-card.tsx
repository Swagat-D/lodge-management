"use client";

import { User } from "@phosphor-icons/react";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { STATUS_META } from "@/components/dashboard/status-meta";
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
  restricted?: boolean;
  timezone: string;
  onSelect?: () => void;
};

function guestLabel(count: number): string {
  return count === 1 ? "1 guest" : `${count} guests`;
}

function formatGuestShortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  const first = parts[0];
  const lastInitial = parts[parts.length - 1]?.[0];
  return lastInitial ? `${first} ${lastInitial}.` : first;
}

function capitalizeType(type: RoomType): string {
  return type.charAt(0) + type.slice(1).toLowerCase();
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
  restricted = false,
  timezone,
  onSelect,
}: RoomCardProps) {
  const meta = STATUS_META[status];
  const outDate = expectedCheckOutAt ? formatShortDate(expectedCheckOutAt, timezone) : null;

  let line2: string;
  if (restricted && guestCount > 0) {
    line2 = `${capitalizeType(type)} · ${guestLabel(guestCount)}`;
  } else {
    line2 = `${capitalizeType(type)} · ${guestCount}/${capacity}`;
  }

  let line3: string | null = null;
  if (primaryGuestName) {
    line3 = outDate
      ? `${formatGuestShortName(primaryGuestName)} · out ${outDate}`
      : formatGuestShortName(primaryGuestName);
  } else if (expectedCheckOutAt && outDate) {
    line3 = `Until ${outDate}`;
  }

  return (
    <button
      type="button"
      data-testid={`room-card-${number}`}
      data-room-id={id}
      data-status={status}
      aria-label={`Room ${number}, ${meta.label}, ${guestCount} of ${capacity} guests`}
      onClick={onSelect}
      className={cn(
        "border-border bg-card min-h-24 rounded-xl border border-l-4 p-4 text-left shadow-xs transition-transform duration-150 ease-out",
        "hover:border-foreground/20 hover:-translate-y-0.5",
        "focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none",
        "active:scale-[0.98] active:opacity-90",
        meta.cardClass,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-xl font-semibold tracking-tight tabular-nums">
          {number}
        </span>
        <StatusBadge status={status} size="sm" />
      </div>
      <div className="text-muted-foreground mt-2 flex items-center gap-1.5 text-sm">
        <span>{line2}</span>
        <User className="size-3.5" weight="regular" aria-hidden />
      </div>
      {line3 ? <p className="text-foreground/80 mt-1 truncate text-sm">{line3}</p> : null}
    </button>
  );
}
