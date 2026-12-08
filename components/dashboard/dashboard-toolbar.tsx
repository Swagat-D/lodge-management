"use client";

import { List, MagnifyingGlass, SquaresFour } from "@phosphor-icons/react";
import type { DashboardFloor } from "@/lib/dto/dashboard";
import type { AdminRoomView, RestrictedRoomView } from "@/lib/dto/rooms";
import { ROOM_STATUSES, type RoomStatus } from "@/lib/types";
import { STATUS_META } from "@/components/dashboard/status-meta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

export type DashboardViewMode = "grid" | "list";

type DashboardToolbarProps = {
  mode: "full" | "restricted";
  q: string;
  status: RoomStatus | "ALL";
  floorId: string;
  view: DashboardViewMode;
  floors: DashboardFloor<AdminRoomView | RestrictedRoomView>[];
  counts: Record<RoomStatus | "ALL", number>;
  onQueryChange: (q: string) => void;
  onStatusChange: (status: RoomStatus | "ALL") => void;
  onFloorChange: (floorId: string) => void;
  onViewChange: (view: DashboardViewMode) => void;
};

export function DashboardToolbar({
  mode,
  q,
  status,
  floorId,
  view,
  floors,
  counts,
  onQueryChange,
  onStatusChange,
  onFloorChange,
  onViewChange,
}: DashboardToolbarProps) {
  return (
    <div
      data-testid="dashboard-toolbar"
      className="bg-background sticky top-0 z-10 -mx-4 border-b px-4 py-3 md:top-(--header-height) lg:-mx-6 lg:px-6"
    >
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-4">
        <div className="relative min-w-0 flex-1">
          <MagnifyingGlass
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
            weight="regular"
            aria-hidden
          />
          <Input
            data-testid="dashboard-search"
            value={q}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder={mode === "full" ? "Search room or guest…" : "Search room…"}
            aria-label={mode === "full" ? "Search room or guest" : "Search room"}
            className="h-11 pl-9 md:h-9"
          />
        </div>

        <ToggleGroup
          value={status === "ALL" ? ["ALL"] : [status]}
          onValueChange={(next) => {
            const value = next[0] as RoomStatus | "ALL" | undefined;
            if (!value) {
              onStatusChange("ALL");
              return;
            }
            onStatusChange(value);
          }}
          variant="outline"
          size="lg"
          className="flex max-w-full flex-wrap"
          aria-label="Filter by status"
        >
          <ToggleGroupItem
            value="ALL"
            data-testid="status-filter-ALL"
            className="h-11 px-2.5 md:h-8"
          >
            All <span className="tabular-nums opacity-80">{counts.ALL}</span>
          </ToggleGroupItem>
          {ROOM_STATUSES.map((item) => (
            <ToggleGroupItem
              key={item}
              value={item}
              data-testid={`status-filter-${item}`}
              className="h-11 px-2.5 md:h-8"
            >
              {STATUS_META[item].label}{" "}
              <span className="tabular-nums opacity-80">{counts[item]}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={floorId || "all"}
            onValueChange={(value) => onFloorChange(!value || value === "all" ? "" : value)}
          >
            <SelectTrigger className="h-11 w-[160px] md:h-9" aria-label="Filter by floor">
              <SelectValue placeholder="All floors" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All floors</SelectItem>
              {floors.map((floor) => (
                <SelectItem key={floor.id} value={floor.id}>
                  {floor.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex items-center gap-1 rounded-lg border p-0.5">
            <Button
              type="button"
              variant={view === "grid" ? "secondary" : "ghost"}
              size="icon"
              className={cn("size-11 md:size-8")}
              data-testid="view-grid"
              aria-label="Grid view"
              aria-pressed={view === "grid"}
              onClick={() => onViewChange("grid")}
            >
              <SquaresFour className="size-4" weight="regular" />
            </Button>
            <Button
              type="button"
              variant={view === "list" ? "secondary" : "ghost"}
              size="icon"
              className={cn("size-11 md:size-8")}
              data-testid="view-list"
              aria-label="List view"
              aria-pressed={view === "list"}
              onClick={() => onViewChange("list")}
            >
              <List className="size-4" weight="regular" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
