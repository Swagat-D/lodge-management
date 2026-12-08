"use client";

import { DotsThreeOutline } from "@phosphor-icons/react";
import type { FloorView, RoomAdminRow } from "@/lib/dto/layout";
import { RoomsTable } from "@/components/layout-manager/rooms-table";
import { AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type FloorCardProps = {
  floor: FloorView;
  rooms: RoomAdminRow[];
  canMoveUp: boolean;
  canMoveDown: boolean;
  onAddRoom: () => void;
  onBulkAdd: () => void;
  onEditFloor: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onArchiveFloor: () => void;
  onEditRoom: (room: RoomAdminRow) => void;
  onMaintenanceRoom: (room: RoomAdminRow) => void;
  onArchiveRoom: (room: RoomAdminRow) => void;
};

export function FloorCard({
  floor,
  rooms,
  canMoveUp,
  canMoveDown,
  onAddRoom,
  onBulkAdd,
  onEditFloor,
  onMoveUp,
  onMoveDown,
  onArchiveFloor,
  onEditRoom,
  onMaintenanceRoom,
  onArchiveRoom,
}: FloorCardProps) {
  return (
    <AccordionItem
      value={floor.id}
      data-testid={`floor-card-${floor.level}`}
      className="border-border bg-card rounded-xl border px-4"
    >
      <div className="flex items-center gap-2">
        <AccordionTrigger className="hover:no-underline">
          <div className="flex flex-wrap items-center gap-2 pr-2">
            <span className="text-base font-semibold tracking-tight">{floor.name}</span>
            <Badge variant="secondary">Level {floor.level}</Badge>
            <span className="text-muted-foreground text-sm">
              {rooms.length} {rooms.length === 1 ? "room" : "rooms"}
            </span>
          </div>
        </AccordionTrigger>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Actions for ${floor.name}`}
            data-testid={`floor-actions-${floor.level}`}
            className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "shrink-0")}
          >
            <DotsThreeOutline className="size-4" weight="regular" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={onEditFloor}>Edit floor</DropdownMenuItem>
            <DropdownMenuItem disabled={!canMoveUp} onClick={onMoveUp}>
              Move up
            </DropdownMenuItem>
            <DropdownMenuItem disabled={!canMoveDown} onClick={onMoveDown}>
              Move down
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={onArchiveFloor}>
              Archive floor
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <AccordionContent className="pb-4">
        <div className="mb-3 flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            data-testid={`add-room-${floor.level}`}
            onClick={onAddRoom}
          >
            Add room
          </Button>
          <Button
            type="button"
            variant="outline"
            data-testid={`bulk-add-${floor.level}`}
            onClick={onBulkAdd}
          >
            Add multiple rooms
          </Button>
        </div>
        {rooms.length === 0 ? (
          <p className="text-muted-foreground text-sm">No rooms on this floor yet.</p>
        ) : (
          <RoomsTable
            rooms={rooms}
            onEdit={onEditRoom}
            onMaintenance={onMaintenanceRoom}
            onArchive={onArchiveRoom}
          />
        )}
      </AccordionContent>
    </AccordionItem>
  );
}
