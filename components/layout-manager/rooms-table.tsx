"use client";

import { DotsThreeOutline } from "@phosphor-icons/react";
import type { RoomAdminRow } from "@/lib/dto/layout";
import { roomStatusLabel, roomTypeLabel } from "@/components/layout-manager/layout-helpers";
import { STATUS_META } from "@/components/dashboard/status-meta";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

type RoomsTableProps = {
  rooms: RoomAdminRow[];
  onEdit: (room: RoomAdminRow) => void;
  onMaintenance: (room: RoomAdminRow) => void;
  onArchive: (room: RoomAdminRow) => void;
};

export function RoomsTable({ rooms, onEdit, onMaintenance, onArchive }: RoomsTableProps) {
  return (
    <div className="border-border overflow-hidden rounded-xl border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Number</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Capacity</TableHead>
            <TableHead>Amenities</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="w-12">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rooms.map((room) => {
            const status = roomStatusLabel(room);
            const amenities = room.amenities;
            const shown = amenities.slice(0, 3);
            const extra = amenities.length - shown.length;
            return (
              <TableRow key={room.id} data-testid={`room-row-${room.number}`}>
                <TableCell className="font-mono font-medium tabular-nums">{room.number}</TableCell>
                <TableCell>{roomTypeLabel(room.type)}</TableCell>
                <TableCell className="tabular-nums">{room.capacity}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {shown.map((item) => (
                      <Badge key={item} variant="outline">
                        {item}
                      </Badge>
                    ))}
                    {extra > 0 ? <Badge variant="secondary">+{extra}</Badge> : null}
                    {amenities.length === 0 ? (
                      <span className="text-muted-foreground text-sm">—</span>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell>
                  {status === "Maintenance" ? (
                    <Badge
                      variant="outline"
                      className={STATUS_META.MAINTENANCE.badgeClass}
                      data-testid={`room-status-${room.number}`}
                    >
                      Maintenance
                    </Badge>
                  ) : status === "Occupied" ? (
                    <span className="text-sm" data-testid={`room-status-${room.number}`}>
                      Occupied
                    </span>
                  ) : (
                    <span className="text-sm" data-testid={`room-status-${room.number}`}>
                      Active
                    </span>
                  )}
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      aria-label={`Actions for room ${room.number}`}
                      data-testid={`room-actions-${room.number}`}
                      className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}
                    >
                      <DotsThreeOutline className="size-4" weight="regular" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => onEdit(room)}>Edit</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onMaintenance(room)}>
                        {room.isUnderMaintenance ? "Back in service" : "Maintenance"}
                      </DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" onClick={() => onArchive(room)}>
                        Archive
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
