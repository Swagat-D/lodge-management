"use client";

import { useMemo, useState } from "react";
import type { RoomBreakdown } from "@/lib/dto/reports";
import { ListCard } from "@/components/shell/list-card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

type SortKey = "roomNumber" | "nights" | "utilisationPct";

type RoomUtilisationTableProps = {
  rooms: RoomBreakdown[];
};

export function RoomUtilisationTable({ rooms }: RoomUtilisationTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("utilisationPct");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [showAll, setShowAll] = useState(false);

  const sorted = useMemo(() => {
    const copy = [...rooms];
    copy.sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];
      if (typeof av === "string" && typeof bv === "string") {
        const cmp = av.localeCompare(bv, undefined, { numeric: true });
        return sortDir === "asc" ? cmp : -cmp;
      }
      const cmp = Number(av) - Number(bv);
      return sortDir === "asc" ? cmp : -cmp;
    });
    return copy;
  }, [rooms, sortKey, sortDir]);

  const visible = showAll ? sorted : sorted.slice(0, 10);

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(key === "roomNumber" ? "asc" : "desc");
    }
  }

  return (
    <div className="bg-card rounded-xl border" data-testid="room-utilisation">
      <div className="px-4 pt-4 md:px-5">
        <h2 className="text-sm font-medium">By room</h2>
        <p className="text-muted-foreground text-xs">Utilisation over the selected range</p>
      </div>

      <div className="mt-3 space-y-2 px-4 pb-4 md:hidden">
        {visible.map((room) => (
          <ListCard
            key={room.roomId}
            title={`Room ${room.roomNumber}`}
            subtitle={room.floorName}
            meta={`${room.nights} nights`}
            data-testid={`room-util-${room.roomNumber}`}
          >
            <div className="bg-border mt-2 h-1.5 w-full overflow-hidden rounded-full">
              <div
                className="bg-brand h-full rounded-full"
                style={{ width: `${Math.min(100, room.utilisationPct)}%` }}
              />
            </div>
            <p className="text-muted-foreground mt-1 text-xs tabular-nums">
              {room.utilisationPct.toFixed(1)}%
            </p>
          </ListCard>
        ))}
      </div>

      <div className="hidden min-w-0 md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <SortButton
                  label="Room"
                  active={sortKey === "roomNumber"}
                  dir={sortDir}
                  onClick={() => toggleSort("roomNumber")}
                />
              </TableHead>
              <TableHead>Floor</TableHead>
              <TableHead>
                <SortButton
                  label="Nights"
                  active={sortKey === "nights"}
                  dir={sortDir}
                  onClick={() => toggleSort("nights")}
                />
              </TableHead>
              <TableHead>
                <SortButton
                  label="Utilisation"
                  active={sortKey === "utilisationPct"}
                  dir={sortDir}
                  onClick={() => toggleSort("utilisationPct")}
                />
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((room) => (
              <TableRow key={room.roomId} data-testid={`room-util-${room.roomNumber}`}>
                <TableCell className="font-medium">{room.roomNumber}</TableCell>
                <TableCell className="text-muted-foreground">{room.floorName}</TableCell>
                <TableCell className="tabular-nums">{room.nights}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <div className="bg-border h-1.5 w-24 overflow-hidden rounded-full">
                      <div
                        className="bg-brand h-full rounded-full"
                        style={{ width: `${Math.min(100, room.utilisationPct)}%` }}
                      />
                    </div>
                    <span className="text-sm tabular-nums">{room.utilisationPct.toFixed(1)}%</span>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {rooms.length > 10 ? (
        <div className="border-t px-4 py-3 md:px-5">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-brand"
            onClick={() => setShowAll((v) => !v)}
          >
            {showAll ? "Show top 10" : "Show all"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function SortButton({
  label,
  active,
  dir,
  onClick,
}: {
  label: string;
  active: boolean;
  dir: "asc" | "desc";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "hover:text-foreground inline-flex items-center gap-1",
        active ? "text-foreground" : "text-muted-foreground",
      )}
    >
      {label}
      {active ? <span className="text-[10px]">{dir === "asc" ? "↑" : "↓"}</span> : null}
    </button>
  );
}
