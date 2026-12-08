"use client";

import type { DashboardKpis } from "@/lib/dto/dashboard";
import type { RoomStatus } from "@/lib/types";
import { STATUS_META } from "@/components/dashboard/status-meta";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

type KpiCardsProps = {
  kpis: DashboardKpis;
  activeStatus: RoomStatus | "ALL";
  onStatusClick: (status: RoomStatus) => void;
};

type KpiDef = {
  key: keyof DashboardKpis;
  label: string;
  footer: (kpis: DashboardKpis) => string;
  format: (kpis: DashboardKpis) => string;
  filterStatus?: RoomStatus;
  showProgress?: boolean;
};

const KPI_DEFS: KpiDef[] = [
  {
    key: "totalRooms",
    label: "Total rooms",
    footer: (k) => `${k.totalRooms - k.maintenance} in service`,
    format: (k) => String(k.totalRooms),
  },
  {
    key: "available",
    label: "Available",
    footer: (k) => `of ${k.totalRooms} rooms`,
    format: (k) => String(k.available),
    filterStatus: "AVAILABLE",
  },
  {
    key: "occupied",
    label: "Occupied",
    footer: (k) => `of ${k.totalRooms - k.maintenance} in service`,
    format: (k) => String(k.occupied),
    filterStatus: "OCCUPIED",
  },
  {
    key: "dueOut",
    label: "Due out today",
    footer: () => "Expected to leave today",
    format: (k) => String(k.dueOut),
    filterStatus: "DUE_OUT",
  },
  {
    key: "maintenance",
    label: "Maintenance",
    footer: () => "Out of service",
    format: (k) => String(k.maintenance),
    filterStatus: "MAINTENANCE",
  },
  {
    key: "occupancyPct",
    label: "Occupancy",
    footer: (k) => `${k.occupied + k.dueOut} of ${k.totalRooms - k.maintenance} in service`,
    format: (k) => `${k.occupancyPct.toFixed(1)}%`,
    showProgress: true,
  },
  {
    key: "guestsInHouse",
    label: "Guests in-house",
    footer: () => "Across active stays",
    format: (k) => String(k.guestsInHouse),
  },
];

export function KpiCards({ kpis, activeStatus, onStatusClick }: KpiCardsProps) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-7">
      {KPI_DEFS.map((def) => {
        const clickable = Boolean(def.filterStatus);
        const pressed = def.filterStatus ? activeStatus === def.filterStatus : false;
        const statusMeta = def.filterStatus ? STATUS_META[def.filterStatus] : null;

        return (
          <Card
            key={def.key}
            size="sm"
            data-testid={`kpi-${def.key}`}
            className={cn(
              clickable && "cursor-pointer transition-colors",
              pressed && "ring-ring ring-2",
            )}
            role={clickable ? "button" : undefined}
            tabIndex={clickable ? 0 : undefined}
            aria-pressed={clickable ? pressed : undefined}
            onClick={
              clickable && def.filterStatus ? () => onStatusClick(def.filterStatus!) : undefined
            }
            onKeyDown={
              clickable && def.filterStatus
                ? (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onStatusClick(def.filterStatus!);
                    }
                  }
                : undefined
            }
          >
            <CardHeader>
              <CardDescription>{def.label}</CardDescription>
              <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
                <span data-testid={`kpi-${def.key}-value`}>{def.format(kpis)}</span>
              </CardTitle>
              {statusMeta ? (
                <CardAction>
                  <span
                    className={cn("inline-block size-2 rounded-full", statusMeta.dotClass)}
                    aria-hidden
                  />
                </CardAction>
              ) : def.key === "occupancyPct" ? (
                <CardAction>
                  <Badge variant="outline">Live</Badge>
                </CardAction>
              ) : null}
            </CardHeader>
            <CardFooter className="flex-col items-start gap-2 text-sm">
              {def.showProgress ? (
                <Progress
                  value={Math.min(100, kpis.occupancyPct)}
                  className="w-full"
                  aria-label="Occupancy percentage"
                />
              ) : null}
              <p className="text-muted-foreground">{def.footer(kpis)}</p>
            </CardFooter>
          </Card>
        );
      })}
    </div>
  );
}
