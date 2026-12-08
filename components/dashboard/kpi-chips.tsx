"use client";

import type { DashboardKpis } from "@/lib/dto/dashboard";
import type { RoomStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

type KpiChipsProps = {
  kpis: DashboardKpis;
  activeStatus: RoomStatus | "ALL";
  onStatusClick: (status: RoomStatus) => void;
};

const CHIPS: {
  key: keyof DashboardKpis;
  label: string;
  status?: RoomStatus;
  format: (kpis: DashboardKpis) => string;
}[] = [
  { key: "available", label: "Free", status: "AVAILABLE", format: (k) => String(k.available) },
  { key: "occupied", label: "Occupied", status: "OCCUPIED", format: (k) => String(k.occupied) },
  { key: "dueOut", label: "Due out", status: "DUE_OUT", format: (k) => String(k.dueOut) },
  {
    key: "maintenance",
    label: "Repair",
    status: "MAINTENANCE",
    format: (k) => String(k.maintenance),
  },
  {
    key: "occupancyPct",
    label: "Occupancy",
    format: (k) => `${k.occupancyPct.toFixed(1)}%`,
  },
];

export function KpiChips({ kpis, activeStatus, onStatusClick }: KpiChipsProps) {
  return (
    <div data-testid="kpi-chips" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {CHIPS.map((chip) => {
        const pressed = chip.status ? activeStatus === chip.status : false;
        return (
          <button
            key={chip.key}
            type="button"
            data-testid={`kpi-${chip.key}`}
            aria-pressed={chip.status ? pressed : undefined}
            className={cn(
              "inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-medium",
              pressed ? "border-foreground bg-muted" : "border-border bg-card",
            )}
            onClick={() => {
              if (chip.status) onStatusClick(chip.status);
            }}
          >
            <span>{chip.label}</span>
            <span data-testid={`kpi-${chip.key}-value`} className="tabular-nums">
              {chip.format(kpis)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
