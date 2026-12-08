"use client";

import type { ActiveStayView } from "@/lib/dto/stays";
import { formatDateTime, formatDate } from "@/lib/utils/dates";
import { stayProgress } from "@/components/dashboard/room-card";

type StaySummaryProps = {
  stay: ActiveStayView;
  timezone: string;
};

export function StaySummary({ stay, timezone }: StaySummaryProps) {
  const { night, nights, fraction } = stayProgress(
    stay.checkInAt,
    stay.expectedCheckOutAt,
    new Date().toISOString(),
    timezone,
  );

  return (
    <div className="bg-paper space-y-3 rounded-xl border p-4 text-sm">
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
      <div>
        <span className="bg-border block h-1 overflow-hidden rounded-full" aria-hidden>
          <span
            className="bg-brand block h-full rounded-full"
            style={{ width: `${Math.round(fraction * 100)}%` }}
          />
        </span>
        <p className="text-muted-foreground mt-1.5 text-xs">
          Night {night} of {nights}
          <span className="sr-only">
            , expected out {formatDate(stay.expectedCheckOutAt, timezone)}
          </span>
        </p>
      </div>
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
