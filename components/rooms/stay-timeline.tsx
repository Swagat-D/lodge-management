"use client";

import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { listRoomHistoryAction } from "@/lib/actions/stays";
import type { StayTimelineItem } from "@/lib/dto/stays";
import { nightsBetween } from "@/components/rooms/stay-helpers";
import { Button } from "@/components/ui/button";

type StayTimelineProps = {
  roomId: string;
  timezone: string;
  initial: StayTimelineItem[];
  total: number;
  pageSize: number;
};

function range(item: StayTimelineItem, timezone: string) {
  const end = item.checkOutAt ?? item.expectedCheckOutAt;
  const from = new TZDate(new Date(item.checkInAt), timezone);
  const to = new TZDate(new Date(end), timezone);
  const nights = Math.max(1, nightsBetween(item.checkInAt, end, timezone));
  const sameYear = from.getFullYear() === to.getFullYear();
  return `${format(from, sameYear ? "EEE d MMM" : "EEE d MMM yyyy")} → ${format(
    to,
    sameYear ? "EEE d MMM" : "EEE d MMM yyyy",
  )} · ${nights} ${nights === 1 ? "night" : "nights"}`;
}

/** Past stays in one room, newest first. The current stay lives in the panel, not here. */
export function StayTimeline({ roomId, timezone, initial, total, pageSize }: StayTimelineProps) {
  const [items, setItems] = useState(initial);
  const [page, setPage] = useState(1);
  const [pending, startTransition] = useTransition();

  const past = items.filter((item) => item.status !== "ACTIVE");
  const activeCount = items.length - past.length;
  const pastTotal = Math.max(0, total - activeCount);

  function loadMore() {
    const nextPage = page + 1;
    startTransition(async () => {
      const result = await listRoomHistoryAction({ roomId, page: nextPage });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setItems((current) => [...current, ...result.data.timeline]);
      setPage(nextPage);
    });
  }

  return (
    <section className="space-y-2" data-testid="stay-timeline" aria-labelledby="past-stays-title">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="past-stays-title" className="text-muted-foreground text-sm font-medium">
          Past stays in this room
        </h2>
        <span className="text-muted-foreground text-sm tabular-nums">{pastTotal}</span>
      </div>
      {past.length === 0 ? (
        <p className="text-muted-foreground bg-card rounded-xl border border-dashed px-4 py-5 text-sm">
          No past stays recorded for this room yet.
        </p>
      ) : (
        <ol className="bg-card divide-border divide-y overflow-hidden rounded-xl border">
          {past.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 px-4 py-3"
              data-testid={`timeline-item-${item.id}`}
            >
              <div className="min-w-0 flex-1">
                <p className="text-foreground/90 truncate font-medium">{item.primaryGuestName}</p>
                <p className="text-muted-foreground text-sm tabular-nums">
                  {range(item, timezone)}
                </p>
              </div>
              <span className="text-muted-foreground shrink-0 text-sm">
                {item.status === "CANCELLED"
                  ? "Cancelled"
                  : `${item.guestCount} ${item.guestCount === 1 ? "guest" : "guests"}`}
              </span>
            </li>
          ))}
        </ol>
      )}
      {items.length < total ? (
        <Button
          type="button"
          variant="ghost"
          className="text-brand min-h-11 w-full"
          data-testid="timeline-load-more"
          disabled={pending}
          onClick={loadMore}
        >
          Show older stays
        </Button>
      ) : null}
      <p className="sr-only">
        Showing {past.length} of {pastTotal}
        {pageSize ? `, ${pageSize} per page` : ""}
      </p>
    </section>
  );
}
