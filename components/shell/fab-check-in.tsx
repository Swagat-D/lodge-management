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
          "bg-brand text-brand-foreground ring-card absolute left-1/2 flex size-14 -translate-x-1/2 -translate-y-4 items-center justify-center rounded-full shadow-[0_8px_18px_-6px_color-mix(in_oklch,var(--brand)_60%,transparent)] ring-4 transition-transform active:scale-95",
          className,
        )}
        onClick={() => setOpen(true)}
      >
        <Plus className="size-6" weight="bold" aria-hidden />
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
