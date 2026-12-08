"use client";

import { ArrowClockwise, MagnifyingGlass, MagnifyingGlassMinus } from "@phosphor-icons/react";
import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { useMemo, useRef, useState } from "react";
import { useNow } from "@/hooks/use-now";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { DashboardData } from "@/lib/dto/dashboard";
import type { AdminRoomView } from "@/lib/dto/rooms";
import { ROOM_STATUSES, type RoomStatus } from "@/lib/types";
import { FloorSegmented } from "@/components/dashboard/floor-segmented";
import { MobileKpiCard } from "@/components/dashboard/mobile-kpi-card";
import { MobileRoomTile } from "@/components/dashboard/mobile-room-tile";
import { RestrictedPill } from "@/components/dashboard/restricted-pill";
import { TodayPanel } from "@/components/dashboard/today-panel";
import { EmptyState } from "@/components/common/empty-state";
import { RoomSheet, type RoomSheetRoom } from "@/components/rooms/room-sheet";
import { LodgeSeal } from "@/components/shell/lodge-seal";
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

/** "Updated 5m ago" → "5m ago" for the compact refresh chip. */
function shortLabel(label: string): string {
  return label.replace(/^Updated /, "");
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
  const nowMs = useNow(5000);
  const [searchOpen, setSearchOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const boardTopRef = useRef<HTMLDivElement>(null);

  /** After picking a floor, bring its rooms up under the sticky app header. */
  function scrollToBoard() {
    const el = boardTopRef.current;
    if (!el) return;
    const header = document.querySelector<HTMLElement>('[data-testid="app-header"]');
    const offset = header && header.offsetParent !== null ? header.offsetHeight : 0;
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    if (window.scrollY < top) window.scrollTo({ top });
  }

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
  const dateLabel = format(new TZDate(new Date(data.generatedAt), data.timezone), "EEE, d MMM");

  return (
    <Page
      title="Home"
      mobileHeader={
        <div className="space-y-2.5 px-4 pt-2 pb-1">
          <div className="flex items-center gap-2.5">
            <LodgeSeal name={data.lodgeName} className="size-9" />
            <div className="min-w-0 flex-1">
              <h1 className="font-display truncate text-[1.1875rem] leading-tight font-semibold tracking-tight">
                {data.lodgeName}
              </h1>
              <p className="text-muted-foreground flex items-center gap-1.5 text-xs">
                {dateLabel}
                <span aria-hidden>·</span>
                <span className="text-brand inline-flex items-center gap-1 font-semibold">
                  <span
                    className="bg-brand size-1.5 rounded-full motion-safe:animate-pulse"
                    aria-hidden
                  />
                  Live
                </span>
              </p>
            </div>
            <button
              type="button"
              aria-label={`${label}. Refresh`}
              data-testid="last-updated"
              disabled={refreshing}
              onClick={() => {
                setRefreshing(true);
                router.refresh();
                window.setTimeout(() => setRefreshing(false), 600);
              }}
              className="border-border bg-card text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium outline-none focus-visible:ring-3 disabled:opacity-70"
            >
              {shortLabel(label)}
              <ArrowClockwise
                className={cn("size-4", refreshing && "motion-safe:animate-spin")}
                weight="bold"
                aria-hidden
              />
            </button>
          </div>
          <button
            type="button"
            data-testid="mobile-search"
            onClick={() => setSearchOpen(true)}
            className="border-border bg-card text-muted-foreground focus-visible:ring-ring/50 flex h-11 w-full items-center gap-2.5 rounded-xl border px-3.5 text-left text-sm outline-none focus-visible:ring-3"
          >
            <MagnifyingGlass className="size-[1.125rem]" weight="regular" aria-hidden />
            {q ? <span className="text-foreground truncate">{q}</span> : "Search room or guest"}
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        {data.mode === "restricted" ? <RestrictedPill /> : null}
        <MobileKpiCard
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
        <div ref={boardTopRef} aria-hidden />
        <FloorSegmented
          floors={data.floors}
          floorId={floorId}
          onFloorChange={(next) => {
            if (next) scrollToBoard();
            replaceParams({ floor: next || undefined });
          }}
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
          <div className="space-y-5">
            {filtered.map((floor) => (
              <section
                key={floor.id}
                data-testid={`floor-section-${floor.level}`}
                className="space-y-2"
              >
                <div className="flex items-baseline justify-between px-0.5">
                  <h2 className="font-display text-base font-semibold tracking-tight">
                    {floor.name}
                  </h2>
                  <p className="text-muted-foreground text-xs tabular-nums">
                    {floor.rooms.filter((room) => room.status === "AVAILABLE").length} free ·{" "}
                    {
                      floor.rooms.filter(
                        (room) => room.status === "OCCUPIED" || room.status === "DUE_OUT",
                      ).length
                    }{" "}
                    in
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {floor.rooms.map((room) => (
                    <MobileRoomTile
                      key={room.id}
                      id={room.id}
                      number={room.number}
                      status={room.status}
                      guestCount={room.guestCount}
                      capacity={room.capacity}
                      primaryGuestName={
                        (room as Partial<AdminRoomView>).stay?.primaryGuestName ?? null
                      }
                      checkInAt={(room as Partial<AdminRoomView>).stay?.checkInAt ?? null}
                      expectedCheckOutAt={room.expectedCheckOutAt}
                      maintenanceNote={room.maintenanceNote}
                      nowIso={data.generatedAt}
                      timezone={data.timezone}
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
