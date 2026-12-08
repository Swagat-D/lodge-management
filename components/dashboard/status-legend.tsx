"use client";

import type { DashboardKpis } from "@/lib/dto/dashboard";
import { ROOM_STATUSES, type RoomStatus } from "@/lib/types";
import { STATUS_META } from "@/components/dashboard/status-meta";
import { cn } from "@/lib/utils";

type StatusLegendProps = {
  kpis: DashboardKpis;
  className?: string;
};

const COUNT_KEY: Record<RoomStatus, keyof DashboardKpis> = {
  AVAILABLE: "available",
  OCCUPIED: "occupied",
  DUE_OUT: "dueOut",
  MAINTENANCE: "maintenance",
};

export function StatusLegend({ kpis, className }: StatusLegendProps) {
  return (
    <ul
      data-testid="status-legend"
      className={cn("flex flex-wrap items-center gap-x-4 gap-y-2", className)}
    >
      {ROOM_STATUSES.map((status) => {
        const meta = STATUS_META[status];
        const count = kpis[COUNT_KEY[status]];
        return (
          <li key={status} className="text-muted-foreground flex items-center gap-1.5 text-sm">
            <span className={cn("size-2 shrink-0 rounded-full", meta.dotClass)} aria-hidden />
            <span>
              {meta.label} <span className="text-foreground font-medium tabular-nums">{count}</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
