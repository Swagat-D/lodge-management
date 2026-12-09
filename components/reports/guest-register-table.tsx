"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MagnifyingGlass } from "@phosphor-icons/react";
import type { GuestRegisterRow } from "@/lib/dto/reports";
import type { RegisterStatus } from "@/lib/queries/reports";
import type { RangePreset } from "@/lib/reports/ranges";
import { maskIdNumber } from "@/lib/reports/mask-id";
import { formatShortDate } from "@/lib/utils/dates";
import { Button } from "@/components/ui/button";
import { GuestDetailsSheet } from "@/components/reports/guest-details-sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";

type GuestRegisterTableProps = {
  items: GuestRegisterRow[];
  total: number;
  page: number;
  pageSize: number;
  q: string;
  status: RegisterStatus;
  timezone: string;
  preset: RangePreset;
  from: string;
  to: string;
};

type Query = {
  preset: RangePreset;
  from: string;
  to: string;
  q: string;
  status: RegisterStatus;
  gpage?: number;
  gsize?: number;
};

const FILTERS: { value: RegisterStatus; label: string }[] = [
  { value: "all", label: "All" },
  { value: "in-house", label: "In-house" },
  { value: "checked-out", label: "Checked out" },
];

function buildHref(pathname: string, opts: Query) {
  const params = new URLSearchParams();
  params.set("preset", opts.preset);
  if (opts.preset === "custom") {
    params.set("from", opts.from);
    params.set("to", opts.to);
  }
  if (opts.q) params.set("q", opts.q);
  if (opts.status !== "all") params.set("gstatus", opts.status);
  if (opts.gpage && opts.gpage > 1) params.set("gpage", String(opts.gpage));
  if (opts.gsize && opts.gsize !== 25) params.set("gsize", String(opts.gsize));
  return `${pathname}?${params.toString()}`;
}

function idTypeLabel(idType: string): string {
  const words = idType.replaceAll("_", " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function statusLabel(status: string): string {
  if (status === "ACTIVE") return "In-house";
  if (status === "CHECKED_OUT") return "Checked out";
  return idTypeLabel(status);
}

function Status({ status }: { status: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap">
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full",
          status === "ACTIVE" ? "bg-status-occupied" : "bg-muted-foreground/40",
        )}
      />
      {statusLabel(status)}
    </span>
  );
}

function IdValue({ row }: { row: GuestRegisterRow }) {
  return (
    <>
      {idTypeLabel(row.idType)}{" "}
      <span className="font-mono text-[12px] tracking-tight">{maskIdNumber(row.idNumber)}</span>
    </>
  );
}

