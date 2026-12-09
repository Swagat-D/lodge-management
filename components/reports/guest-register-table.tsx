"use client";

import { usePathname, useRouter } from "next/navigation";
import type { GuestRegisterRow } from "@/lib/dto/reports";
import type { RangePreset } from "@/lib/reports/ranges";
import { maskIdNumber } from "@/lib/reports/mask-id";
import { formatDate, formatShortDate } from "@/lib/utils/dates";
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

type GuestRegisterTableProps = {
  items: GuestRegisterRow[];
  total: number;
  page: number;
  pageSize: number;
  timezone: string;
  preset: RangePreset;
  from: string;
  to: string;
};

function buildHref(
  pathname: string,
  opts: {
    preset: RangePreset;
    from: string;
    to: string;
    gpage?: number;
    gsize?: number;
  },
) {
  const params = new URLSearchParams();
  params.set("preset", opts.preset);
  if (opts.preset === "custom") {
    params.set("from", opts.from);
    params.set("to", opts.to);
  }
  if (opts.gpage && opts.gpage > 1) params.set("gpage", String(opts.gpage));
  if (opts.gsize && opts.gsize !== 25) params.set("gsize", String(opts.gsize));
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export function GuestRegisterTable({
  items,
  total,
  page,
  pageSize,
  timezone,
  preset,
  from,
  to,
}: GuestRegisterTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const hasMore = page * pageSize < total;

  function go(overrides: { gpage?: number; gsize?: number }) {
    router.push(
      buildHref(pathname, {
        preset,
        from,
        to,
        gpage: overrides.gpage ?? page,
        gsize: overrides.gsize ?? pageSize,
      }),
    );
  }

  return (
    <div className="bg-card max-w-full min-w-0 rounded-xl border" data-testid="guest-register">
      <div className="px-4 pt-4 md:px-5">
        <h2 className="text-sm font-medium">Guest register</h2>
        <p className="text-muted-foreground text-xs">
          One row per guest for stays overlapping this range
        </p>
      </div>

      <div className="mt-3 space-y-2 px-4 pb-4 md:hidden">
        {items.map((row, index) => (
          <ListCard
            key={`${row.stayId}-${row.idNumber}-${index}`}
            title={row.fullName}
            subtitle={`Room ${row.roomNumber} · ${maskIdNumber(row.idNumber)}`}
            meta={formatShortDate(row.checkInAt, timezone)}
            data-testid={`guest-register-row-${index}`}
          >
            <p className="text-muted-foreground mt-1 text-xs">
              {row.phone}
              {row.checkOutAt
                ? ` · out ${formatShortDate(row.checkOutAt, timezone)}`
                : " · in-house"}
            </p>
          </ListCard>
        ))}
        {hasMore ? (
          <Button
            type="button"
            variant="outline"
            className="min-h-11 w-full"
            data-testid="guest-register-load-more"
            onClick={() => go({ gpage: 1, gsize: Math.min(100, pageSize + 25) })}
          >
            Load more
          </Button>
        ) : null}
      </div>

      <div className="hidden min-w-0 md:block">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Room</TableHead>
              <TableHead>Guest</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>ID</TableHead>
              <TableHead>Check-in</TableHead>
              <TableHead>Check-out</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((row, index) => (
              <TableRow
                key={`${row.stayId}-${row.idNumber}-${index}`}
                data-testid={`guest-register-row-${index}`}
              >
                <TableCell className="font-medium">{row.roomNumber}</TableCell>
                <TableCell>{row.fullName}</TableCell>
                <TableCell className="tabular-nums">{row.phone}</TableCell>
                <TableCell className="font-mono text-xs">{maskIdNumber(row.idNumber)}</TableCell>
                <TableCell>{formatDate(row.checkInAt, timezone)}</TableCell>
                <TableCell>{row.checkOutAt ? formatDate(row.checkOutAt, timezone) : "—"}</TableCell>
                <TableCell className="text-muted-foreground text-xs">{row.status}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="flex items-center justify-between border-t px-4 py-3 md:px-5">
          <p className="text-muted-foreground text-sm tabular-nums">
            Showing {start}–{end} of {total}
          </p>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => go({ gpage: page - 1 })}
            >
              Previous
            </Button>
            <span className="text-muted-foreground self-center text-sm tabular-nums">
              {page} / {totalPages}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => go({ gpage: page + 1 })}
            >
              Next
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
