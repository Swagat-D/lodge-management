"use client";

import { useMemo, useState } from "react";
import type { RoomBreakdown } from "@/lib/dto/reports";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SortKey = "roomNumber" | "utilisationPct";

const SORTS: { value: SortKey; label: string }[] = [
  { value: "utilisationPct", label: "Most booked" },
  { value: "roomNumber", label: "Room number" },
];

/** Nights each room was occupied in the period, so unused rooms stand out. */
export function RoomUtilisationTable({ rooms, days }: { rooms: RoomBreakdown[]; days: number }) {
  const [sortKey, setSortKey] = useState<SortKey>("utilisationPct");
  const [showAll, setShowAll] = useState(false);

  const sorted = useMemo(() => {
    const copy = [...rooms];
    copy.sort((a, b) =>
      sortKey === "roomNumber"
        ? a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true })
        : b.utilisationPct - a.utilisationPct ||
          a.roomNumber.localeCompare(b.roomNumber, undefined, { numeric: true }),
    );
    return copy;
  }, [rooms, sortKey]);

  const visible = showAll ? sorted : sorted.slice(0, 12);

  return (
    <div className="min-w-0" data-testid="room-utilisation">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 md:px-5">
        <p className="text-muted-foreground text-xs md:text-sm">Nights occupied out of {days}</p>
        <div className="flex gap-1.5" role="group" aria-label="Sort rooms">
          {SORTS.map((item) => (
            <button
              key={item.value}
              type="button"
              aria-pressed={sortKey === item.value}
              onClick={() => setSortKey(item.value)}
              className={cn(
                "inline-flex h-11 items-center rounded-full border px-3.5 text-[13px] font-medium transition-colors md:h-8 md:px-3",
                sortKey === item.value
                  ? "bg-brand/10 text-brand border-transparent"
                  : "border-border text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <ul className="divide-border divide-y border-t">
        {visible.map((room) => (
          <li
            key={room.roomId}
            className="grid grid-cols-[3.5rem_1fr_auto] items-center gap-3 px-4 py-2.5 md:grid-cols-[4rem_8rem_minmax(0,28rem)_1fr] md:px-5"
            data-testid={`room-util-${room.roomNumber}`}
          >
            <span className="font-display text-[15px] font-semibold">{room.roomNumber}</span>
            <span className="text-muted-foreground hidden truncate text-sm md:block">
              {room.floorName}
            </span>
            <div className="bg-muted h-1.5 overflow-hidden rounded-full">
              <div
                className="bg-brand/70 h-full rounded-full"
                style={{ width: `${Math.min(100, room.utilisationPct)}%` }}
              />
            </div>
            <span className="text-right text-sm tabular-nums">
              {room.nights}
              <span className="text-muted-foreground">
                {room.nights === 1 ? " night · " : " nights · "}
              </span>
              {Math.round(room.utilisationPct)}%
            </span>
          </li>
        ))}
      </ul>

      {rooms.length > 12 ? (
        <div className="border-t px-4 py-2 md:px-5">
          <Button
            type="button"
            variant="ghost"
            className="text-brand min-h-11 md:min-h-9"
            onClick={() => setShowAll((v) => !v)}
          >
            {showAll ? "Show fewer" : `Show all ${rooms.length} rooms`}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
