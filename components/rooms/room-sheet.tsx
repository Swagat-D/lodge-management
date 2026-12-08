"use client";

import { ArrowsLeftRight, CalendarPlus, DotsThree, Plus, Wrench } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { setMaintenanceAction } from "@/lib/actions/layout";
import { removeGuestAction } from "@/lib/actions/stays";
import type { AdminRoomView, RestrictedRoomView } from "@/lib/dto/rooms";
import type { GuestView } from "@/lib/dto/stays";
import { useAction } from "@/hooks/use-action";
import { roomTypeLabel } from "@/components/layout-manager/layout-helpers";
import { StatusBadge } from "@/components/dashboard/status-badge";
import { CancelStayDialog } from "@/components/rooms/cancel-stay-dialog";
import { CheckInDialog } from "@/components/rooms/check-in-dialog";
import { CheckOutDialog } from "@/components/rooms/check-out-dialog";
import { ExtendStayDialog } from "@/components/rooms/extend-stay-dialog";
import { GuestDialog } from "@/components/rooms/guest-dialog";
import { GuestList } from "@/components/rooms/guest-list";
import { MoveRoomDialog } from "@/components/rooms/move-room-dialog";
import { StaySummary } from "@/components/rooms/stay-summary";
import { formatDate } from "@/lib/utils/dates";
import { ResponsiveSheet } from "@/components/shell/responsive-sheet";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export type RoomSheetRoom = (AdminRoomView | RestrictedRoomView) & { floorName: string };

type RoomSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "full" | "restricted";
  room: RoomSheetRoom | null;
  timezone: string;
  checkoutTime: string;
};

function isAdminRoom(room: RoomSheetRoom): room is AdminRoomView & { floorName: string } {
  return "stay" in room;
}

