"use client";

import { ArrowClockwise, MagnifyingGlass, MagnifyingGlassMinus } from "@phosphor-icons/react";
import { useMemo, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { DashboardData } from "@/lib/dto/dashboard";
import { ROOM_STATUSES, type RoomStatus } from "@/lib/types";
import { FloorSegmented } from "@/components/dashboard/floor-segmented";
import { KpiChips } from "@/components/dashboard/kpi-chips";
import { MobileRoomTile } from "@/components/dashboard/mobile-room-tile";
import { RestrictedPill } from "@/components/dashboard/restricted-pill";
import { TodayPanel } from "@/components/dashboard/today-panel";
import { EmptyState } from "@/components/common/empty-state";
import { RoomSheet, type RoomSheetRoom } from "@/components/rooms/room-sheet";
import { ListCard } from "@/components/shell/list-card";
import { Page } from "@/components/shell/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { filterRooms } from "@/lib/utils/filter-rooms";
import { cn } from "@/lib/utils";

type MobileHomeProps = {
  data: DashboardData;
  checkoutTime: string;
  canCheckIn: boolean;
};

function parseStatus(value: string | null): RoomStatus | "ALL" {
  if (!value || value === "ALL") return "ALL";
  return (ROOM_STATUSES as readonly string[]).includes(value) ? (value as RoomStatus) : "ALL";
}

function subscribeClock(onStoreChange: () => void) {
  const id = window.setInterval(onStoreChange, 5000);
  return () => window.clearInterval(id);
}

function updatedLabel(generatedAt: string, nowMs: number): string {
  const elapsed = Math.max(0, Math.floor((nowMs - new Date(generatedAt).getTime()) / 1000));
  if (elapsed < 5) return "Updated just now";
  if (elapsed < 60) return `Updated ${elapsed}s ago`;
  return `Updated ${Math.floor(elapsed / 60)}m ago`;
}

export function MobileHome({ data, checkoutTime, canCheckIn }: MobileHomeProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const nowMs = useSyncExternalStore(
    subscribeClock,
    () => Date.now(),
    () => 0,
  );
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const q = searchParams.get("q") ?? "";
  const status = parseStatus(searchParams.get("status"));
  const floorId = searchParams.get("floor") ?? "";

  function replaceParams(overrides: { q?: string; status?: string; floor?: string }) {
    const nextQ = "q" in overrides ? (overrides.q ?? "") : q;
    const nextStatus = "status" in overrides ? parseStatus(overrides.status ?? null) : status;
    const nextFloor = "floor" in overrides ? (overrides.floor ?? "") : floorId;
    const params = new URLSearchParams();
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextStatus !== "ALL") params.set("status", nextStatus);
    if (nextFloor) params.set("floor", nextFloor);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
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

  const selected = useMemo(() => {
    if (!selectedId) return null;
    for (const floor of data.floors) {
      const room = floor.rooms.find((item) => item.id === selectedId);
      if (room) return { ...room, floorName: floor.name } as RoomSheetRoom;
    }
    return null;
  }, [data.floors, selectedId]);

  const label = updatedLabel(data.generatedAt, nowMs || Date.parse(data.generatedAt));

  return (
    <Page
      title="Home"
      largeTitle
      lodgeName={data.lodgeName}
      belowTitle={data.mode === "restricted" ? <RestrictedPill /> : undefined}
      mobileActions={
        <div className="flex items-center">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label={label}
            data-testid="last-updated"
            disabled={refreshing}
            onClick={() => {
              setRefreshing(true);
              router.refresh();
              window.setTimeout(() => setRefreshing(false), 600);
            }}
          >
            <span className="flex flex-col items-center">
              <ArrowClockwise className={cn("size-4", refreshing && "motion-safe:animate-spin")} />
              <span className="text-xs leading-none font-normal">Now</span>
            </span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label="Search rooms"
            data-testid="mobile-search"
            onClick={() => setSearchOpen(true)}
          >
            <MagnifyingGlass className="size-5" weight="regular" />
          </Button>
        </div>
      }
    >
      <div className="space-y-2">
        <KpiChips
          kpis={data.kpis}
          activeStatus={status}
          onStatusClick={(next) => replaceParams({ status: status === next ? undefined : next })}
        />
        <TodayPanel
          today={data.today}
          data={data}
          timezone={data.timezone}
          variant="app"
          canCheckOut={canCheckIn}
        />
        <FloorSegmented
          floors={data.floors}
          floorId={floorId}
          onFloorChange={(next) => replaceParams({ floor: next || undefined })}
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
        ) : (
          <div className="space-y-4">
            {filtered.map((floor) => (
              <section
                key={floor.id}
                data-testid={`floor-section-${floor.level}`}
                className="space-y-2"
              >
                <h2 className="text-sm font-medium">{floor.name}</h2>
                <div className="grid grid-cols-3 gap-2">
                  {floor.rooms.map((room) => (
                    <MobileRoomTile
                      key={room.id}
                      id={room.id}
                      number={room.number}
                      status={room.status}
                      guestCount={room.guestCount}
                      capacity={room.capacity}
                      onSelect={() => setSelectedId(room.id)}
                    />
                  ))}
                </div>
              </section>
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

      {searchOpen ? (
        <div className="bg-background fixed inset-0 z-50 flex flex-col">
          <div className="flex h-14 items-center gap-2 border-b px-3">
            <Input
              autoFocus
              value={q}
              onChange={(event) => replaceParams({ q: event.target.value })}
              placeholder={data.mode === "full" ? "Search room or guest…" : "Search room…"}
              aria-label="Search"
              data-testid="dashboard-search"
              className="h-11 flex-1 text-base"
            />
            <Button type="button" variant="ghost" onClick={() => setSearchOpen(false)}>
              Close
            </Button>
          </div>
          <div className="flex-1 space-y-2 overflow-y-auto p-4">
            {filtered.length === 0 ? (
              <EmptyState icon={MagnifyingGlassMinus} title="No rooms match your filters" />
            ) : (
              filtered.flatMap((floor) =>
                floor.rooms.map((room) => (
                  <ListCard
                    key={room.id}
                    title={`Room ${room.number}`}
                    subtitle={floor.name}
                    data-testid={`search-room-${room.number}`}
                    onClick={() => {
                      setSearchOpen(false);
                      setSelectedId(room.id);
                    }}
                  />
                )),
              )
            )}
          </div>
        </div>
      ) : null}
    </Page>
  );
}
