"use client";

import { useState, useTransition } from "react";
import { listRoomHistoryAction } from "@/lib/actions/stays";
import type { StayTimelineItem } from "@/lib/dto/stays";
import { formatDateTime } from "@/lib/utils/dates";
import { StayStatusBadge } from "@/components/stays/stay-status-badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

type StayTimelineProps = {
  roomId: string;
  timezone: string;
  initial: StayTimelineItem[];
  total: number;
  pageSize: number;
};

export function StayTimeline({ roomId, timezone, initial, total, pageSize }: StayTimelineProps) {
  const [items, setItems] = useState(initial);
  const [page, setPage] = useState(1);
  const [pending, startTransition] = useTransition();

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
    <div className="space-y-4" data-testid="stay-timeline">
      <h2 className="text-base font-semibold tracking-tight">Occupancy history</h2>
      {items.length === 0 ? (
        <p className="text-muted-foreground text-sm">No stays recorded for this room yet.</p>
      ) : (
        <ol className="border-border relative space-y-4 border-l pl-4">
          {items.map((item) => (
            <li key={item.id} className="relative" data-testid={`timeline-item-${item.id}`}>
              <span className="bg-foreground absolute top-1.5 -left-[1.3rem] size-2.5 rounded-full" />
              <div className="space-y-1 rounded-xl border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">{item.primaryGuestName}</p>
                  <StayStatusBadge
                    status={
                      item.status === "ACTIVE"
                        ? "ACTIVE"
                        : item.status === "CANCELLED"
                          ? "CANCELLED"
                          : "CHECKED_OUT"
                    }
                  />
                </div>
                <p className="text-muted-foreground text-sm tabular-nums">
                  {formatDateTime(item.checkInAt, timezone)}
                  {" → "}
                  {item.checkOutAt
                    ? formatDateTime(item.checkOutAt, timezone)
                    : formatDateTime(item.expectedCheckOutAt, timezone)}
                </p>
                <p className="text-muted-foreground text-xs">
                  {item.guestCount} {item.guestCount === 1 ? "guest" : "guests"}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
      {items.length < total ? (
        <Button
          type="button"
          variant="outline"
          className="min-h-11 w-full"
          data-testid="timeline-load-more"
          disabled={pending}
          onClick={loadMore}
        >
          Load more
        </Button>
      ) : null}
      <p className="text-muted-foreground text-xs tabular-nums">
        Showing {items.length} of {total}
        {pageSize ? ` · ${pageSize} per page` : ""}
      </p>
    </div>
  );
}
