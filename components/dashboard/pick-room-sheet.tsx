"use client";

import { useEffect, useMemo, useState } from "react";
import { MagnifyingGlassMinus } from "@phosphor-icons/react";
import { listAvailableRoomsAction } from "@/lib/actions/stays";
import type { AvailableRoomOption } from "@/lib/services/rooms";
import { roomTypeLabel } from "@/components/layout-manager/layout-helpers";
import { EmptyState } from "@/components/common/empty-state";
import { ResponsiveSheet } from "@/components/shell/responsive-sheet";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type PickRoomSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (room: AvailableRoomOption) => void;
};

export function PickRoomSheet({ open, onOpenChange, onPick }: PickRoomSheetProps) {
  return (
    <ResponsiveSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Check in · Pick a room"
      description="Choose an available room."
    >
      {open ? <PickRoomBody onPick={onPick} /> : null}
    </ResponsiveSheet>
  );
}

function PickRoomBody({ onPick }: { onPick: (room: AvailableRoomOption) => void }) {
  const [rooms, setRooms] = useState<AvailableRoomOption[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [floor, setFloor] = useState("all");

  useEffect(() => {
    let cancelled = false;
    void listAvailableRoomsAction().then((result) => {
      if (cancelled) return;
      if (result.ok) setRooms(result.data);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const floors = useMemo(() => [...new Set(rooms.map((room) => room.floorName))], [rooms]);

  const visible = rooms.filter((room) => {
    if (floor !== "all" && room.floorName !== floor) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return room.number.toLowerCase().startsWith(q);
  });

  return (
    <div data-testid="pick-room-sheet" className="space-y-3">
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search room…"
        aria-label="Search room"
        className="h-11 text-base"
        data-testid="pick-room-search"
      />
      <div className="flex gap-2 overflow-x-auto">
        <FloorChip label="All" pressed={floor === "all"} onClick={() => setFloor("all")} />
        {floors.map((name) => (
          <FloorChip
            key={name}
            label={name}
            pressed={floor === name}
            onClick={() => setFloor(name)}
          />
        ))}
      </div>
      {loaded && rooms.length === 0 ? (
        <EmptyState icon={MagnifyingGlassMinus} title="No rooms available right now" />
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {visible.map((room) => (
            <button
              key={room.id}
              type="button"
              data-testid={`pick-room-${room.number}`}
              className="border-border bg-card flex min-h-16 flex-col items-start justify-center rounded-xl border p-3 text-left active:scale-[0.98]"
              onClick={() => onPick(room)}
            >
              <span className="font-display text-xl font-semibold tabular-nums">{room.number}</span>
              <span className="text-muted-foreground text-sm">
                {roomTypeLabel(room.type)} · sleeps {room.capacity}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function FloorChip({
  label,
  pressed,
  onClick,
}: {
  label: string;
  pressed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "inline-flex h-11 shrink-0 items-center rounded-full px-3 text-sm font-medium",
        pressed ? "bg-foreground text-background" : "bg-muted",
      )}
    >
      {label}
    </button>
  );
}
