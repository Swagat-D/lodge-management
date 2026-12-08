"use client";

import { DueStamp, formatGuestShortName, stayProgress } from "@/components/dashboard/room-card";
import { STATUS_META } from "@/components/dashboard/status-meta";
import type { RoomStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

type MobileRoomTileProps = {
  id: string;
  number: string;
  status: RoomStatus;
  guestCount: number;
  capacity: number;
  /** Full mode only; null for staff and empty rooms. */
  primaryGuestName?: string | null;
  checkInAt?: string | null;
  expectedCheckOutAt?: string | null;
  maintenanceNote?: string | null;
  nowIso: string;
  timezone: string;
  onSelect: () => void;
};

export function MobileRoomTile({
  id,
  number,
  status,
  guestCount,
  capacity,
  primaryGuestName,
  checkInAt,
  expectedCheckOutAt,
  maintenanceNote,
  nowIso,
  timezone,
  onSelect,
}: MobileRoomTileProps) {
  const meta = STATUS_META[status];
  const inHouse = status === "OCCUPIED" || status === "DUE_OUT";
  const progress =
    inHouse && checkInAt && expectedCheckOutAt
      ? stayProgress(checkInAt, expectedCheckOutAt, nowIso, timezone)
      : null;

  let detail: React.ReactNode;
  if (status === "AVAILABLE") {
    detail = <span className="text-muted-foreground">Sleeps {capacity}</span>;
  } else if (status === "MAINTENANCE") {
    detail = <span className="text-muted-foreground truncate">{maintenanceNote || "Repair"}</span>;
  } else if (primaryGuestName) {
    detail = (
      <span className="truncate font-medium">
        {formatGuestShortName(primaryGuestName)}{" "}
        <span className="text-muted-foreground font-normal tabular-nums">
          {guestCount}/{capacity}
        </span>
      </span>
    );
  } else {
    detail = (
      <span className="text-muted-foreground tabular-nums">
        {guestCount}/{capacity} guests
      </span>
    );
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
        "relative flex h-[5.25rem] min-w-0 flex-col justify-between rounded-xl border px-2.5 py-2 text-left transition-transform active:scale-[0.97]",
        meta.cardClass,
      )}
    >
      <span className="min-w-0">
        <span className="font-display block text-lg leading-none font-semibold tabular-nums">
          {number}
        </span>
        <span className="mt-1 flex min-w-0 text-xs">{detail}</span>
      </span>
      {progress ? (
        <span className="block">
          <span className="text-muted-foreground block text-[11px] tabular-nums">
            Night {progress.night} of {progress.nights}
          </span>
          <span className="bg-foreground/10 mt-1 block h-[3px] w-full overflow-hidden rounded-full">
            <span
              className={cn(
                "block h-full rounded-full",
                status === "DUE_OUT" ? "bg-status-due" : "bg-status-occupied",
              )}
              style={{ width: `${Math.round(progress.fraction * 100)}%` }}
            />
          </span>
        </span>
      ) : (
        <span className={cn("flex items-center gap-1 text-[11px] font-semibold", meta.textClass)}>
          <span className={cn("size-1.5 rounded-full", meta.dotClass)} aria-hidden />
          {meta.shortLabel}
        </span>
      )}
      {status === "DUE_OUT" && expectedCheckOutAt ? (
        <DueStamp
          at={expectedCheckOutAt}
          timezone={timezone}
          className="absolute right-1.5 bottom-3 bg-[var(--card)] text-[8px]"
        />
      ) : null}
    </button>
  );
}
