"use client";

import { Buildings } from "@phosphor-icons/react";
import { useMemo, useState } from "react";
import { archiveFloorAction, archiveRoomAction, reorderFloorsAction } from "@/lib/actions/layout";
import type { FloorView, RoomAdminRow } from "@/lib/dto/layout";
import { useAction } from "@/hooks/use-action";
import { useMediaQuery } from "@/hooks/use-media-query";
import { BulkRoomsDialog } from "@/components/layout-manager/bulk-rooms-dialog";
import { FloorFormDialog } from "@/components/layout-manager/floor-form-dialog";
import {
  FloorListDesktop,
  FloorSwitcherMobile,
  MobileFloorMenu,
} from "@/components/layout-manager/floor-list";
import { capacityLabel, roomTypeLabel } from "@/components/layout-manager/layout-helpers";
import { MaintenanceDialog } from "@/components/layout-manager/maintenance-dialog";
import { RoomFormDialog } from "@/components/layout-manager/room-form-dialog";
import { EmptyState } from "@/components/common/empty-state";
import { Page } from "@/components/shell/page";
import { ResponsiveSheet } from "@/components/shell/responsive-sheet";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type LayoutManagerScreenProps = {
  floors: FloorView[];
  roomsByFloor: Record<string, RoomAdminRow[]>;
};

