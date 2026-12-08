"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { checkOutAction } from "@/lib/actions/stays";
import type { ActiveStayView } from "@/lib/dto/stays";
import { useAction } from "@/hooks/use-action";
import {
  nightsBetween,
  toDateTimeLocalValue,
  fromDateTimeLocalValue,
} from "@/components/rooms/stay-helpers";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** What check-out needs: a full ActiveStayView, or a list row that only knows the guest count. */
export type CheckOutStay = Pick<ActiveStayView, "id" | "checkInAt" | "expectedCheckOutAt"> &
  ({ guests: readonly unknown[] } | { guestCount: number });

type CheckOutDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stay: CheckOutStay;
  roomNumber: string;
  timezone: string;
};

function defaultCheckOutLocal(checkInAt: string, timezone: string): string {
  const checkInMs = new Date(checkInAt).getTime();
  // datetime-local is minute-precision; bump past check-in so "now" never fails validation
  const safe = new Date(Math.max(Date.now(), checkInMs + 60_000));
  return toDateTimeLocalValue(safe, timezone);
}

export function CheckOutDialog(props: CheckOutDialogProps) {
  // Remount when opened so check-out time defaults fresh without an effect
  return <CheckOutDialogInner key={props.open ? props.stay.id : "closed"} {...props} />;
}

function CheckOutDialogInner({
  open,
  onOpenChange,
  stay,
  roomNumber,
  timezone,
}: CheckOutDialogProps) {
  const router = useRouter();
  const [checkOutAt, setCheckOutAt] = useState(() =>
    defaultCheckOutLocal(stay.checkInAt, timezone),
  );
  const nights = nightsBetween(stay.checkInAt, stay.expectedCheckOutAt, timezone);
  const guestCount = "guestCount" in stay ? stay.guestCount : stay.guests.length;

  const { run, isPending } = useAction(checkOutAction, {
    successMessage: `Checked out room ${roomNumber}`,
    onSuccess: () => {
      onOpenChange(false);
      router.refresh();
    },
  });

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Check out room {roomNumber}?</AlertDialogTitle>
          <AlertDialogDescription>
            {guestCount} {guestCount === 1 ? "guest" : "guests"} · stayed {nights}{" "}
            {nights === 1 ? "night" : "nights"}. The room will become available.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="space-y-2 py-2">
          <Label htmlFor="checkout-at">Check-out time</Label>
          <Input
            id="checkout-at"
            type="datetime-local"
            className="h-11 text-base md:text-sm"
            value={checkOutAt}
            onChange={(event) => setCheckOutAt(event.target.value)}
          />
        </div>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            type="button"
            data-testid="confirm-check-out"
            disabled={isPending}
            onClick={() => {
              void run({
                stayId: stay.id,
                checkOutAt: fromDateTimeLocalValue(checkOutAt, timezone),
              });
            }}
          >
            Check out
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