export function RoomSheet({
  open,
  onOpenChange,
  mode,
  room,
  timezone,
  checkoutTime,
}: RoomSheetProps) {
  const router = useRouter();
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [checkOutOpen, setCheckOutOpen] = useState(false);
  const [extendOpen, setExtendOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [guestDialog, setGuestDialog] = useState<{
    mode: "add" | "edit";
    guest?: GuestView | null;
  } | null>(null);
  // Kept when check-in closes the sheet so the dialog can finish without a render-time ref
  const [heldForCheckIn, setHeldForCheckIn] = useState<RoomSheetRoom | null>(null);

  const maintenance = useAction(setMaintenanceAction, {
    successMessage: (data) =>
      data.isUnderMaintenance
        ? `Room ${data.number} marked under maintenance`
        : `Room ${data.number} back in service`,
    onSuccess: () => router.refresh(),
  });
  const removeGuest = useAction(removeGuestAction, {
    successMessage: "Guest removed",
    onSuccess: () => router.refresh(),
  });

  const activeRoom = room ?? (checkInOpen ? heldForCheckIn : null);

  if (!activeRoom) return null;

  const full = mode === "full" && isAdminRoom(activeRoom);
  const stay = full ? activeRoom.stay : null;
  const atCapacity = stay ? stay.guests.length >= activeRoom.capacity : false;

  const description = `${roomTypeLabel(activeRoom.type)} · ${activeRoom.floorName} · Capacity ${activeRoom.capacity}`;

  function openCheckIn() {
    setHeldForCheckIn(activeRoom);
    setCheckInOpen(true);
    // Drop the sheet overlay so nested dialog contrast stays WCAG-clean
    onOpenChange(false);
  }

  function onCheckInOpenChange(next: boolean) {
    setCheckInOpen(next);
    if (!next) setHeldForCheckIn(null);
  }

  let footer: ReactNode = null;

  if (mode === "full" && activeRoom.status === "AVAILABLE" && !activeRoom.isUnderMaintenance) {
    footer = (
      <div className="flex w-full flex-col gap-2">
        <Button
          type="button"
          className="h-12 w-full"
          data-testid="action-check-in"
          data-primary-action
          onClick={openCheckIn}
        >
          Check in guest
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          data-testid="action-maintenance"
          onClick={() =>
            void maintenance.run({
              roomId: activeRoom.id,
              isUnderMaintenance: true,
              note: "Marked from room sheet",
            })
          }
        >
          Mark under maintenance
        </Button>
      </div>
    );
  }

  if (
    mode === "full" &&
    stay &&
    (activeRoom.status === "OCCUPIED" || activeRoom.status === "DUE_OUT")
  ) {
    footer = (
      <div className="flex w-full flex-col gap-2">
        <Button
          type="button"
          className={
            activeRoom.status === "DUE_OUT"
              ? "border-status-due/30 bg-status-due/15 hover:bg-status-due/25 h-12 w-full text-amber-900 dark:text-amber-100"
              : "h-12 w-full"
          }
          data-testid="action-check-out"
          data-primary-action
          onClick={() => setCheckOutOpen(true)}
        >
          Check out
        </Button>
        <div className="grid grid-cols-4 gap-1">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 flex-col gap-0.5 text-[11px]"
            data-testid="action-add-guest"
            disabled={atCapacity}
            onClick={() => setGuestDialog({ mode: "add" })}
          >
            <Plus className="size-4" />
            Add guest
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 flex-col gap-0.5 text-[11px]"
            data-testid="action-extend"
            onClick={() => setExtendOpen(true)}
          >
            <CalendarPlus className="size-4" />
            Extend
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-11 flex-col gap-0.5 text-[11px]"
            data-testid="action-move"
            onClick={() => setMoveOpen(true)}
          >
            <ArrowsLeftRight className="size-4" />
            Move
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(
                buttonVariants({ variant: "outline" }),
                "min-h-11 flex-col gap-0.5 text-[11px]",
              )}
            >
              <DotsThree className="size-4" />
              More
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                data-testid="action-cancel-stay"
                onClick={() => setCancelOpen(true)}
              >
                Cancel stay
              </DropdownMenuItem>
              <DropdownMenuItem
                data-testid="action-maintenance"
                onClick={() =>
                  void maintenance.run({
                    roomId: activeRoom.id,
                    isUnderMaintenance: true,
                    note: "Marked from room sheet",
                  })
                }
              >
                Maintenance
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    );
  }

  if (activeRoom.isUnderMaintenance && mode === "full") {
    footer = (
      <Button
        type="button"
        className="h-12 w-full"
        data-testid="action-back-in-service"
        data-primary-action
        onClick={() => void maintenance.run({ roomId: activeRoom.id, isUnderMaintenance: false })}
      >
        Back in service
      </Button>
    );
  }

  return (
    <>
      <ResponsiveSheet
        open={open}
        onOpenChange={onOpenChange}
        title={`Room ${activeRoom.number}`}
        description={description}
        footer={footer}
      >
        <div data-testid="room-sheet" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-mono text-2xl font-semibold tracking-tight md:hidden">
              {activeRoom.number}
            </h2>
            <StatusBadge status={activeRoom.status} />
          </div>

          {activeRoom.isUnderMaintenance ? (
            <div className="bg-muted/40 rounded-xl border p-4 text-sm">
              <p className="flex items-center gap-2 font-medium">
                <Wrench className="size-4" />
                Under maintenance
              </p>
              {activeRoom.maintenanceNote ? (
                <p className="text-muted-foreground mt-1">{activeRoom.maintenanceNote}</p>
              ) : null}
            </div>
          ) : null}

          {mode === "restricted" ? (
            <div className="space-y-2 text-sm">
              <p>
                <span className="text-muted-foreground">Guests in room: </span>
                {activeRoom.guestCount}
              </p>
              {activeRoom.expectedCheckOutAt ? (
                <p>
                  <span className="text-muted-foreground">Expected check-out: </span>
                  {formatDate(activeRoom.expectedCheckOutAt, timezone)}
                </p>
              ) : (
                <p className="text-muted-foreground">No active stay</p>
              )}
            </div>
          ) : null}

          {full && activeRoom.status === "AVAILABLE" && !activeRoom.isUnderMaintenance ? (
            <div className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
              Room is available
            </div>
          ) : null}

          {full && stay ? (
            <>
              <StaySummary stay={stay} timezone={timezone} />
              <div className="space-y-2">
                <p className="text-sm font-medium">Guests</p>
                <GuestList
                  guests={stay.guests}
                  onEdit={(guest) => setGuestDialog({ mode: "edit", guest })}
                  onRemove={(guest) => void removeGuest.run({ stayId: stay.id, guestId: guest.id })}
                />
              </div>
            </>
          ) : null}

          <Link
            href={`/rooms/${activeRoom.id}`}
            className="text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center text-sm underline-offset-2 hover:underline"
            data-qa-inline
          >
            View full history
          </Link>
        </div>
      </ResponsiveSheet>

      {mode === "full" ? (
        <>
          <CheckInDialog
            open={checkInOpen}
            onOpenChange={onCheckInOpenChange}
            roomId={activeRoom.id}
            roomNumber={activeRoom.number}
            capacity={activeRoom.capacity}
            timezone={timezone}
            checkoutTime={checkoutTime}
          />
          {stay ? (
            <>
              <CheckOutDialog
                open={checkOutOpen}
                onOpenChange={setCheckOutOpen}
                stay={stay}
                roomNumber={activeRoom.number}
                timezone={timezone}
              />
              <ExtendStayDialog
                open={extendOpen}
                onOpenChange={setExtendOpen}
                stay={stay}
                timezone={timezone}
                checkoutTime={checkoutTime}
              />
              <MoveRoomDialog
                open={moveOpen}
                onOpenChange={setMoveOpen}
                stayId={stay.id}
                fromRoomNumber={activeRoom.number}
              />
              <CancelStayDialog
                open={cancelOpen}
                onOpenChange={setCancelOpen}
                stayId={stay.id}
                roomNumber={activeRoom.number}
              />
              <GuestDialog
                open={Boolean(guestDialog)}
                onOpenChange={(next) => {
                  if (!next) setGuestDialog(null);
                }}
                stayId={stay.id}
                mode={guestDialog?.mode ?? "add"}
                guest={guestDialog?.guest}
              />
            </>
          ) : null}
        </>
      ) : null}
    </>
  );
}