/** Every guest who stayed in the period: searchable, filterable, newest first. */
export function GuestRegisterTable({
  items,
  total,
  page,
  pageSize,
  q,
  status,
  timezone,
  preset,
  from,
  to,
}: GuestRegisterTableProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [search, setSearch] = useState(q);
  const [selected, setSelected] = useState<GuestRegisterRow | null>(null);
  const lastSent = useRef(q);
  const base = { preset, from, to, q, status };
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const hasMore = page * pageSize < total;

  useEffect(() => {
    const next = search.trim();
    if (next === lastSent.current) return;
    const timer = setTimeout(() => {
      lastSent.current = next;
      router.replace(buildHref(pathname, { ...base, q: next }), { scroll: false });
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only the typed text should trigger a search
  }, [search]);

  function go(overrides: { gpage?: number; gsize?: number }) {
    router.push(
      buildHref(pathname, {
        ...base,
        gpage: overrides.gpage ?? page,
        gsize: overrides.gsize ?? pageSize,
      }),
      { scroll: false },
    );
  }

  return (
    <div className="min-w-0" data-testid="guest-register">
      <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center md:px-5">
        <label className="relative block min-w-0 sm:w-80">
          <span className="sr-only">Search the guest register</span>
          <MagnifyingGlass
            aria-hidden
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone or room"
            data-testid="guest-register-search"
            className="border-input bg-background placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-ring/50 h-11 w-full rounded-lg border pr-3 pl-9 text-base outline-none focus-visible:ring-[3px] md:h-9 md:text-sm"
          />
        </label>
        <div className="flex gap-1.5" role="group" aria-label="Filter by status">
          {FILTERS.map((item) => {
            const active = status === item.value;
            return (
              <Link
                key={item.value}
                href={buildHref(pathname, { ...base, status: item.value })}
                scroll={false}
                aria-current={active ? "true" : undefined}
                data-testid={`register-filter-${item.value}`}
                className={cn(
                  "inline-flex h-11 shrink-0 items-center rounded-full border px-3.5 text-[13px] font-medium transition-colors md:h-8 md:px-3",
                  active
                    ? "bg-brand/10 text-brand border-transparent"
                    : "border-border text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>

      {items.length === 0 ? (
        <p className="text-muted-foreground border-t px-4 py-10 text-center text-sm md:px-5">
          {q || status !== "all"
            ? "No guests match this search."
            : "No guests stayed in this period."}
        </p>
      ) : (
        <>
          <ul className="divide-border divide-y border-t md:hidden">
            {items.map((row, index) => (
              <li key={`${row.stayId}-${row.idNumber}-${index}`}>
                <button
                  type="button"
                  onClick={() => setSelected(row)}
                  className="active:bg-muted/60 flex w-full items-start justify-between gap-3 px-4 py-3 text-left"
                  data-testid={`guest-register-row-${index}`}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm">
                      <span className="font-display font-semibold">{row.roomNumber}</span>
                      <span className="text-muted-foreground"> · </span>
                      {row.fullName}
                    </p>
                    <p className="text-muted-foreground mt-0.5 text-xs">
                      {formatShortDate(row.checkInAt, timezone)} →{" "}
                      {row.checkOutAt ? formatShortDate(row.checkOutAt, timezone) : "staying"}
                    </p>
                    <p className="text-muted-foreground truncate text-xs">
                      {row.phone} · <IdValue row={row} />
                    </p>
                  </div>
                  <Status status={row.status} />
                </button>
              </li>
            ))}
          </ul>

          <div className="hidden min-w-0 border-t md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-5">Check-in</TableHead>
                  <TableHead>Check-out</TableHead>
                  <TableHead>Room</TableHead>
                  <TableHead>Guest</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>ID</TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((row, index) => (
                  <TableRow
                    key={`${row.stayId}-${row.idNumber}-${index}`}
                    data-testid={`guest-register-row-${index}`}
                    className="cursor-pointer"
                    onClick={() => setSelected(row)}
                  >
                    <TableCell className="pl-5 tabular-nums">
                      {formatShortDate(row.checkInAt, timezone)}
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {row.checkOutAt ? formatShortDate(row.checkOutAt, timezone) : "—"}
                    </TableCell>
                    <TableCell className="font-display font-semibold">{row.roomNumber}</TableCell>
                    <TableCell className="max-w-48 truncate">
                      <button
                        type="button"
                        className="hover:text-brand max-w-full truncate text-left underline-offset-4 hover:underline"
                        data-testid={`guest-register-open-${index}`}
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelected(row);
                        }}
                      >
                        {row.fullName}
                      </button>
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">
                      {row.phone}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      <IdValue row={row} />
                    </TableCell>
                    <TableCell className="pr-5">
                      <Status status={row.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      )}

      {total > 0 ? (
        <div className="flex items-center justify-between gap-3 border-t px-4 py-3 md:px-5">
          <p className="text-muted-foreground text-xs tabular-nums md:text-sm">
            Showing {start}–{end} of {total}
          </p>
          {hasMore ? (
            <Button
              type="button"
              variant="outline"
              className="min-h-11 md:hidden"
              data-testid="guest-register-load-more"
              onClick={() => go({ gpage: 1, gsize: Math.min(100, pageSize + 25) })}
            >
              Show more
            </Button>
          ) : null}
          {totalPages > 1 ? (
            <div className="hidden items-center gap-2 md:flex">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => go({ gpage: page - 1 })}
              >
                Previous
              </Button>
              <span className="text-muted-foreground text-sm tabular-nums">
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
          ) : null}
        </div>
      ) : null}
      <GuestDetailsSheet
        row={selected}
        timezone={timezone}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      />
    </div>
  );
}
