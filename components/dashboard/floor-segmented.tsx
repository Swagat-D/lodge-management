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

const SEGMENT =
  "text-foreground/75 inline-flex h-11 min-w-0 flex-1 items-center justify-center rounded-md px-2 text-sm font-medium transition-colors";
const SEGMENT_ON =
  "bg-card text-foreground font-semibold shadow-[0_1px_2px_oklch(0.2_0.03_275/0.12)]";

export function FloorSegmented({ floors, floorId, onFloorChange }: FloorSegmentedProps) {
  return (
    <div
      data-testid="floor-segmented"
      className="bg-paper sticky top-[var(--app-header-h,3.5rem)] z-10 -mx-4 px-4 py-2"
    >
      <div className="bg-muted flex gap-0.5 rounded-lg p-0.5">
        <button
          type="button"
          data-testid="floor-segment-all"
          aria-pressed={!floorId}
          className={cn(SEGMENT, !floorId && SEGMENT_ON)}
          onClick={() => onFloorChange("")}
        >
          All
          <span className="ml-1 text-xs font-normal tabular-nums">
            {floors.reduce((sum, floor) => sum + floor.rooms.length, 0)}
          </span>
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
              className={cn(SEGMENT, pressed && SEGMENT_ON)}
              onClick={() => onFloorChange(floor.id)}
            >
              {label}
              <span className="ml-1 text-xs font-normal tabular-nums">{floor.rooms.length}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
