"use client";

import { MagnifyingGlassMinus, Plus } from "@phosphor-icons/react";
import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState, useSyncExternalStore, useTransition } from "react";
import type { SetupStatus } from "@/lib/services/onboarding";
import type { DashboardData } from "@/lib/dto/dashboard";
import type { AdminRoomView, RestrictedRoomView } from "@/lib/dto/rooms";
import { ROOM_STATUSES, type RoomStatus } from "@/lib/types";
import { AutoRefresh } from "@/components/dashboard/auto-refresh";
import { DashboardToolbar, type DashboardViewMode } from "@/components/dashboard/dashboard-toolbar";
import { FloorSection } from "@/components/dashboard/floor-section";
import { KpiCards } from "@/components/dashboard/kpi-cards";
import { RoomListView } from "@/components/dashboard/room-list-view";
import { StatusLegend } from "@/components/dashboard/status-legend";
import { SetupChecklist } from "@/components/onboarding/setup-checklist";
import { CheckInDialog } from "@/components/rooms/check-in-dialog";
import { RoomSheet, type RoomSheetRoom } from "@/components/rooms/room-sheet";
import { EmptyState } from "@/components/common/empty-state";
import { Page } from "@/components/shell/page";
import { ResponsiveDialog } from "@/components/shell/responsive-dialog";
import { Button } from "@/components/ui/button";
import { filterRooms } from "@/lib/utils/filter-rooms";
import { roomTypeLabel } from "@/components/layout-manager/layout-helpers";

const VIEW_KEY = "dashboard:view";
const VIEW_EVENT = "dashboard-view-change";

function readView(): DashboardViewMode {
  try {
    const stored = window.localStorage.getItem(VIEW_KEY);
    if (stored === "list" || stored === "grid") return stored;
  } catch {
    // ignore
  }
  return "grid";
}

function subscribeView(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(VIEW_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(VIEW_EVENT, onStoreChange);
  };
}

function useDashboardView(): [DashboardViewMode, (next: DashboardViewMode) => void] {
  const view = useSyncExternalStore(subscribeView, readView, () => "grid" as const);
  function setView(next: DashboardViewMode) {
    try {
      window.localStorage.setItem(VIEW_KEY, next);
    } catch {
      // ignore
    }
    window.dispatchEvent(new Event(VIEW_EVENT));
  }
  return [view, setView];
}

type DashboardClientProps = {
  data: DashboardData;
  checkoutTime: string;
  setup?: SetupStatus | null;
  canManageSetup?: boolean;
  canCheckIn?: boolean;
};

function parseStatus(value: string | null): RoomStatus | "ALL" {
  if (!value || value === "ALL") return "ALL";
  return (ROOM_STATUSES as readonly string[]).includes(value) ? (value as RoomStatus) : "ALL";
}

function findRoomWithFloor(
  floors: DashboardData["floors"],
  selectedId: string | null,
): RoomSheetRoom | null {
  if (!selectedId) return null;
  for (const floor of floors) {
    const room = floor.rooms.find((item) => item.id === selectedId);
    if (room) return { ...room, floorName: floor.name };
  }
  return null;
}

