import type { RoomAdminRow } from "@/lib/dto/layout";
import { roomStatusLabel } from "@/components/layout-manager/layout-helpers";
import { STATUS_META } from "@/components/dashboard/status-meta";
import { cn } from "@/lib/utils";

const KEY = { Available: "AVAILABLE", Occupied: "OCCUPIED", Maintenance: "MAINTENANCE" } as const;

export function RoomServiceStatus({ room }: { room: RoomAdminRow }) {
  const label = roomStatusLabel(room);
  const meta = STATUS_META[KEY[label]];
  return (
    <span
      data-testid={`room-status-${room.number}`}
      className={cn(
        "inline-flex items-center gap-1.5 text-xs whitespace-nowrap",
        label === "Available" ? "text-muted-foreground" : "text-foreground",
      )}
    >
      <span className={cn("size-2 rounded-full", meta.dotClass)} aria-hidden />
      {label}
    </span>
  );
}
