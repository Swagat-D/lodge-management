"use client";

import { TZDate } from "@date-fns/tz";
import { format, isSameDay } from "date-fns";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { DotsThreeOutline, Plus, Wrench } from "@phosphor-icons/react";
import { setMaintenanceAction } from "@/lib/actions/layout";
import { removeGuestAction } from "@/lib/actions/stays";
import type { AdminRoomView, RestrictedRoomView } from "@/lib/dto/rooms";
import type { ActiveStayView, GuestView, StayTimelineItem } from "@/lib/dto/stays";
import type { RoomYearStats } from "@/lib/queries/stays";
import type { RoomStatus } from "@/lib/types";
import { useAction } from "@/hooks/use-action";
import { useNow } from "@/hooks/use-now";
import { roomTypeLabel } from "@/components/layout-manager/layout-helpers";
import { DueStamp, stayProgress } from "@/components/dashboard/room-card";
import { STATUS_META } from "@/components/dashboard/status-meta";
import { CancelStayDialog } from "@/components/rooms/cancel-stay-dialog";
import { CheckInDialog } from "@/components/rooms/check-in-dialog";
import { CheckOutDialog } from "@/components/rooms/check-out-dialog";
import { ExtendStayDialog } from "@/components/rooms/extend-stay-dialog";
import { GuestDialog } from "@/components/rooms/guest-dialog";
import { GuestList } from "@/components/rooms/guest-list";
import { MoveRoomDialog } from "@/components/rooms/move-room-dialog";
import { StayTimeline } from "@/components/rooms/stay-timeline";
import { Page } from "@/components/shell/page";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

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
      stats: RoomYearStats;
      generatedAt: string;
    }
  | {
      mode: "restricted";
      room: RestrictedRoomView & { floorName: string };
      timezone: string;
      checkoutTime: string;
    };

const STATUS_TEXT: Record<RoomStatus, string> = {
  AVAILABLE: "text-status-available",
  OCCUPIED: "text-status-occupied",
  DUE_OUT: "text-status-due",
  MAINTENANCE: "text-status-maintenance",
};

function floorLabel(name: string) {
  return /floor$/i.test(name) ? name : `${name} floor`;
}

/** The big room number used at the top of every panel variant. */
function RoomNumber({ number }: { number: string }) {
  return (
    <span className="font-display text-foreground/90 text-6xl leading-[0.85] font-semibold tracking-tight tabular-nums md:text-7xl lg:text-8xl">
      {number}
    </span>
  );
}

function Panel({
  children,
  className,
  label,
}: {
  children: ReactNode;
  className?: string;
  label: string;
}) {
  return (
    <section
      aria-label={label}
      className={cn("bg-card relative rounded-2xl border p-5 md:p-7", className)}
    >
      {children}
    </section>
  );
}

