"use client";

import type { ReactNode } from "react";
import type { DashboardKpis } from "@/lib/dto/dashboard";
import type { RoomStatus } from "@/lib/types";
import { STATUS_META } from "@/components/dashboard/status-meta";
import { cn } from "@/lib/utils";

type MobileKpiCardProps = {
  kpis: DashboardKpis;
  activeStatus: RoomStatus | "ALL";
  onStatusClick: (status: RoomStatus) => void;
};

function Figure({ id, children }: { id: keyof DashboardKpis; children: ReactNode }) {
  return (
    <span data-testid={`kpi-${id}`}>
      <span data-testid={`kpi-${id}-value`} className="text-foreground font-medium tabular-nums">
        {children}
      </span>
    </span>
  );
}

const CELLS: {
  key: keyof DashboardKpis;
  label: string;
  status: RoomStatus;
  foot: (k: DashboardKpis) => ReactNode;
  valueClass?: string;
}[] = [
  {
    key: "available",
    label: "Available",
    status: "AVAILABLE",
    foot: (k) => (
      <>
        of <Figure id="totalRooms">{k.totalRooms}</Figure> rooms
      </>
    ),
  },
  {
    key: "occupied",
    label: "Occupied",
    status: "OCCUPIED",
    foot: (k) => (
      <>
        <Figure id="guestsInHouse">{k.guestsInHouse}</Figure>{" "}
        {k.guestsInHouse === 1 ? "guest" : "guests"} in-house
      </>
    ),
  },
  {
    key: "dueOut",
    label: "Due out today",
    status: "DUE_OUT",
    foot: () => "by checkout time",
    valueClass: "text-status-due",
  },
  {
    key: "maintenance",
    label: "Maintenance",
    status: "MAINTENANCE",
    foot: (k) => (
      <>
        <span className="text-foreground font-medium tabular-nums">
          {k.totalRooms - k.maintenance}
        </span>{" "}
        in service
      </>
    ),
  },
];

/** App-mode version of the desktop KPI strip: same five figures, two columns, tappable filters. */
export function MobileKpiCard({ kpis, activeStatus, onStatusClick }: MobileKpiCardProps) {
  const pct = Math.max(0, Math.min(100, kpis.occupancyPct));
  return (
    <div
      data-testid="kpi-chips"
      className="border-border bg-card grid grid-cols-2 overflow-hidden rounded-xl border"
    >
      {CELLS.map((cell, index) => {
        const pressed = activeStatus === cell.status;
        return (
          <button
            key={cell.key}
            type="button"
            data-testid={`kpi-${cell.key}`}
            aria-pressed={pressed}
            className={cn(
              "border-border active:bg-paper flex flex-col items-start border-b px-3.5 py-2.5 text-left transition-colors",
              index % 2 === 0 && "border-r",
              pressed && "bg-paper shadow-[inset_0_-2px_0_var(--brand)]",
            )}
            onClick={() => onStatusClick(cell.status)}
          >
            <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
              <span
                className={cn("size-1.5 rounded-full", STATUS_META[cell.status].dotClass)}
                aria-hidden
              />
              {cell.label}
            </span>
            <span
              data-testid={`kpi-${cell.key}-value`}
              className={cn(
                "font-display mt-0.5 text-2xl leading-tight font-semibold tracking-tight tabular-nums",
                cell.valueClass,
              )}
            >
              {kpis[cell.key]}
            </span>
            <span className="text-muted-foreground text-xs">{cell.foot(kpis)}</span>
          </button>
        );
      })}
      <div data-testid="kpi-occupancyPct" className="col-span-2 px-3.5 py-2.5">
        <div className="flex items-baseline justify-between">
          <span className="text-muted-foreground text-xs font-medium">Occupancy</span>
          <span
            data-testid="kpi-occupancyPct-value"
            className="font-display text-lg font-semibold tabular-nums"
          >
            {kpis.occupancyPct}%
          </span>
        </div>
        <div className="bg-muted mt-1.5 h-1 w-full overflow-hidden rounded-full" aria-hidden>
          <div className="bg-brand h-full rounded-full" style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}
