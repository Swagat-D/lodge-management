"use client";

import { Plus } from "@phosphor-icons/react";
import { useState } from "react";
import { PickRoomSheet } from "@/components/dashboard/pick-room-sheet";
import { CheckInDialog } from "@/components/rooms/check-in-dialog";
import { useStickyPrimaryActive } from "@/components/shell/page-primary";
import { cn } from "@/lib/utils";

type FabCheckInProps = {
  className?: string;
  timezone: string;
  checkoutTime: string;
};

export function FabCheckIn({ className, timezone, checkoutTime }: FabCheckInProps) {
  const stickyPrimaryActive = useStickyPrimaryActive();
  const [open, setOpen] = useState(false);
  const [room, setRoom] = useState<{ id: string; number: string; capacity: number } | null>(null);

  return (
    <>
      <button
        type="button"
        aria-label="Check in guest"
        data-testid="fab-check-in"
        {...(!stickyPrimaryActive ? { "data-primary-action": true } : {})}
        className={cn(
          "bg-primary text-primary-foreground absolute left-1/2 flex size-14 -translate-x-1/2 -translate-y-4 items-center justify-center rounded-full shadow-md active:scale-[0.98] active:opacity-90",
          className,
        )}
        onClick={() => setOpen(true)}
      >
        <Plus className="size-6" weight="regular" aria-hidden />
      </button>
      <PickRoomSheet
        open={open}
        onOpenChange={setOpen}
        onPick={(picked) => {
          setOpen(false);
          setRoom({ id: picked.id, number: picked.number, capacity: picked.capacity });
        }}
      />
      {room ? (
        <CheckInDialog
          open
          onOpenChange={(next) => {
            if (!next) setRoom(null);
          }}
          roomId={room.id}
          roomNumber={room.number}
          capacity={room.capacity}
          timezone={timezone}
          checkoutTime={checkoutTime}
        />
      ) : null}
    </>
  );
}
