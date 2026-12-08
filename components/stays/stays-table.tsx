"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { DotsThree } from "@phosphor-icons/react";
import type { StayListItem } from "@/lib/dto/stays";
import { formatDateTime, formatShortDate } from "@/lib/utils/dates";
import { ListCard } from "@/components/shell/list-card";
import { StayStatusBadge } from "@/components/stays/stay-status-badge";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

type StaysTableProps = {
  items: StayListItem[];
  timezone: string;
  tab: "active" | "past";
};

export function StaysTable({ items, timezone, tab }: StaysTableProps) {
  const router = useRouter();

  return (
    <>
      <div
        className="bg-card hidden overflow-hidden rounded-xl border md:block"
        data-testid="stays-table"
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Room</TableHead>
              <TableHead>Guest</TableHead>
              <TableHead>Check-in</TableHead>
              <TableHead>{tab === "active" ? "Expected out" : "Checked out"}</TableHead>
              <TableHead>Nights</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((stay) => (
              <TableRow key={stay.id} data-testid={`stay-row-${stay.id}`}>
                <TableCell>
                  <Link
                    href={`/rooms/${stay.roomId}`}
                    className="font-display hover:text-brand text-base font-semibold tabular-nums"
                    data-testid={`stay-room-link-${stay.roomNumber}`}
                  >
                    {stay.roomNumber}
                  </Link>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{stay.primaryGuestName}</span>
                    {stay.guestCount > 1 ? (
                      <Badge variant="secondary" className="tabular-nums">
                        +{stay.guestCount - 1}
                      </Badge>
                    ) : null}
                  </div>
                  <a
                    href={`tel:${stay.primaryGuestPhone}`}
                    className="text-muted-foreground hover:text-foreground text-xs tabular-nums"
                  >
                    {stay.primaryGuestPhone}
                  </a>
                </TableCell>
                <TableCell className="text-muted-foreground tabular-nums">
                  {formatDateTime(stay.checkInAt, timezone)}
                </TableCell>
                <TableCell className="tabular-nums">
                  {tab === "active"
                    ? formatDateTime(stay.expectedCheckOutAt, timezone)
                    : stay.checkOutAt
                      ? formatDateTime(stay.checkOutAt, timezone)
                      : formatDateTime(stay.expectedCheckOutAt, timezone)}
                </TableCell>
                <TableCell className="tabular-nums">{stay.nights}</TableCell>
                <TableCell>
                  <StayStatusBadge status={stay.status} />
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }))}
                      aria-label="Stay actions"
                    >
                      <DotsThree className="size-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        data-testid={`stay-view-room-${stay.roomNumber}`}
                        onClick={() => router.push(`/rooms/${stay.roomId}`)}
                      >
                        View room
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="space-y-2 md:hidden" data-testid="stays-card-list">
        {items.map((stay) => (
          <ListCard
            key={stay.id}
            href={`/rooms/${stay.roomId}`}
            title={stay.primaryGuestName}
            leading={
              <span className="bg-paper font-display flex size-11 items-center justify-center rounded-lg border text-base font-semibold tabular-nums">
                {stay.roomNumber}
              </span>
            }
            meta={<StayStatusBadge status={stay.status} />}
            subtitle={`${stay.guestCount} ${stay.guestCount === 1 ? "guest" : "guests"} · out ${formatShortDate(
              stay.checkOutAt ?? stay.expectedCheckOutAt,
              timezone,
            )}`}
            data-testid={`stay-card-${stay.roomNumber}`}
          />
        ))}
      </div>
    </>
  );
}
