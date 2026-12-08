"use client";

import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { useNow } from "@/hooks/use-now";

type LiveClockProps = {
  timezone: string;
  className?: string;
};

export function LiveClock({ timezone, className }: LiveClockProps) {
  const nowMs = useNow(1000);
  const label =
    nowMs > 0 ? format(new TZDate(new Date(nowMs), timezone), "EEE, d MMM · h:mm:ss a") : "—";

  return (
    <time
      dateTime={nowMs > 0 ? new Date(nowMs).toISOString() : undefined}
      className={className}
      data-testid="live-clock"
    >
      {label}
    </time>
  );
}
