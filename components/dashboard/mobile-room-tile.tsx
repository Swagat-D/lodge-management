"use client";

import { STATUS_META } from "@/components/dashboard/status-meta";
import type { RoomStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const SHORT_LABEL: Record<RoomStatus, string> = {
  AVAILABLE: "Free",
  OCCUPIED: "Occupied",
  DUE_OUT: "Due out",
  MAINTENANCE: "Repair",
};

type MobileRoomTileProps = {
  id: string;
  number: string;
  status: RoomStatus;
  guestCount: number;
  capacity: number;
  onSelect: () => void;
};

export function MobileRoomTile({
  id,
  number,
  status,
  guestCount,
  capacity,
  onSelect,
}: MobileRoomTileProps) {
  const meta = STATUS_META[status];
  return (
    <button
      type="button"
      data-testid={`room-card-${number}`}
      data-room-id={id}
      data-status={status}
      aria-label={`Room ${number}, ${meta.label}, ${guestCount} of ${capacity} guests`}
      onClick={onSelect}
      className={cn(
        "border-border bg-card flex aspect-[4/3] flex-col justify-between rounded-xl border border-l-4 p-2 text-left shadow-xs",
        "active:scale-[0.98] active:opacity-90",
        meta.cardClass,
      )}
    >
      <div className="flex items-start justify-between gap-1">
        <span className="font-mono text-lg font-semibold tabular-nums">{number}</span>
        <span className="text-muted-foreground text-xs tabular-nums">
          {guestCount}/{capacity}
        </span>
      </div>
      <span className="text-foreground flex items-center gap-1 text-xs">
        <span className={cn("size-2 rounded-full", meta.dotClass)} aria-hidden />
        {SHORT_LABEL[status]}
      </span>
    </button>
  );
}
