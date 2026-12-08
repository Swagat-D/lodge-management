"use client";

import { useState } from "react";
import type { DashboardData } from "@/lib/dto/dashboard";
import type { AdminRoomView, RestrictedRoomView } from "@/lib/dto/rooms";
import { RoomCard } from "@/components/dashboard/room-card";
import { RoomSheet, type RoomSheetRoom } from "@/components/rooms/room-sheet";

type RoomGridInteractiveProps = {
  data: DashboardData;
  checkoutTime: string;
};

function isAdminRoom(room: AdminRoomView | RestrictedRoomView): room is AdminRoomView {
  return "stay" in room;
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

export function RoomGridInteractive({ data, checkoutTime }: RoomGridInteractiveProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = findRoomWithFloor(data.floors, selectedId);

  return (
    <div className="space-y-8">
      {data.floors.map((floor) => (
        <section key={floor.id} data-testid={`floor-section-${floor.level}`} className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold tracking-tight">{floor.name}</h2>
            <span className="text-muted-foreground text-sm">Level {floor.level}</span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 2xl:grid-cols-8">
            {floor.rooms.map((room) => {
              const primaryGuestName =
                data.mode === "full" && isAdminRoom(room)
                  ? (room.stay?.primaryGuestName ?? null)
                  : null;
              return (
                <RoomCard
                  key={room.id}
                  number={room.number}
                  type={room.type}
                  capacity={room.capacity}
                  status={room.status}
                  guestCount={room.guestCount}
                  expectedCheckOutAt={room.expectedCheckOutAt}
                  primaryGuestName={primaryGuestName}
                  timezone={data.timezone}
                  onSelect={() => setSelectedId(room.id)}
                />
              );
            })}
          </div>
        </section>
      ))}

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
    </div>
  );
}