export function LayoutManagerScreen({ floors, roomsByFloor }: LayoutManagerScreenProps) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [selectedFloorId, setSelectedFloorId] = useState(floors[0]?.id ?? null);

  const [floorFormOpen, setFloorFormOpen] = useState(false);
  const [floorFormMode, setFloorFormMode] = useState<"create" | "edit">("create");
  const [editingFloor, setEditingFloor] = useState<FloorView | null>(null);

  const [roomFormOpen, setRoomFormOpen] = useState(false);
  const [roomFormMode, setRoomFormMode] = useState<"create" | "edit">("create");
  const [editingRoom, setEditingRoom] = useState<RoomAdminRow | null>(null);
  const [roomFloorId, setRoomFloorId] = useState<string | undefined>();

  const [bulkFloor, setBulkFloor] = useState<FloorView | null>(null);
  const [maintenanceRoom, setMaintenanceRoom] = useState<RoomAdminRow | null>(null);
  const [maintenanceOn, setMaintenanceOn] = useState(true);
  const [archiveFloorTarget, setArchiveFloorTarget] = useState<FloorView | null>(null);
  const [archiveRoomTarget, setArchiveRoomTarget] = useState<RoomAdminRow | null>(null);
  const [sheetRoom, setSheetRoom] = useState<RoomAdminRow | null>(null);

  const allRooms = useMemo(() => Object.values(roomsByFloor).flat(), [roomsByFloor]);
  const existingNumbers = useMemo(() => allRooms.map((room) => room.number), [allRooms]);
  const maintenanceCount = allRooms.filter((room) => room.isUnderMaintenance).length;

  const selectedFloor = floors.find((floor) => floor.id === selectedFloorId) ?? floors[0] ?? null;
  const selectedIndex = selectedFloor
    ? floors.findIndex((floor) => floor.id === selectedFloor.id)
    : -1;

  const reorder = useAction(reorderFloorsAction);
  const archiveFloor = useAction(archiveFloorAction, {
    successMessage: (data) => `Archived floor ${data.name}`,
  });
  const archiveRoom = useAction(archiveRoomAction, {
    successMessage: (data) => `Archived room ${data.number}`,
  });

  function openCreateFloor() {
    setFloorFormMode("create");
    setEditingFloor(null);
    setFloorFormOpen(true);
  }

  function openEditFloor(floor: FloorView) {
    setFloorFormMode("edit");
    setEditingFloor(floor);
    setFloorFormOpen(true);
  }

  function openCreateRoom(floor: FloorView) {
    setRoomFormMode("create");
    setEditingRoom(null);
    setRoomFloorId(floor.id);
    setRoomFormOpen(true);
  }

  function openEditRoom(room: RoomAdminRow) {
    setRoomFormMode("edit");
    setEditingRoom(room);
    setRoomFloorId(room.floorId);
    setRoomFormOpen(true);
    setSheetRoom(null);
  }

  function openMaintenance(room: RoomAdminRow) {
    setMaintenanceRoom(room);
    setMaintenanceOn(!room.isUnderMaintenance);
    setSheetRoom(null);
  }

  async function moveFloor(floorId: string, direction: "up" | "down") {
    const index = floors.findIndex((floor) => floor.id === floorId);
    if (index < 0) return;
    const swapWith = direction === "up" ? index - 1 : index + 1;
    if (swapWith < 0 || swapWith >= floors.length) return;
    const orderedIds = floors.map((floor) => floor.id);
    const temp = orderedIds[index]!;
    orderedIds[index] = orderedIds[swapWith]!;
    orderedIds[swapWith] = temp;
    await reorder.run({ orderedIds });
  }

  async function confirmArchiveFloor() {
    if (!archiveFloorTarget) return;
    const result = await archiveFloor.run({ id: archiveFloorTarget.id });
    setArchiveFloorTarget(null);
    if (!result.ok) {
      // useAction already toasts errors
      return;
    }
  }

  async function confirmArchiveRoom() {
    if (!archiveRoomTarget) return;
    await archiveRoom.run({ id: archiveRoomTarget.id });
    setArchiveRoomTarget(null);
    setSheetRoom(null);
  }

  const summary =
    floors.length === 0
      ? null
      : `${floors.length} ${floors.length === 1 ? "floor" : "floors"} · ${allRooms.length} ${
          allRooms.length === 1 ? "room" : "rooms"
        } · ${maintenanceCount} under maintenance`;

  const addFloorDesktop = (
    <Button type="button" data-primary-action data-testid="add-floor" onClick={openCreateFloor}>
      Add floor
    </Button>
  );
  const addFloorMobile = (
    <Button
      type="button"
      data-primary-action
      data-testid="add-floor"
      onClick={openCreateFloor}
      className="w-full"
    >
      Add floor
    </Button>
  );

  return (
    <Page
      title="Lodge layout"
      description="Floors and rooms in your building."
      back={{ href: "/more" }}
      primaryAction={addFloorDesktop}
      mobilePrimaryAction={addFloorMobile}
      mobileActions={
        isDesktop ? undefined : (
          <MobileFloorMenu
            floor={selectedFloor}
            canMoveUp={selectedIndex > 0}
            canMoveDown={selectedIndex >= 0 && selectedIndex < floors.length - 1}
            onEditFloor={() => selectedFloor && openEditFloor(selectedFloor)}
            onMoveUp={() => selectedFloor && void moveFloor(selectedFloor.id, "up")}
            onMoveDown={() => selectedFloor && void moveFloor(selectedFloor.id, "down")}
            onArchiveFloor={() => selectedFloor && setArchiveFloorTarget(selectedFloor)}
          />
        )
      }
    >
      {summary ? (
        <p
          className="text-muted-foreground -mt-2 mb-4 text-sm md:-mt-4"
          data-testid="layout-summary"
        >
          {summary}
        </p>
      ) : null}

      {floors.length === 0 ? (
        <EmptyState
          icon={Buildings}
          title="No floors yet"
          description="Start by adding your first floor, then add rooms to it."
          action={
            <Button type="button" onClick={openCreateFloor} data-testid="add-floor-empty">
              Add floor
            </Button>
          }
        />
      ) : (
        <>
          <FloorListDesktop
            floors={floors}
            roomsByFloor={roomsByFloor}
            onAddRoom={openCreateRoom}
            onBulkAdd={setBulkFloor}
            onEditFloor={openEditFloor}
            onMoveFloor={(id, direction) => void moveFloor(id, direction)}
            onArchiveFloor={setArchiveFloorTarget}
            onEditRoom={openEditRoom}
            onMaintenanceRoom={openMaintenance}
            onArchiveRoom={setArchiveRoomTarget}
          />
          <FloorSwitcherMobile
            floors={floors}
            roomsByFloor={roomsByFloor}
            selectedFloorId={selectedFloor?.id ?? null}
            onSelectFloor={setSelectedFloorId}
            onAddRoom={openCreateRoom}
            onBulkAdd={setBulkFloor}
            onOpenRoomSheet={setSheetRoom}
          />
        </>
      )}

      <FloorFormDialog
        open={floorFormOpen}
        onOpenChange={setFloorFormOpen}
        mode={floorFormMode}
        floor={editingFloor}
      />

      <RoomFormDialog
        open={roomFormOpen}
        onOpenChange={setRoomFormOpen}
        mode={roomFormMode}
        floors={floors}
        defaultFloorId={roomFloorId}
        room={editingRoom}
      />

      <BulkRoomsDialog
        open={Boolean(bulkFloor)}
        onOpenChange={(open) => {
          if (!open) setBulkFloor(null);
        }}
        floor={bulkFloor}
        existingNumbers={existingNumbers}
      />

      <MaintenanceDialog
        open={Boolean(maintenanceRoom)}
        onOpenChange={(open) => {
          if (!open) setMaintenanceRoom(null);
        }}
        room={maintenanceRoom}
        turningOn={maintenanceOn}
      />

      <AlertDialog
        open={Boolean(archiveFloorTarget)}
        onOpenChange={(open) => {
          if (!open) setArchiveFloorTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive {archiveFloorTarget?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This archives the floor and all of its rooms. You can&apos;t archive while guests are
              in-house.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              data-testid="confirm-archive-floor"
              onClick={() => void confirmArchiveFloor()}
            >
              Archive floor
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={Boolean(archiveRoomTarget)}
        onOpenChange={(open) => {
          if (!open) setArchiveRoomTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive room {archiveRoomTarget?.number}?</AlertDialogTitle>
            <AlertDialogDescription>
              Archived rooms stay in history and reports but leave the active layout.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              data-testid="confirm-archive-room"
              onClick={() => void confirmArchiveRoom()}
            >
              Archive
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ResponsiveSheet
        open={Boolean(sheetRoom)}
        onOpenChange={(open) => {
          if (!open) setSheetRoom(null);
        }}
        title={sheetRoom ? `Room ${sheetRoom.number}` : "Room"}
        description={
          sheetRoom
            ? `${roomTypeLabel(sheetRoom.type)} · ${capacityLabel(sheetRoom.capacity)}`
            : undefined
        }
      >
        {sheetRoom ? (
          <div className="flex flex-col gap-2">
            <Button
              type="button"
              variant="outline"
              className="min-h-11 w-full"
              onClick={() => openEditRoom(sheetRoom)}
            >
              Edit
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11 w-full"
              onClick={() => openMaintenance(sheetRoom)}
            >
              {sheetRoom.isUnderMaintenance ? "Back in service" : "Maintenance"}
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="min-h-11 w-full"
              onClick={() => {
                setArchiveRoomTarget(sheetRoom);
              }}
            >
              Archive
            </Button>
          </div>
        ) : null}
      </ResponsiveSheet>
    </Page>
  );
}