function DashboardClientInner({
  data,
  checkoutTime,
  setup,
  canManageSetup = false,
  canCheckIn = false,
}: DashboardClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [, startTransition] = useTransition();

  const [filters, setFilters] = useState(() => ({
    q: searchParams.get("q") ?? "",
    status: parseStatus(searchParams.get("status")),
    floorId: searchParams.get("floor") ?? "",
  }));
  const { q, status, floorId } = filters;

  const [view, setView] = useDashboardView();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [checkInRoom, setCheckInRoom] = useState<{
    id: string;
    number: string;
    capacity: number;
  } | null>(null);

  function replaceParams(overrides: { q?: string; status?: string; floor?: string }) {
    setFilters((prev) => {
      const next = {
        q: "q" in overrides ? (overrides.q ?? "") : prev.q,
        status: "status" in overrides ? parseStatus(overrides.status ?? null) : prev.status,
        floorId: "floor" in overrides ? (overrides.floor ?? "") : prev.floorId,
      };

      const params = new URLSearchParams();
      if (next.q.trim()) params.set("q", next.q.trim());
      if (next.status !== "ALL") params.set("status", next.status);
      if (next.floorId) params.set("floor", next.floorId);
      const qs = params.toString();
      startTransition(() => {
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      });
      return next;
    });
  }

  function setStatusFilter(next: RoomStatus | "ALL") {
    replaceParams({ status: next === "ALL" ? undefined : next });
  }

  function onStatusClick(next: RoomStatus) {
    setStatusFilter(status === next ? "ALL" : next);
  }

  const filtered = useMemo(
    () =>
      filterRooms(data.floors, {
        q,
        status,
        floorId: floorId || null,
        mode: data.mode,
      }),
    [data.floors, data.mode, q, status, floorId],
  );

  const counts = useMemo(() => {
    const allRooms = data.floors.flatMap((floor) => floor.rooms);
    const base: Record<RoomStatus | "ALL", number> = {
      ALL: allRooms.length,
      AVAILABLE: 0,
      OCCUPIED: 0,
      DUE_OUT: 0,
      MAINTENANCE: 0,
    };
    for (const room of allRooms) base[room.status] += 1;
    return base;
  }, [data.floors]);

  const availableRooms = useMemo(
    () =>
      data.floors
        .flatMap((floor) => floor.rooms)
        .filter((room) => room.status === "AVAILABLE")
        .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true })),
    [data.floors],
  );

  const selected = findRoomWithFloor(data.floors, selectedId);
  const overlayOpen = Boolean(selected) || pickerOpen || Boolean(checkInRoom);

  const weekdayDate = format(
    new TZDate(new Date(data.generatedAt), data.timezone),
    "EEEE, d MMM yyyy",
  );
  const description = `${data.lodgeName} · ${weekdayDate}`;

  const checkInButton = canCheckIn ? (
    <Button
      type="button"
      data-primary-action
      data-testid="dashboard-check-in"
      onClick={() => setPickerOpen(true)}
    >
      <Plus className="size-4" weight="regular" />
      Check in
    </Button>
  ) : undefined;

  return (
    <Page
      title="Dashboard"
      description={description}
      largeTitle
      lodgeName={data.lodgeName}
      primaryAction={checkInButton}
    >
      <AutoRefresh generatedAt={data.generatedAt} paused={overlayOpen} />

      {canManageSetup && setup ? (
        <SetupChecklist setup={setup} roomCount={data.kpis.totalRooms} className="mb-2" />
      ) : null}

      <div className="space-y-4 md:space-y-6">
        <KpiCards kpis={data.kpis} activeStatus={status} onStatusClick={onStatusClick} />
        <StatusLegend kpis={data.kpis} />
        <DashboardToolbar
          mode={data.mode}
          q={q}
          status={status}
          floorId={floorId}
          view={view}
          floors={data.floors}
          counts={counts}
          onQueryChange={(next) => replaceParams({ q: next.trim() ? next : undefined })}
          onStatusChange={setStatusFilter}
          onFloorChange={(next) => replaceParams({ floor: next || undefined })}
          onViewChange={setView}
        />

        {filtered.length === 0 ? (
          <EmptyState
            icon={MagnifyingGlassMinus}
            title="No rooms match your filters"
            action={
              <Button
                type="button"
                variant="outline"
                onClick={() => replaceParams({ q: undefined, status: undefined, floor: undefined })}
              >
                Clear filters
              </Button>
            }
          />
        ) : view === "list" ? (
          <RoomListView
            floors={filtered}
            mode={data.mode}
            timezone={data.timezone}
            onSelectRoom={setSelectedId}
          />
        ) : (
          <div className="space-y-8">
            {filtered.map((floor) => (
              <FloorSection
                key={floor.id}
                floor={floor}
                mode={data.mode}
                timezone={data.timezone}
                onSelectRoom={setSelectedId}
              />
            ))}
          </div>
        )}
      </div>

      <RoomSheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
        mode={data.mode}
        room={selected}
        timezone={data.timezone}
        checkoutTime={checkoutTime}
      />

      <ResponsiveDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        title="Pick a room"
        description="Choose an available room to check in."
      >
        <div className="max-h-[60vh] space-y-1 overflow-y-auto p-1">
          {availableRooms.length === 0 ? (
            <p className="text-muted-foreground p-4 text-sm">No available rooms right now.</p>
          ) : (
            availableRooms.map((room) => (
              <button
                key={room.id}
                type="button"
                className="hover:bg-muted flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-sm"
                onClick={() => {
                  setPickerOpen(false);
                  setCheckInRoom({
                    id: room.id,
                    number: room.number,
                    capacity: room.capacity,
                  });
                }}
              >
                <span className="font-mono font-medium tabular-nums">{room.number}</span>
                <span className="text-muted-foreground">
                  {roomTypeLabel((room as AdminRoomView | RestrictedRoomView).type)}
                </span>
              </button>
            ))
          )}
        </div>
      </ResponsiveDialog>

      {checkInRoom ? (
        <CheckInDialog
          open={Boolean(checkInRoom)}
          onOpenChange={(open) => {
            if (!open) setCheckInRoom(null);
          }}
          roomId={checkInRoom.id}
          roomNumber={checkInRoom.number}
          capacity={checkInRoom.capacity}
          timezone={data.timezone}
          checkoutTime={checkoutTime}
        />
      ) : null}
    </Page>
  );
}

export function DashboardClient(props: DashboardClientProps) {
  return (
    <Suspense fallback={null}>
      <DashboardClientInner {...props} />
    </Suspense>
  );
}
