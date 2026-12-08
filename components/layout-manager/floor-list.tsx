"use client";

import { Accordion as AccordionPrimitive } from "@base-ui/react/accordion";
import { CaretDown, CaretRight, DotsThreeOutline, Plus } from "@phosphor-icons/react";
import { useState } from "react";
import type { FloorView, RoomAdminRow } from "@/lib/dto/layout";
import { roomTypeLabel } from "@/components/layout-manager/layout-helpers";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

type FloorAccordionProps = {
  floors: FloorView[];
  roomsByFloor: Record<string, RoomAdminRow[]>;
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

export function plural(count: number, word: string) {
  return `${count} ${count === 1 ? word : `${word}s`}`;
}

export function bedCount(rooms: RoomAdminRow[]) {
  return rooms.reduce((sum, room) => sum + room.capacity, 0);
}

function floorTotals(rooms: RoomAdminRow[]) {
  return `${plural(rooms.length, "room")} · ${plural(bedCount(rooms), "bed")}`;
}

/**
 * One floor open at a time. The open floor lists its rooms; the rest fold into slim rows.
 * A floor that appears after a create opens by itself so its "Add rooms" is right there.
 */
export function FloorAccordion(props: FloorAccordionProps) {
  const { floors } = props;
  const [openId, setOpenId] = useState<string | null>(floors[0]?.id ?? null);
  const [knownIds, setKnownIds] = useState(() => floors.map((floor) => floor.id));

  const ids = floors.map((floor) => floor.id);
  if (ids.join(",") !== knownIds.join(",")) {
    const added = ids.find((id) => !knownIds.includes(id));
    setKnownIds(ids);
    if (added) setOpenId(added);
    else if (openId && !ids.includes(openId)) setOpenId(ids[0] ?? null);
  }

  return (
    <AccordionPrimitive.Root
      value={openId ? [openId] : []}
      onValueChange={(value) => setOpenId((value[0] as string | undefined) ?? null)}
      className="flex flex-col gap-2.5 md:gap-3"
    >
      {floors.map((floor, index) => (
        <FloorItem
          key={floor.id}
          {...props}
          floor={floor}
          rooms={props.roomsByFloor[floor.id] ?? []}
          open={floor.id === openId}
          canMoveUp={index > 0}
          canMoveDown={index < floors.length - 1}
        />
      ))}
    </AccordionPrimitive.Root>
  );
}

function FloorItem({
  floor,
  rooms,
  open,
  canMoveUp,
  canMoveDown,
  onAddRoom,
  onBulkAdd,
  onEditFloor,
  onMoveFloor,
  onArchiveFloor,
  onEditRoom,
  onMaintenanceRoom,
  onArchiveRoom,
  onOpenRoomSheet,
}: Omit<FloorAccordionProps, "floors" | "roomsByFloor"> & {
  floor: FloorView;
  rooms: RoomAdminRow[];
  open: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
}) {
  const totals = floorTotals(rooms);

  return (
    <AccordionPrimitive.Item
      value={floor.id}
      data-testid={`floor-card-${floor.level}`}
      className={cn("bg-card border-border overflow-hidden rounded-xl border")}
    >
      <AccordionPrimitive.Header className="relative flex min-h-14 items-center gap-3 px-4 py-3 md:px-5">
        {/* The whole header toggles; the action buttons sit above the trigger layer. */}
        <AccordionPrimitive.Trigger
          data-testid={`floor-chip-${floor.level}`}
          className="focus-visible:ring-ring/50 hover:bg-muted/40 absolute inset-0 rounded-t-xl outline-none focus-visible:ring-3"
        >
          <span className="sr-only">
            {floor.name}, {totals}
          </span>
        </AccordionPrimitive.Trigger>

        <span
          aria-hidden
          className={cn(
            "font-display pointer-events-none relative w-5 shrink-0 text-xl leading-none font-medium tabular-nums md:text-2xl",
            open ? "text-brand" : "text-muted-foreground/70",
          )}
        >
          {floor.level}
        </span>
        <div aria-hidden className="pointer-events-none relative min-w-0 flex-1">
          <p className="font-display text-foreground/85 truncate text-[0.9375rem] leading-tight font-medium md:text-base">
            {floor.name}
          </p>
          {open ? (
            <p className="text-muted-foreground mt-0.5 text-xs tabular-nums md:text-sm">{totals}</p>
          ) : null}
        </div>

        {open ? (
          <div className="relative z-10 flex shrink-0 items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              className="text-muted-foreground hidden md:inline-flex"
              onClick={() => onEditFloor(floor)}
            >
              Edit floor
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="bg-brand/10 text-brand hover:bg-brand/15 hover:text-brand hidden md:inline-flex"
              data-testid={`bulk-add-${floor.level}`}
              onClick={() => onBulkAdd(floor)}
            >
              <Plus className="size-4" weight="bold" aria-hidden />
              Add rooms
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={`More for ${floor.name}`}
                data-testid={`floor-actions-${floor.level}`}
                className={cn(
                  buttonVariants({ variant: "ghost", size: "icon" }),
                  "size-11 md:size-9",
                )}
              >
                <DotsThreeOutline className="size-4" weight="regular" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  data-testid={`add-room-${floor.level}`}
                  onClick={() => onAddRoom(floor)}
                >
                  Add a single room
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onEditFloor(floor)}>Edit floor</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem disabled={!canMoveUp} onClick={() => onMoveFloor(floor.id, "up")}>
                  Move up
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={!canMoveDown}
                  onClick={() => onMoveFloor(floor.id, "down")}
                >
                  Move down
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={() => onArchiveFloor(floor)}>
                  Archive floor
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : (
          <span
            aria-hidden
            className="text-muted-foreground pointer-events-none relative shrink-0 text-xs tabular-nums md:text-sm"
          >
            <span className="hidden sm:inline">{totals}</span>
            <span className="sm:hidden">{plural(rooms.length, "room")}</span>
          </span>
        )}
        <CaretDown
          aria-hidden
          className={cn(
            "text-muted-foreground pointer-events-none relative size-4 shrink-0 transition-transform",
            open && "rotate-180",
          )}
        />
      </AccordionPrimitive.Header>

      <AccordionPrimitive.Panel className="data-open:animate-accordion-down data-closed:animate-accordion-up overflow-hidden">
        <div className="border-border border-t" data-testid={`floor-mobile-${floor.level}`}>
          {rooms.length === 0 ? (
            <p className="text-muted-foreground px-4 py-5 text-sm md:px-5">
              No rooms on this floor yet.
            </p>
          ) : (
            <ul>
              {rooms.map((room) => (
                <RoomLine
                  key={room.id}
                  room={room}
                  onEdit={onEditRoom}
                  onMaintenance={onMaintenanceRoom}
                  onArchive={onArchiveRoom}
                  onOpenSheet={onOpenRoomSheet}
                />
              ))}
            </ul>
          )}
          <div className="border-border border-t md:hidden">
            <button
              type="button"
              data-testid={`bulk-add-${floor.level}`}
              onClick={() => onBulkAdd(floor)}
              className="text-brand flex min-h-12 w-full items-center gap-1.5 px-4 text-sm font-medium"
            >
              <Plus className="size-4" weight="bold" aria-hidden />
              Add rooms
            </button>
          </div>
        </div>
      </AccordionPrimitive.Panel>
    </AccordionPrimitive.Item>
  );
}

function Beds({ count }: { count: number }) {
  const shown = Math.min(count, 4);
  return (
    <span aria-hidden className="flex items-center gap-0.5">
      {Array.from({ length: shown }, (_, index) => (
        <span key={index} className="bg-brand/35 size-2 rounded-[2px]" />
      ))}
      {count > shown ? (
        <span className="text-muted-foreground ml-0.5 text-[0.625rem] leading-none">+</span>
      ) : null}
    </span>
  );
}

function RoomLine({
  room,
  onEdit,
  onMaintenance,
  onArchive,
  onOpenSheet,
}: {
  room: RoomAdminRow;
  onEdit: (room: RoomAdminRow) => void;
  onMaintenance: (room: RoomAdminRow) => void;
  onArchive: (room: RoomAdminRow) => void;
  onOpenSheet: (room: RoomAdminRow) => void;
}) {
  const amenities = room.amenities.slice(0, 3).join(", ");
  const extra = room.amenities.length - 3;

  return (
    <li
      data-testid={`room-row-${room.number}`}
      className="border-border/70 relative flex min-h-12 items-center gap-3 border-t px-4 first:border-t-0 md:px-5"
    >
      {/* Phone: the whole row opens the room's actions sheet. */}
      <button
        type="button"
        aria-label={`Room ${room.number}, ${roomTypeLabel(room.type)}, sleeps ${room.capacity}${
          room.isUnderMaintenance ? ", under maintenance" : ""
        }`}
        onClick={() => onOpenSheet(room)}
        className="active:bg-muted/60 focus-visible:ring-ring/50 absolute inset-0 outline-none focus-visible:ring-3 md:hidden"
      />
      <span className="font-display text-foreground/85 pointer-events-none relative w-12 shrink-0 text-[0.9375rem] font-medium tabular-nums md:w-14">
        {room.number}
      </span>
      <span className="text-muted-foreground pointer-events-none relative min-w-0 flex-1 truncate text-sm">
        {roomTypeLabel(room.type)}
        {amenities ? (
          <span className="text-muted-foreground/70 hidden lg:inline">
            {" "}
            · {amenities}
            {extra > 0 ? ` +${extra}` : ""}
          </span>
        ) : null}
      </span>
      {room.isUnderMaintenance ? (
        <span
          data-testid={`room-status-${room.number}`}
          className="border-status-maintenance/50 text-status-maintenance pointer-events-none relative inline-flex h-6 shrink-0 items-center rounded-full border border-dashed px-2 text-xs font-medium whitespace-nowrap"
        >
          Maintenance
        </span>
      ) : null}
      <span className="pointer-events-none relative flex shrink-0 items-center gap-2">
        <Beds count={room.capacity} />
        <span className="text-muted-foreground hidden w-16 text-sm tabular-nums md:inline">
          Sleeps {room.capacity}
        </span>
      </span>
      <CaretRight
        aria-hidden
        className="text-muted-foreground pointer-events-none relative size-4 shrink-0 md:hidden"
      />

      <span className="relative z-10 hidden shrink-0 items-center gap-1 md:flex">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-muted-foreground"
          onClick={() => onEdit(room)}
        >
          Edit
          <span className="sr-only"> room {room.number}</span>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`More for room ${room.number}`}
            data-testid={`room-actions-${room.number}`}
            className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }))}
          >
            <DotsThreeOutline className="size-4" weight="regular" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onMaintenance(room)}>
              {room.isUnderMaintenance ? "Back in service" : "Maintenance"}
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onClick={() => onArchive(room)}>
              Archive
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </span>
    </li>
  );
}