/** Checked in → Night x of y → Leaves, on one track. */
function StaySteps({
  stay,
  timezone,
  nowMs,
}: {
  stay: ActiveStayView;
  timezone: string;
  nowMs: number;
}) {
  const nowIso = new Date(nowMs).toISOString();
  const { night, nights, fraction } = stayProgress(
    stay.checkInAt,
    stay.expectedCheckOutAt,
    nowIso,
    timezone,
  );
  const checkIn = new TZDate(new Date(stay.checkInAt), timezone);
  const leaves = new TZDate(new Date(stay.expectedCheckOutAt), timezone);
  const now = new TZDate(new Date(nowMs), timezone);
  const overdue = nowMs > Date.parse(stay.expectedCheckOutAt);
  const leavesToday = isSameDay(leaves, now);

  const steps = [
    {
      key: "in",
      title: "Checked in",
      short: format(checkIn, "EEE d MMM"),
      long: format(checkIn, "EEE d MMM · h:mm a"),
      dot: "bg-brand border-brand",
    },
    {
      key: "night",
      title: overdue ? "Overdue" : `Night ${night} of ${nights}`,
      short: overdue ? "past check-out" : "today",
      long: overdue ? "past expected check-out" : "today",
      dot: cn(
        "bg-card ring-4",
        overdue ? "border-status-occupied ring-status-occupied/15" : "border-brand ring-brand/15",
      ),
    },
    {
      key: "out",
      title: "Leaves",
      short: leavesToday ? format(leaves, "h:mm a") : format(leaves, "EEE d MMM"),
      long: format(leaves, "EEE d MMM · h:mm a"),
      dot: "bg-card border-border",
    },
  ];

  return (
    <div className="relative mt-6 md:mt-8">
      <span aria-hidden className="bg-border absolute inset-x-2 top-[7px] h-0.5 rounded-full" />
      <span
        aria-hidden
        className="bg-brand absolute top-[7px] left-2 h-0.5 rounded-full"
        style={{ width: `calc((100% - 1rem) * ${Math.min(1, fraction)})` }}
      />
      <ol className="relative grid grid-cols-3 gap-2">
        {steps.map((step) => (
          <li key={step.key} className="min-w-0">
            <span aria-hidden className={cn("block size-4 rounded-full border-2", step.dot)} />
            <p
              className={cn(
                "mt-2 text-sm font-medium",
                step.key === "night" && overdue ? "text-status-occupied" : "text-foreground/90",
              )}
            >
              {step.title}
            </p>
            <p className="text-muted-foreground text-xs tabular-nums md:text-sm">
              <span className="md:hidden">{step.short}</span>
              <span className="hidden md:inline">{step.long}</span>
            </p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function MoreMenu({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="More room actions"
        className={cn(buttonVariants({ variant: "outline", size: "icon" }), "size-11", className)}
      >
        <DotsThreeOutline className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">{children}</DropdownMenuContent>
    </DropdownMenu>
  );
}

function Stat({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("px-4 py-3.5", className)}>
      <dt className="text-muted-foreground text-xs">{label}</dt>
      <dd className="font-display text-foreground/90 mt-0.5 truncate text-lg font-medium tabular-nums">
        {children}
      </dd>
    </div>
  );
}

export function RoomDetailScreen({ data }: { data: RoomDetailScreenData }) {
  const router = useRouter();
  const room = data.room;
  const full = data.mode === "full";
  const stay = full && "stay" in room ? room.stay : null;
  const liveMs = useNow(60_000);
  const nowMs = liveMs || (data.mode === "full" ? Date.parse(data.generatedAt) : 0);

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

  const markMaintenance = () =>
    void maintenance.run({
      roomId: room.id,
      isUnderMaintenance: true,
      note: "Marked from room page",
    });
  const backInService = () => void maintenance.run({ roomId: room.id, isUnderMaintenance: false });

  const guestCount = stay?.guests.length ?? 0;
  const atCapacity = stay ? guestCount >= room.capacity : false;
  const description = `${roomTypeLabel(room.type)} · ${floorLabel(room.floorName)} · Sleeps ${room.capacity}`;
  const dueOut = room.status === "DUE_OUT";
  const available = room.status === "AVAILABLE" && !room.isUnderMaintenance;

  // ---------- Actions ----------
  const checkOutButton = (className?: string) => (
    <Button
      type="button"
      variant="brand"
      className={cn("h-11 px-5", className)}
      data-testid="action-check-out"
      data-primary-action
      onClick={() => setCheckOutOpen(true)}
    >
      Check out
    </Button>
  );

  const stayMenuItems = (includeDesktopOnly: boolean) => (
    <>
      {includeDesktopOnly ? (
        <>
          <DropdownMenuItem data-testid="action-move" onClick={() => setMoveOpen(true)}>
            Move room
          </DropdownMenuItem>
          <DropdownMenuSeparator />
        </>
      ) : null}
      <DropdownMenuItem data-testid="action-maintenance" onClick={markMaintenance}>
        Mark under maintenance
      </DropdownMenuItem>
      <DropdownMenuItem
        variant="destructive"
        data-testid="action-cancel-stay"
        onClick={() => setCancelOpen(true)}
      >
        Cancel stay
      </DropdownMenuItem>
    </>
  );

  let mobileBar: ReactNode = null;
  if (full && stay) {
    mobileBar = (
      <div className="grid grid-cols-[1fr_auto_auto] gap-2">
        {checkOutButton("h-12 w-full")}
        <Button
          type="button"
          variant="outline"
          className="h-12 px-5"
          data-testid="action-extend"
          onClick={() => setExtendOpen(true)}
        >
          Extend
        </Button>
        <MoreMenu className="size-12">{stayMenuItems(true)}</MoreMenu>
      </div>
    );
  } else if (full && available) {
    mobileBar = (
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <Button
          type="button"
          variant="brand"
          className="h-12 w-full"
          data-testid="action-check-in"
          data-primary-action
          onClick={() => setCheckInOpen(true)}
        >
          Check in guest
        </Button>
        <MoreMenu className="size-12">
          <DropdownMenuItem data-testid="action-maintenance" onClick={markMaintenance}>
            Mark under maintenance
          </DropdownMenuItem>
        </MoreMenu>
      </div>
    );
  } else if (full && room.isUnderMaintenance) {
    mobileBar = (
      <Button
        type="button"
        variant="brand"
        className="h-12 w-full"
        data-testid="action-back-in-service"
        data-primary-action
        onClick={backInService}
      >
        Back in service
      </Button>
    );
  }

  // ---------- Panel ----------
  let panel: ReactNode;
  if (full && stay) {
    const extra = guestCount - 1;
    panel = (
      <Panel label="Current stay">
        {dueOut ? (
          <DueStamp
            at={stay.expectedCheckOutAt}
            timezone={data.timezone}
            className="absolute top-5 right-5 md:top-7 md:right-7"
          />
        ) : null}
        <div className="flex items-end gap-4 pr-16 md:gap-5">
          <RoomNumber number={room.number} />
          <div className="min-w-0 pb-0.5">
            <p className="text-foreground/90 flex items-center gap-2 text-base font-medium md:text-lg">
              <span className="truncate">{stay.primaryGuestName}</span>
              {extra > 0 ? (
                <span className="text-muted-foreground rounded-full border px-1.5 text-xs font-normal tabular-nums">
                  +{extra}
                </span>
              ) : null}
            </p>
            <p className="text-muted-foreground text-sm">
              {guestCount} of {room.capacity}
              <span className="hidden sm:inline">
                {" "}
                {room.capacity === 1 ? "guest" : "guests"}
              </span>{" "}
              ·{" "}
              {dueOut ? (
                <span className="text-status-due font-medium">due out today</span>
              ) : (
                "in-house"
              )}
            </p>
          </div>
        </div>

        <StaySteps stay={stay} timezone={data.timezone} nowMs={nowMs} />

        {stay.purpose || stay.notes ? (
          <p className="text-muted-foreground mt-5 text-sm">
            {stay.purpose ? <span>Purpose: {stay.purpose}</span> : null}
            {stay.purpose && stay.notes ? " · " : null}
            {stay.notes ? <span>{stay.notes}</span> : null}
          </p>
        ) : null}

        <div className="mt-6 hidden flex-wrap items-center gap-2 md:mt-7 md:flex">
          {checkOutButton()}
          <Button
            type="button"
            variant="outline"
            className="h-11"
            data-testid="action-extend"
            onClick={() => setExtendOpen(true)}
          >
            Extend
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            data-testid="action-move"
            onClick={() => setMoveOpen(true)}
          >
            Move room
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            data-testid="action-add-guest"
            disabled={atCapacity}
            onClick={() => setGuestDialog({ mode: "add" })}
          >
            Add guest
          </Button>
          <MoreMenu className="ml-auto">{stayMenuItems(false)}</MoreMenu>
        </div>
      </Panel>
    );
  } else if (room.isUnderMaintenance) {
    panel = (
      <Panel
        label="Room status"
        className="hatch bg-paper border-status-maintenance/40 border-dashed"
      >
        <div className="flex items-end gap-4 md:gap-5">
          <RoomNumber number={room.number} />
          <div className="min-w-0 pb-0.5">
            <p className="text-foreground/90 flex items-center gap-2 text-base font-medium md:text-lg">
              <Wrench className="text-status-maintenance size-4" aria-hidden />
              Under maintenance
            </p>
            <p className="text-muted-foreground text-sm">
              {room.maintenanceNote || "Not available for check-in"}
            </p>
          </div>
        </div>
        {!full ? (
          <p className="text-muted-foreground mt-5 text-sm">
            Occupancy history is visible to admins.
          </p>
        ) : null}
        {full ? (
          <div className="mt-6 hidden md:flex">
            <Button
              type="button"
              variant="brand"
              className="h-11 px-5"
              data-testid="action-back-in-service"
              data-primary-action
              onClick={backInService}
            >
              Back in service
            </Button>
          </div>
        ) : null}
      </Panel>
    );
  } else if (!full) {
    const restricted = room as RestrictedRoomView;
    panel = (
      <Panel label="Room status">
        <div className="flex items-end gap-4 md:gap-5">
          <RoomNumber number={room.number} />
          <div className="min-w-0 pb-0.5">
            <p className={cn("text-base font-medium md:text-lg", STATUS_TEXT[room.status])}>
              {STATUS_META[room.status].label}
            </p>
            <p className="text-muted-foreground text-sm">Guests in room: {restricted.guestCount}</p>
          </div>
        </div>
        <p className="text-muted-foreground mt-5 text-sm">
          {restricted.expectedCheckOutAt
            ? `Expected check-out ${format(
                new TZDate(new Date(restricted.expectedCheckOutAt), data.timezone),
                "EEE d MMM · h:mm a",
              )}`
            : "No active stay"}
        </p>
        <p className="text-muted-foreground mt-1 text-sm">
          Occupancy history is visible to admins.
        </p>
      </Panel>
    );
  } else {
    panel = (
      <Panel label="Room status">
        <div className="flex items-end gap-4 md:gap-5">
          <RoomNumber number={room.number} />
          <div className="min-w-0 pb-0.5">
            <p className="text-status-available text-base font-medium md:text-lg">Available</p>
            <p className="text-muted-foreground text-sm">Ready for check-in</p>
          </div>
        </div>
        <div className="mt-6 hidden items-center gap-2 md:mt-7 md:flex">
          <Button
            type="button"
            variant="brand"
            className="h-11 px-5"
            data-testid="action-check-in"
            data-primary-action
            onClick={() => setCheckInOpen(true)}
          >
            Check in guest
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11"
            data-testid="action-maintenance"
            onClick={markMaintenance}
          >
            Mark under maintenance
          </Button>
        </div>
      </Panel>
    );
  }

  return (
    <Page
      title={`Room ${room.number}`}
      description={description}
      mobileSubtitle={description}
      back={{ href: "/dashboard", label: "Back", desktop: true }}
      mobilePrimaryAction={mobileBar}
    >
      <div
        className={cn(
          "grid items-start gap-5 lg:gap-6",
          full && "lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]",
        )}
        data-testid="room-detail"
      >
        <div className="min-w-0 space-y-5">
          {panel}

          {full && stay ? (
            <section className="space-y-2" aria-labelledby="guests-title">
              <div className="flex min-h-9 items-center justify-between gap-2">
                <h2 id="guests-title" className="text-muted-foreground text-sm font-medium">
                  Guests
                </h2>
                <div className="flex items-center gap-1">
                  <span className="text-muted-foreground text-sm tabular-nums">
                    {atCapacity
                      ? `Room is full (${guestCount} of ${room.capacity})`
                      : `${guestCount} of ${room.capacity}`}
                  </span>
                  {!atCapacity ? (
                    <Button
                      type="button"
                      variant="ghost"
                      className="text-brand -mr-2 h-11 md:hidden"
                      data-testid="action-add-guest"
                      onClick={() => setGuestDialog({ mode: "add" })}
                    >
                      <Plus className="size-4" aria-hidden />
                      Add guest
                    </Button>
                  ) : null}
                </div>
              </div>
              <GuestList
                guests={stay.guests}
                onEdit={(guest) => setGuestDialog({ mode: "edit", guest })}
                onRemove={(guest) => void removeGuest.run({ stayId: stay.id, guestId: guest.id })}
              />
            </section>
          ) : null}
        </div>

        {data.mode === "full" ? (
          <aside className="min-w-0 space-y-5" aria-label="Room history">
            <dl className="bg-card hidden grid-cols-2 overflow-hidden rounded-xl border md:grid">
              <Stat label="Stays this year" className="border-r border-b">
                {data.stats.staysThisYear}
              </Stat>
              <Stat label="Nights sold" className="border-b">
                {data.stats.nightsThisYear}
              </Stat>
              <Stat label="Last guest" className="border-r">
                {data.stats.lastGuestName ?? "—"}
              </Stat>
              <Stat label="Status">
                <span className={STATUS_TEXT[room.status]}>{STATUS_META[room.status].label}</span>
              </Stat>
            </dl>
            <StayTimeline
              roomId={room.id}
              timezone={data.timezone}
              initial={data.history.timeline}
              total={data.history.total}
              pageSize={data.history.pageSize}
            />
          </aside>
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
