"use client";

import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateStayAction } from "@/lib/actions/stays";
import type { ActiveStayView } from "@/lib/dto/stays";
import { useAction } from "@/hooks/use-action";
import { combineDateAndCheckoutTime, toDateInputValue } from "@/components/rooms/stay-helpers";
import { ResponsiveDialog } from "@/components/shell/responsive-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type ExtendStayDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  stay: ActiveStayView;
  timezone: string;
  checkoutTime: string;
};

export function ExtendStayDialog(props: ExtendStayDialogProps) {
  return (
    <ExtendStayDialogInner
      key={props.open ? `${props.stay.id}:${props.stay.expectedCheckOutAt}` : "closed"}
      {...props}
    />
  );
}

function ExtendStayDialogInner({
  open,
  onOpenChange,
  stay,
  timezone,
  checkoutTime,
}: ExtendStayDialogProps) {
  const router = useRouter();
  const [date, setDate] = useState(() => toDateInputValue(stay.expectedCheckOutAt, timezone));

  const { run, isPending } = useAction(updateStayAction, {
    successMessage: "Stay extended",
    onSuccess: () => {
      onOpenChange(false);
      router.refresh();
    },
  });

  function bump(nights: number) {
    const current = new TZDate(`${date}T00:00:00`, timezone);
    current.setDate(current.getDate() + nights);
    setDate(format(current, "yyyy-MM-dd"));
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Extend stay"
      footer={
        <Button
          type="button"
          data-testid="extend-submit"
          disabled={isPending}
          className="w-full md:w-auto"
          onClick={() =>
            void run({
              stayId: stay.id,
              expectedCheckOutAt: combineDateAndCheckoutTime(date, checkoutTime, timezone),
            })
          }
        >
          Save new check-out
        </Button>
      }
    >
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => bump(1)}
          >
            +1 night
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11"
            onClick={() => bump(2)}
          >
            +2 nights
          </Button>
        </div>
        <div className="space-y-2">
          <Label htmlFor="extend-date">Expected check-out</Label>
          <Input
            id="extend-date"
            type="date"
            className="h-11 text-base md:text-sm"
            value={date}
            onChange={(event) => setDate(event.target.value)}
          />
        </div>
      </div>
    </ResponsiveDialog>
  );
}
