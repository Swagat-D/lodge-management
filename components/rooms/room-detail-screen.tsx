"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowsLeftRight, CalendarPlus, Plus, Wrench } from "@phosphor-icons/react";
import { setMaintenanceAction } from "@/lib/actions/layout";
import { removeGuestAction } from "@/lib/actions/stays";
import type { AdminRoomView, RestrictedRoomView } from "@/lib/dto/rooms";
import type { GuestView, StayTimelineItem } from "@/lib/dto/stays";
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
import { StayTimeline } from "@/components/rooms/stay-timeline";
import { formatDate } from "@/lib/utils/dates";
import { Page } from "@/components/shell/page";
import { Button } from "@/components/ui/button";

export type RoomDetailScreenData =
  | {
      mode: "full";
      room: AdminRoomView & { floorName: string };
      timezone: string;
      checkoutTime: string;
      history: {
        total: number;
        page: number;
        pageSize: number;
        timeline: StayTimelineItem[];
      };
    }
  | {
      mode: "restricted";
      room: RestrictedRoomView & { floorName: string };
      timezone: string;
      checkoutTime: string;
    };

export function RoomDetailScreen({ data }: { data: RoomDetailScreenData }) {
  const router = useRouter();
  const room = data.room;
  const full = data.mode === "full";
  const stay = full && "stay" in room ? room.stay : null;

  const [checkInOpen, setCheckInOpen] = useState(false);
  const [checkOutOpen, setCheckOutOpen] = useState(false);
  const [extendOpen, setExtendOpen] = useState(false);
  const [moveOpen, setMoveOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [guestDialog, setGuestDialog] = useState<{
    mode: "add" | "edit";
    guest?: GuestView | null;
  } | null>(null);

  const maintenance = useAction(setMaintenanceAction, {
    successMessage: (result) =>
      result.isUnderMaintenance
        ? `Room ${result.number} marked under maintenance`
        : `Room ${result.number} back in service`,
    onSuccess: () => router.refresh(),
  });
  const removeGuest = useAction(removeGuestAction, {
    successMessage: "Guest removed",
    onSuccess: () => router.refresh(),
  });

  const atCapacity = stay ? stay.guests.length >= room.capacity : false;
  const description = `${roomTypeLabel(room.type)} · ${room.floorName} · Capacity ${room.capacity}`;

  let primaryAction = null;
  if (full && room.status === "AVAILABLE" && !room.isUnderMaintenance) {
    primaryAction = (
      <Button
        type="button"
        className="h-12 w-full md:w-auto"
        data-testid="action-check-in"
        data-primary-action
        onClick={() => setCheckInOpen(true)}
      >
        Check in guest
      </Button>
    );
  } else if (full && stay && (room.status === "OCCUPIED" || room.status === "DUE_OUT")) {
    primaryAction = (
      <Button
        type="button"
        className={
          room.status === "DUE_OUT"
            ? "border-status-due/30 bg-status-due/15 hover:bg-status-due/25 h-12 w-full text-amber-900 md:w-auto dark:text-amber-100"
            : "h-12 w-full md:w-auto"
        }
        data-testid="action-check-out"
        data-primary-action
        onClick={() => setCheckOutOpen(true)}
      >
        Check out
      </Button>
    );
  } else if (full && room.isUnderMaintenance) {
    primaryAction = (
      <Button
        type="button"
        className="h-12 w-full md:w-auto"
        data-testid="action-back-in-service"
        data-primary-action
        onClick={() => void maintenance.run({ roomId: room.id, isUnderMaintenance: false })}
      >
        Back in service
      </Button>
    );
  }

  return (
    <Page
      title={`Room ${room.number}`}
      description={description}
      mobileSubtitle={description}
      back={{ href: "/dashboard", label: "Back", desktop: true }}
      mobilePrimaryAction={primaryAction}
      primaryAction={<div className="hidden md:block">{primaryAction}</div>}
    >
      <div className="mb-4 hidden text-sm md:block" data-testid="room-breadcrumb">
        <Link
          href="/dashboard"
          className="text-muted-foreground hover:text-foreground inline-flex min-h-11 items-center"
        >
          Dashboard
        </Link>
        <span className="text-muted-foreground px-2">›</span>
        <span>Room {room.number}</span>
      </div>

      <div
        className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]"
        data-testid="room-detail"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 rounded-xl border p-4">
            <div>
              <p className="font-display text-2xl font-semibold tracking-tight">{room.number}</p>
              <p className="text-muted-foreground text-sm">{description}</p>
            </div>
            <StatusBadge status={room.status} />
          </div>

          {room.isUnderMaintenance ? (
            <div className="bg-muted/40 rounded-xl border p-4 text-sm">
              <p className="flex items-center gap-2 font-medium">
                <Wrench className="size-4" />
                Under maintenance
              </p>
              {room.maintenanceNote ? (
                <p className="text-muted-foreground mt-1">{room.maintenanceNote}</p>
              ) : null}
            </div>
          ) : null}

          {!full ? (
            <div className="space-y-2 rounded-xl border p-4 text-sm">
              <p>
                <span className="text-muted-foreground">Guests in room: </span>
                {room.guestCount}
              </p>
              {room.expectedCheckOutAt ? (
                <p>
                  <span className="text-muted-foreground">Expected check-out: </span>
                  {formatDate(room.expectedCheckOutAt, data.timezone)}
                </p>
              ) : (
                <p className="text-muted-foreground">No active stay</p>
              )}
              <p className="text-muted-foreground pt-2">Occupancy history is visible to admins.</p>
            </div>
          ) : null}

          {full && room.status === "AVAILABLE" && !room.isUnderMaintenance ? (
            <div className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
              Room is available
            </div>
          ) : null}

          {full && stay ? (
            <>
              <StaySummary stay={stay} timezone={data.timezone} />
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium">Guests</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-11"
                    data-testid="action-add-guest"
                    disabled={atCapacity}
                    onClick={() => setGuestDialog({ mode: "add" })}
                  >
                    <Plus className="size-4" />
                    Add guest
                  </Button>
                </div>
                <GuestList
                  guests={stay.guests}
                  onEdit={(guest) => setGuestDialog({ mode: "edit", guest })}
                  onRemove={(guest) => void removeGuest.run({ stayId: stay.id, guestId: guest.id })}
                />
              </div>
              <div className="grid grid-cols-2 gap-2 md:flex md:flex-wrap">
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  data-testid="action-extend"
                  onClick={() => setExtendOpen(true)}
                >
                  <CalendarPlus className="size-4" />
                  Extend
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  data-testid="action-move"
                  onClick={() => setMoveOpen(true)}
                >
                  <ArrowsLeftRight className="size-4" />
                  Move
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  data-testid="action-cancel-stay"
                  onClick={() => setCancelOpen(true)}
                >
                  Cancel stay
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-11"
                  data-testid="action-maintenance"
                  onClick={() =>
                    void maintenance.run({
                      roomId: room.id,
                      isUnderMaintenance: true,
                      note: "Marked from room page",
                    })
                  }
                >
                  Maintenance
                </Button>
              </div>
            </>
          ) : null}

          {full && room.status === "AVAILABLE" && !room.isUnderMaintenance ? (
            <Button
              type="button"
              variant="outline"
              className="min-h-11 w-full md:w-auto"
              data-testid="action-maintenance"
              onClick={() =>
                void maintenance.run({
                  roomId: room.id,
                  isUnderMaintenance: true,
                  note: "Marked from room page",
                })
              }
            >
              Mark under maintenance
            </Button>
          ) : null}
        </div>

        {full && data.mode === "full" ? (
          <StayTimeline
            roomId={room.id}
            timezone={data.timezone}
            initial={data.history.timeline}
            total={data.history.total}
            pageSize={data.history.pageSize}
          />
        ) : null}
      </div>

      {full ? (
        <>
          <CheckInDialog
            open={checkInOpen}
            onOpenChange={setCheckInOpen}
            roomId={room.id}
            roomNumber={room.number}
            capacity={room.capacity}
            timezone={data.timezone}
            checkoutTime={data.checkoutTime}
          />
          {stay ? (
            <>
              <CheckOutDialog
                open={checkOutOpen}
                onOpenChange={setCheckOutOpen}
                stay={stay}
                roomNumber={room.number}
                timezone={data.timezone}
              />
              <ExtendStayDialog
                open={extendOpen}
                onOpenChange={setExtendOpen}
                stay={stay}
                timezone={data.timezone}
                checkoutTime={data.checkoutTime}
              />
              <MoveRoomDialog
                open={moveOpen}
                onOpenChange={setMoveOpen}
                stayId={stay.id}
                fromRoomNumber={room.number}
              />
              <CancelStayDialog
                open={cancelOpen}
                onOpenChange={setCancelOpen}
                stayId={stay.id}
                roomNumber={room.number}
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
    </Page>
  );
}
