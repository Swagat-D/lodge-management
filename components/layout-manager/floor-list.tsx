"use client";

import { DotsThreeOutline } from "@phosphor-icons/react";
import type { FloorView, RoomAdminRow } from "@/lib/dto/layout";
import { FloorCard } from "@/components/layout-manager/floor-card";
import { roomStatusLabel, roomTypeLabel } from "@/components/layout-manager/layout-helpers";
import { STATUS_META } from "@/components/dashboard/status-meta";
import { ListCard } from "@/components/shell/list-card";
import { Accordion } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type FloorListProps = {
  floors: FloorView[];
  roomsByFloor: Record<string, RoomAdminRow[]>;
  selectedFloorId: string | null;
  onSelectFloor: (floorId: string) => void;
  onAddRoom: (floor: FloorView) => void;
  onBulkAdd: (floor: FloorView) => void;
  onEditFloor: (floor: FloorView) => void;
  onMoveFloor: (floorId: string, direction: "up" | "down") => void;
  onArchiveFloor: (floor: FloorView) => void;
  onEditRoom: (room: RoomAdminRow) => void;
  onMaintenanceRoom: (room: RoomAdminRow) => void;
  onArchiveRoom: (room: RoomAdminRow) => void;
  onOpenRoomSheet: (room: RoomAdminRow) => void;
};

export function FloorListDesktop({
  floors,
  roomsByFloor,
  onAddRoom,
  onBulkAdd,
  onEditFloor,
  onMoveFloor,
  onArchiveFloor,
  onEditRoom,
  onMaintenanceRoom,
  onArchiveRoom,
}: Omit<FloorListProps, "selectedFloorId" | "onSelectFloor" | "onOpenRoomSheet">) {
  const floorIds = floors.map((floor) => floor.id);

  return (
    <Accordion
      key={floorIds.join(",")}
      multiple
      defaultValue={floorIds}
      className="hidden gap-3 md:flex md:flex-col"
    >
      {floors.map((floor, index) => (
        <FloorCard
          key={floor.id}
          floor={floor}
          rooms={roomsByFloor[floor.id] ?? []}
          canMoveUp={index > 0}
          canMoveDown={index < floors.length - 1}
          onAddRoom={() => onAddRoom(floor)}
          onBulkAdd={() => onBulkAdd(floor)}
          onEditFloor={() => onEditFloor(floor)}
          onMoveUp={() => onMoveFloor(floor.id, "up")}
          onMoveDown={() => onMoveFloor(floor.id, "down")}
          onArchiveFloor={() => onArchiveFloor(floor)}
          onEditRoom={onEditRoom}
          onMaintenanceRoom={onMaintenanceRoom}
          onArchiveRoom={onArchiveRoom}
        />
      ))}
    </Accordion>
  );
}

export function FloorSwitcherMobile({
  floors,
  roomsByFloor,
  selectedFloorId,
  onSelectFloor,
  onAddRoom,
  onBulkAdd,
  onOpenRoomSheet,
}: Pick<
  FloorListProps,
  | "floors"
  | "roomsByFloor"
  | "selectedFloorId"
  | "onSelectFloor"
  | "onAddRoom"
  | "onBulkAdd"
  | "onOpenRoomSheet"
>) {
  const selected = floors.find((floor) => floor.id === selectedFloorId) ?? floors[0] ?? null;
  const rooms = selected ? (roomsByFloor[selected.id] ?? []) : [];

  return (
    <div className="space-y-4 md:hidden">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {floors.map((floor) => {
          const active = floor.id === selected?.id;
          return (
            <Button
              key={floor.id}
              type="button"
              variant={active ? "default" : "outline"}
              className="min-h-11 shrink-0"
              data-testid={`floor-chip-${floor.level}`}
              onClick={() => onSelectFloor(floor.id)}
            >
              {floor.name}
            </Button>
          );
        })}
      </div>

      {selected ? (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            data-testid={`add-room-${selected.level}`}
            onClick={() => onAddRoom(selected)}
          >
            Add room
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            data-testid={`bulk-add-${selected.level}`}
            onClick={() => onBulkAdd(selected)}
          >
            Add multiple rooms
          </Button>
        </div>
      ) : null}

      <div
        className="space-y-2"
        data-testid={selected ? `floor-mobile-${selected.level}` : undefined}
      >
        {rooms.map((room) => {
          const status = roomStatusLabel(room);
          const amenities = room.amenities.slice(0, 2).join(", ");
          return (
            <ListCard
              key={room.id}
              title={room.number}
              data-testid={`room-row-${room.number}`}
              onClick={() => onOpenRoomSheet(room)}
              meta={
                status === "Maintenance" ? (
                  <Badge
                    variant="outline"
                    className={STATUS_META.MAINTENANCE.badgeClass}
                    data-testid={`room-status-${room.number}`}
                  >
                    Maintenance
                  </Badge>
                ) : (
                  <span data-testid={`room-status-${room.number}`}>{status}</span>
                )
              }
              subtitle={`${roomTypeLabel(room.type)} · ${room.capacity} guests${
                amenities ? ` · ${amenities}` : ""
              }`}
            />
          );
        })}
        {selected && rooms.length === 0 ? (
          <p className="text-muted-foreground text-sm">No rooms on this floor yet.</p>
        ) : null}
      </div>
    </div>
  );
}

export function MobileFloorMenu({
  floor,
  canMoveUp,
  canMoveDown,
  onEditFloor,
  onMoveUp,
  onMoveDown,
  onArchiveFloor,
}: {
  floor: FloorView | null;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onEditFloor: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onArchiveFloor: () => void;
}) {
  if (!floor) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`Actions for ${floor.name}`}
        data-testid={`floor-actions-${floor.level}`}
        className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "min-h-11 min-w-11")}
      >
        <DotsThreeOutline className="size-5" weight="regular" />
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
  );
}
