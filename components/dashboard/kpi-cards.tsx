"use client";

import type { ReactNode } from "react";
import type { DashboardKpis } from "@/lib/dto/dashboard";
import type { RoomStatus } from "@/lib/types";
import { STATUS_META } from "@/components/dashboard/status-meta";
import { cn } from "@/lib/utils";

type KpiCardsProps = {
  kpis: DashboardKpis;
  activeStatus: RoomStatus | "ALL";
  onStatusClick: (status: RoomStatus) => void;
};

type Cell = {
  key: keyof DashboardKpis;
  label: string;
  value: (k: DashboardKpis) => string;
  foot: (k: DashboardKpis) => ReactNode;
  filterStatus?: RoomStatus;
  valueClass?: string;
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

const CELLS: Cell[] = [
  {
    key: "available",
    label: "Available",
    value: (k) => String(k.available),
    foot: (k) => (
      <>
        of <Figure id="totalRooms">{k.totalRooms}</Figure> rooms
      </>
    ),
    filterStatus: "AVAILABLE",
  },
  {
    key: "occupied",
    label: "Occupied",
    value: (k) => String(k.occupied),
    foot: (k) => (
      <>
        <Figure id="guestsInHouse">{k.guestsInHouse}</Figure>{" "}
        {k.guestsInHouse === 1 ? "guest" : "guests"} in-house
      </>
    ),
    filterStatus: "OCCUPIED",
  },
  {
    key: "dueOut",
    label: "Due out today",
    value: (k) => String(k.dueOut),
    foot: (k) => (k.dueOut === 0 ? "No departures left" : "Leaving by checkout time"),
    filterStatus: "DUE_OUT",
    valueClass: "text-status-due",
  },
  {
    key: "occupancyPct",
    label: "Occupancy",
    value: (k) => `${k.occupancyPct.toFixed(1)}%`,
    foot: (k) => (
      <span
        role="meter"
        aria-label="Occupancy"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(k.occupancyPct)}
        className="bg-border mt-1.5 block h-1 w-full overflow-hidden rounded-full"
      >
        <span
          className="bg-brand block h-full rounded-full transition-[width] duration-500"
          style={{ width: `${Math.min(100, k.occupancyPct)}%` }}
        />
      </span>
    ),
  },
  {
    key: "maintenance",
    label: "Maintenance",
    value: (k) => String(k.maintenance),
    foot: (k) => `${k.totalRooms - k.maintenance} rooms in service`,
    filterStatus: "MAINTENANCE",
  },
];

export function KpiCards({ kpis, activeStatus, onStatusClick }: KpiCardsProps) {
  return (
    <div
      data-testid="kpi-strip"
      className="border-border bg-paper grid grid-cols-5 overflow-hidden rounded-xl border"
    >
      {CELLS.map((cell, index) => {
        const pressed = cell.filterStatus ? activeStatus === cell.filterStatus : false;
        const dot = cell.filterStatus ? STATUS_META[cell.filterStatus].dotClass : null;
        const body = (
          <>
            <span className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
              {dot ? <span className={cn("size-1.5 rounded-full", dot)} aria-hidden /> : null}
              {cell.label}
            </span>
            <span
              data-testid={`kpi-${cell.key}-value`}
              className={cn(
                "font-display mt-1 text-[1.75rem] leading-none font-semibold tracking-tight",
                cell.valueClass,
              )}
            >
              {cell.value(kpis)}
            </span>
            <span className="text-muted-foreground mt-1.5 block w-full text-xs">
              {cell.foot(kpis)}
            </span>
          </>
        );
        const cellClass = cn(
          "relative flex min-w-0 flex-col items-start px-4 py-3 text-left",
          index > 0 && "border-border border-l",
        );

        if (!cell.filterStatus) {
          return (
            <div key={cell.key} data-testid={`kpi-${cell.key}`} className={cellClass}>
              {body}
            </div>
          );
        }
        const status = cell.filterStatus;
        return (
          <button
            key={cell.key}
            type="button"
            data-testid={`kpi-${cell.key}`}
            aria-pressed={pressed}
            onClick={() => onStatusClick(status)}
            className={cn(
              cellClass,
              "hover:bg-card transition-colors",
              "focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none focus-visible:ring-inset",
              pressed && "bg-card shadow-[inset_0_-2px_0_var(--brand)]",
            )}
          >
            {body}
          </button>
        );
      })}
    </div>
  );
}
