"use client";

import type { DashboardFloor } from "@/lib/dto/dashboard";
import type { AdminRoomView, RestrictedRoomView } from "@/lib/dto/rooms";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { roomTypeLabel } from "@/components/layout-manager/layout-helpers";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatShortDate } from "@/lib/utils/dates";

type RoomListViewProps = {
  floors: DashboardFloor<AdminRoomView | RestrictedRoomView>[];
  mode: "full" | "restricted";
  timezone: string;
  onSelectRoom: (roomId: string) => void;
};

function isAdminRoom(room: AdminRoomView | RestrictedRoomView): room is AdminRoomView {
  return "stay" in room;
}

export function RoomListView({ floors, mode, timezone, onSelectRoom }: RoomListViewProps) {
  return (
    <div data-testid="room-list-view" className="space-y-6">
      {floors.map((floor) => (
        <section key={floor.id} data-testid={`floor-section-${floor.level}`} className="space-y-3">
          <h2 className="text-lg font-semibold tracking-tight">{floor.name}</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Room</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Guests</TableHead>
                <TableHead>Until</TableHead>
                {mode === "full" ? <TableHead>Primary guest</TableHead> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {floor.rooms.map((room) => {
                const primary =
                  mode === "full" && isAdminRoom(room)
                    ? (room.stay?.primaryGuestName ?? "—")
                    : null;
                const until = room.expectedCheckOutAt
                  ? formatShortDate(room.expectedCheckOutAt, timezone)
                  : "—";
                return (
                  <TableRow
                    key={room.id}
                    data-testid={`room-card-${room.number}`}
                    data-room-id={room.id}
                    data-status={room.status}
                    className="hover:bg-muted/50 h-12 cursor-pointer"
                    onClick={() => onSelectRoom(room.id)}
                  >
                    <TableCell className="font-display font-medium tabular-nums">
                      {room.number}
                    </TableCell>
                    <TableCell>{roomTypeLabel(room.type)}</TableCell>
                    <TableCell>
                      <StatusBadge status={room.status} size="sm" />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {room.guestCount}/{room.capacity}
                    </TableCell>
                    <TableCell>{until}</TableCell>
                    {mode === "full" ? <TableCell>{primary}</TableCell> : null}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </section>
      ))}
    </div>
  );
}
