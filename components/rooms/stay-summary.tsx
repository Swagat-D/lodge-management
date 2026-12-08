"use client";

import type { ActiveStayView } from "@/lib/dto/stays";
import { formatDateTime, formatDate } from "@/lib/utils/dates";
import { nightsBetween } from "@/components/rooms/stay-helpers";

type StaySummaryProps = {
  stay: ActiveStayView;
  timezone: string;
};

export function StaySummary({ stay, timezone }: StaySummaryProps) {
  const totalNights = nightsBetween(stay.checkInAt, stay.expectedCheckOutAt, timezone);
  const nightsSoFar = nightsBetween(stay.checkInAt, new Date().toISOString(), timezone);

  return (
    <div className="bg-muted/40 space-y-2 rounded-xl border p-4 text-sm">
      <div className="flex flex-wrap justify-between gap-2">
        <div>
          <p className="text-muted-foreground text-xs">Checked in</p>
          <p className="font-medium">{formatDateTime(stay.checkInAt, timezone)}</p>
        </div>
        <div className="text-right">
          <p className="text-muted-foreground text-xs">Expected check-out</p>
          <p className="font-medium">{formatDateTime(stay.expectedCheckOutAt, timezone)}</p>
        </div>
      </div>
      <p className="text-muted-foreground">
        {nightsSoFar} of {totalNights} {totalNights === 1 ? "night" : "nights"}
        <span className="sr-only">
          , expected out {formatDate(stay.expectedCheckOutAt, timezone)}
        </span>
      </p>
      {stay.purpose ? (
        <p>
          <span className="text-muted-foreground">Purpose: </span>
          {stay.purpose}
        </p>
      ) : null}
      {stay.notes ? (
        <p>
          <span className="text-muted-foreground">Notes: </span>
          {stay.notes}
        </p>
      ) : null}
    </div>
  );
}
