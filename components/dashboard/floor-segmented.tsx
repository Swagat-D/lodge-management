"use client";

import type { DashboardFloor } from "@/lib/dto/dashboard";
import type { AdminRoomView, RestrictedRoomView } from "@/lib/dto/rooms";
import { cn } from "@/lib/utils";

type FloorSegmentedProps = {
  floors: DashboardFloor<AdminRoomView | RestrictedRoomView>[];
  floorId: string;
  onFloorChange: (floorId: string) => void;
};

function ordinal(level: number): string {
  const mod100 = level % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${level}th`;
  switch (level % 10) {
    case 1:
      return `${level}st`;
    case 2:
      return `${level}nd`;
    case 3:
      return `${level}rd`;
    default:
      return `${level}th`;
  }
}

export function FloorSegmented({ floors, floorId, onFloorChange }: FloorSegmentedProps) {
  return (
    <div
      data-testid="floor-segmented"
      className="bg-background sticky top-28 z-10 -mx-4 flex gap-2 overflow-x-auto border-b px-4 py-2"
    >
      <button
        type="button"
        data-testid="floor-segment-all"
        aria-pressed={!floorId}
        className={cn(
          "inline-flex h-11 shrink-0 items-center rounded-full px-3 text-sm font-medium",
          !floorId ? "bg-foreground text-background" : "bg-muted text-foreground",
        )}
        onClick={() => onFloorChange("")}
      >
        All
      </button>
      {floors.map((floor) => {
        const label = ordinal(floor.level);
        const pressed = floorId === floor.id;
        return (
          <button
            key={floor.id}
            type="button"
            data-testid={`floor-segment-${floor.level}`}
            aria-pressed={pressed}
            className={cn(
              "inline-flex h-11 shrink-0 items-center rounded-full px-3 text-sm font-medium",
              pressed ? "bg-foreground text-background" : "bg-muted text-foreground",
            )}
            onClick={() => onFloorChange(floor.id)}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
