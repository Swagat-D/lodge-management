"use client";

import type { DashboardFloor } from "@/lib/dto/dashboard";
import type { AdminRoomView, RestrictedRoomView } from "@/lib/dto/rooms";
import { RoomCard } from "@/components/dashboard/room-card";
import { STATUS_META } from "@/components/dashboard/status-meta";

type FloorSectionProps = {
  floor: DashboardFloor<AdminRoomView | RestrictedRoomView>;
  mode: "full" | "restricted";
  timezone: string;
  nowIso: string;
  onSelectRoom: (roomId: string) => void;
};

function isAdminRoom(room: AdminRoomView | RestrictedRoomView): room is AdminRoomView {
  return "stay" in room;
}

export function FloorSection({ floor, mode, timezone, nowIso, onSelectRoom }: FloorSectionProps) {
  const available = floor.rooms.filter((r) => r.status === "AVAILABLE").length;
  const occupied = floor.rooms.filter(
    (r) => r.status === "OCCUPIED" || r.status === "DUE_OUT",
  ).length;

  return (
    <section data-testid={`floor-section-${floor.level}`} className="space-y-3">
      <div className="border-border flex flex-wrap items-baseline justify-between gap-2 border-b pb-2">
        <h2 className="font-sans text-xs font-semibold tracking-[0.08em] uppercase">
          {floor.name}
          <span className="text-muted-foreground ml-2 font-medium tracking-normal normal-case">
            Level {floor.level}
          </span>
        </h2>
        <p className="text-muted-foreground text-xs">
          <span className="tabular-nums">{available}</span> free ·{" "}
          <span className="tabular-nums">{occupied}</span> occupied
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 2xl:grid-cols-8">
        {floor.rooms.map((room) => {
          const primaryGuestName =
            mode === "full" && isAdminRoom(room) ? (room.stay?.primaryGuestName ?? null) : null;
          return (
            <RoomCard
              key={room.id}
              id={room.id}
              number={room.number}
              type={room.type}
              capacity={room.capacity}
              status={room.status}
              guestCount={room.guestCount}
              expectedCheckOutAt={room.expectedCheckOutAt}
              primaryGuestName={primaryGuestName}
              checkInAt={
                mode === "full" && isAdminRoom(room) ? (room.stay?.checkInAt ?? null) : null
              }
              nowIso={nowIso}
              restricted={mode === "restricted"}
              timezone={timezone}
              onSelect={() => onSelectRoom(room.id)}
            />
          );
        })}
      </div>
      <span className="sr-only">
        {floor.rooms.map((room) => `${room.number} ${STATUS_META[room.status].label}`).join(", ")}
      </span>
    </section>
  );
}
