"use client";

import Link from "next/link";
import { Fragment, useState, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import { CaretRight, DotsThree } from "@phosphor-icons/react";
import type { StayListItem } from "@/lib/dto/stays";
import { DueStamp, stayProgress } from "@/components/dashboard/room-card";
import { CheckOutDialog } from "@/components/rooms/check-out-dialog";
import {
  leavesLabel,
  monthKey,
  monthLabel,
  plural,
  stayRange,
} from "@/components/stays/stay-format";
import { Button, buttonVariants } from "@/components/ui/button";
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
  nowIso: string;
  canCheckOut: boolean;
};

const TILE =
  "font-display inline-flex h-11 w-[3.25rem] shrink-0 items-center justify-center rounded-[10px] border text-lg font-semibold tabular-nums transition-colors";

function tileClass(stay: StayListItem): string {
  if (stay.status === "DUE_OUT")
    return "bg-[color-mix(in_oklch,var(--status-due)_8%,var(--card))] border-status-due/35";
  if (stay.status === "ACTIVE") return "bg-status-occupied/[0.05] border-status-occupied/25";
  return "bg-paper border-border";
}

function PlusGuests({ count }: { count: number }) {
  if (count <= 1) return null;
  return (
    <span className="border-border text-muted-foreground ml-1.5 inline-flex rounded-full border px-1.5 text-[11px] leading-[1.35rem] font-semibold tabular-nums">
      +{count - 1}
    </span>
  );
}

function ProgressBar({
  stay,
  nowIso,
  timezone,
}: {
  stay: StayListItem;
  nowIso: string;
  timezone: string;
}) {
  const progress = stayProgress(stay.checkInAt, stay.expectedCheckOutAt, nowIso, timezone);
  return (
    <span
      role="meter"
      aria-label={`Night ${progress.night} of ${progress.nights}`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress.fraction * 100)}
      className="bg-foreground/10 block h-1 w-full overflow-hidden rounded-full"
    >
      <span
        className={cn(
          "block h-full rounded-full",
          stay.status === "DUE_OUT" ? "bg-status-due" : "bg-status-occupied",
        )}
        style={{ width: `${progress.fraction * 100}%` }}
      />
    </span>
  );
}

function RowMenu({ stay, onCheckOut }: { stay: StayListItem; onCheckOut?: () => void }) {
  const router = useRouter();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }))}
        aria-label={`Actions for room ${stay.roomNumber}`}
      >
        <DotsThree className="size-4" weight="bold" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem
          data-testid={`stay-view-room-${stay.roomNumber}`}
          onClick={() => router.push(`/rooms/${stay.roomId}`)}
        >
          View room
        </DropdownMenuItem>
        {onCheckOut ? <DropdownMenuItem onClick={onCheckOut}>Check out</DropdownMenuItem> : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Whole-row click opens the room; clicks on links, buttons and menus inside keep their own job. */
function useRowLink() {
  const router = useRouter();
  return (roomId: string) => ({
    className: "cursor-pointer",
    onClick: (event: MouseEvent<HTMLTableRowElement>) => {
      const target = event.target as HTMLElement;
      if (target.closest("a, button, input, [role='menuitem'], [role='menu']")) return;
      if (window.getSelection()?.toString()) return;
      router.push(`/rooms/${roomId}`);
    },
  });
}

function groupByMonth(items: StayListItem[], timezone: string) {
  const groups: { key: string; label: string; items: StayListItem[]; nights: number }[] = [];
  for (const stay of items) {
    const endIso = stay.checkOutAt ?? stay.expectedCheckOutAt;
    const key = monthKey(endIso, timezone);
    let group = groups.at(-1);
    if (!group || group.key !== key) {
      group = { key, label: monthLabel(endIso, timezone), items: [], nights: 0 };
      groups.push(group);
    }
    group.items.push(stay);
    if (stay.status !== "CANCELLED") group.nights += stay.nights;
  }
  return groups;
}

export function StaysTable({ items, timezone, tab, nowIso, canCheckOut }: StaysTableProps) {
  const [checkout, setCheckout] = useState<StayListItem | null>(null);
  const openCheckout = canCheckOut ? (stay: StayListItem) => setCheckout(stay) : null;

  return (
    <>
      {tab === "active" ? (
        <ActiveViews items={items} timezone={timezone} nowIso={nowIso} onCheckOut={openCheckout} />
      ) : (
        <PastViews items={items} timezone={timezone} />
      )}
      {checkout ? (
        <CheckOutDialog
          open
          onOpenChange={(open) => {
            if (!open) setCheckout(null);
          }}
          stay={{
            id: checkout.id,
            checkInAt: checkout.checkInAt,
            expectedCheckOutAt: checkout.expectedCheckOutAt,
            guestCount: checkout.guestCount,
          }}
          roomNumber={checkout.roomNumber}
          timezone={timezone}
        />
      ) : null}
    </>
  );
}

function ActiveViews({
  items,
  timezone,
  nowIso,
  onCheckOut,
}: {
  items: StayListItem[];
  timezone: string;
  nowIso: string;
  onCheckOut: ((stay: StayListItem) => void) | null;
}) {
  const rowLink = useRowLink();
  return (
    <>
      <div
        className="bg-card hidden overflow-hidden rounded-xl border md:block"
        data-testid="stays-table"
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20">Room</TableHead>
              <TableHead>Guest</TableHead>
              <TableHead className="w-[30%]">Stay</TableHead>
              <TableHead>Leaves</TableHead>
              <TableHead className="w-24">Status</TableHead>
              <TableHead className="w-40">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((stay) => {
              const progress = stayProgress(
                stay.checkInAt,
                stay.expectedCheckOutAt,
                nowIso,
                timezone,
              );
              const leaves = leavesLabel(stay.expectedCheckOutAt, nowIso, timezone);
              const due = stay.status === "DUE_OUT";
              return (
                <TableRow
                  key={stay.id}
                  data-testid={`stay-row-${stay.id}`}
                  {...rowLink(stay.roomId)}
                >
                  <TableCell>
                    <Link
                      href={`/rooms/${stay.roomId}`}
                      className={cn(TILE, tileClass(stay), "hover:border-foreground/40")}
                      data-testid={`stay-room-link-${stay.roomNumber}`}
                      aria-label={`Room ${stay.roomNumber}`}
                    >
                      {stay.roomNumber}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <p className="flex items-center font-medium">
                      {stay.primaryGuestName}
                      <PlusGuests count={stay.guestCount} />
                    </p>
                    <a
                      href={`tel:${stay.primaryGuestPhone}`}
                      className="text-muted-foreground hover:text-foreground text-xs tabular-nums"
                    >
                      {stay.primaryGuestPhone}
                    </a>
                  </TableCell>
                  <TableCell>
                    <span className="mb-1.5 flex justify-between gap-3 text-xs">
                      <span className="text-muted-foreground tabular-nums">
                        {stayRange(stay.checkInAt, stay.expectedCheckOutAt, timezone)}
                      </span>
                      <span className="tabular-nums">
                        Night {progress.night} of {progress.nights}
                      </span>
                    </span>
                    <ProgressBar stay={stay} nowIso={nowIso} timezone={timezone} />
                  </TableCell>
                  <TableCell>
                    <p
                      className={cn(
                        "font-medium tabular-nums",
                        leaves.tone !== "later" && "text-status-due",
                      )}
                    >
                      {leaves.main}
                    </p>
                    <p className="text-muted-foreground text-xs tabular-nums">
                      {leaves.sub || plural(stay.nights, "night")}
                    </p>
                  </TableCell>
                  <TableCell>
                    {due ? (
                      <>
                        <DueStamp at={stay.expectedCheckOutAt} timezone={timezone} />
                        <span className="sr-only">Due out</span>
                      </>
                    ) : (
                      <span className="flex items-center gap-1.5 text-xs font-medium">
                        <span className="bg-status-occupied size-1.5 rounded-full" aria-hidden />
                        In-house
                      </span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      {due && onCheckOut ? (
                        <Button
                          type="button"
                          size="sm"
                          data-testid={`stay-checkout-${stay.roomNumber}`}
                          onClick={() => onCheckOut(stay)}
                        >
                          Check out
                        </Button>
                      ) : null}
                      <RowMenu
                        stay={stay}
                        onCheckOut={onCheckOut && !due ? () => onCheckOut(stay) : undefined}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <div className="space-y-2 md:hidden" data-testid="stays-card-list">
        {items.map((stay) => {
          const progress = stayProgress(stay.checkInAt, stay.expectedCheckOutAt, nowIso, timezone);
          const leaves = leavesLabel(stay.expectedCheckOutAt, nowIso, timezone);
          const due = stay.status === "DUE_OUT";
          return (
            <div
              key={stay.id}
              data-testid={`stay-card-${stay.roomNumber}`}
              className="border-border bg-card relative rounded-xl border p-3 active:scale-[0.99]"
            >
              <Link
                href={`/rooms/${stay.roomId}`}
                aria-label={`Room ${stay.roomNumber}, ${stay.primaryGuestName}`}
                className="focus-visible:ring-ring/50 absolute inset-0 rounded-xl outline-none focus-visible:ring-3"
              />
              <div className="flex items-center gap-3">
                <span className={cn(TILE, "h-[2.625rem] w-12 text-[1.0625rem]", tileClass(stay))}>
                  {stay.roomNumber}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center truncate font-semibold">
                    {stay.primaryGuestName}
                    <PlusGuests count={stay.guestCount} />
                  </p>
                  <p className="text-muted-foreground truncate text-xs tabular-nums">
                    {plural(stay.guestCount, "guest")} ·{" "}
                    {stayRange(stay.checkInAt, stay.expectedCheckOutAt, timezone)}
                  </p>
                </div>
                {due ? (
                  <DueStamp at={stay.expectedCheckOutAt} timezone={timezone} className="shrink-0" />
                ) : null}
              </div>
              <div className="mt-2.5">
                <ProgressBar stay={stay} nowIso={nowIso} timezone={timezone} />
              </div>
              {due && onCheckOut ? (
                <div className="border-border mt-2.5 flex items-center justify-between gap-3 border-t pt-2.5">
                  <span className="text-status-due text-sm font-semibold tabular-nums">
                    {leaves.tone === "overdue"
                      ? `Overdue ${leaves.sub}`
                      : `Leaves ${leaves.main.replace(/^(Today|Tomorrow)/, (word) => word.toLowerCase())}`}
                  </span>
                  <Button
                    type="button"
                    className="relative z-10 h-10"
                    onClick={() => onCheckOut(stay)}
                  >
                    Check out
                  </Button>
                </div>
              ) : (
                <p className="text-muted-foreground mt-1.5 flex justify-between text-xs tabular-nums">
                  <span>
                    Night {progress.night} of {progress.nights}
                  </span>
                  <span>
                    {leaves.tone === "later" && leaves.main !== "Tomorrow"
                      ? `Leaves ${leaves.main}`
                      : `Leaves ${leaves.main.replace(/^(Today|Tomorrow)/, (word) => word.toLowerCase())}`}
                  </span>
                </p>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}

function PastViews({ items, timezone }: { items: StayListItem[]; timezone: string }) {
  const rowLink = useRowLink();
  const groups = groupByMonth(items, timezone);
  return (
    <>
      <div
        className="bg-card hidden overflow-hidden rounded-xl border md:block"
        data-testid="stays-table"
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-20">Room</TableHead>
              <TableHead>Guest</TableHead>
              <TableHead>Stayed</TableHead>
              <TableHead>Nights</TableHead>
              <TableHead>Guests</TableHead>
              <TableHead className="w-36">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {groups.map((group) => (
              <Fragment key={group.key}>
                <TableRow className="bg-paper hover:bg-paper">
                  <TableCell colSpan={6} className="py-2">
                    <span className="flex items-baseline justify-between">
                      <span className="font-display text-[0.9375rem] font-semibold">
                        {group.label}
                      </span>
                      <span className="text-muted-foreground text-xs tabular-nums">
                        {plural(group.items.length, "stay")} · {plural(group.nights, "night")}
                      </span>
                    </span>
                  </TableCell>
                </TableRow>
                {group.items.map((stay) => (
                  <TableRow
                    key={stay.id}
                    data-testid={`stay-row-${stay.id}`}
                    {...rowLink(stay.roomId)}
                  >
                    <TableCell>
                      <Link
                        href={`/rooms/${stay.roomId}`}
                        className={cn(TILE, tileClass(stay), "hover:border-foreground/40")}
                        data-testid={`stay-room-link-${stay.roomNumber}`}
                        aria-label={`Room ${stay.roomNumber}`}
                      >
                        {stay.roomNumber}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <p className="font-medium">{stay.primaryGuestName}</p>
                      <a
                        href={`tel:${stay.primaryGuestPhone}`}
                        className="text-muted-foreground hover:text-foreground text-xs tabular-nums"
                      >
                        {stay.primaryGuestPhone}
                      </a>
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {stayRange(
                        stay.checkInAt,
                        stay.checkOutAt ?? stay.expectedCheckOutAt,
                        timezone,
                        true,
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">
                      {plural(stay.nights, "night")}
                    </TableCell>
                    <TableCell className="text-muted-foreground tabular-nums">
                      {plural(stay.guestCount, "guest")}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        {stay.status === "CANCELLED" ? (
                          <span className="border-border text-muted-foreground rounded-full border px-2 py-0.5 text-xs font-semibold">
                            Cancelled
                          </span>
                        ) : null}
                        <RowMenu stay={stay} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </Fragment>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="space-y-4 md:hidden" data-testid="stays-card-list">
        {groups.map((group) => (
          <section key={group.key} aria-label={group.label}>
            <div className="mb-1.5 flex items-baseline justify-between px-1">
              <h2 className="font-display text-[0.9375rem] font-semibold">{group.label}</h2>
              <span className="text-muted-foreground text-xs tabular-nums">
                {plural(group.items.length, "stay")} · {plural(group.nights, "night")}
              </span>
            </div>
            <div className="border-border bg-card divide-border divide-y overflow-hidden rounded-xl border">
              {group.items.map((stay) => (
                <Link
                  key={stay.id}
                  href={`/rooms/${stay.roomId}`}
                  data-testid={`stay-card-${stay.roomNumber}`}
                  className="active:bg-muted flex min-h-14 items-center gap-3 px-3 py-2.5"
                >
                  <span className="font-display w-10 shrink-0 text-base font-semibold tabular-nums">
                    {stay.roomNumber}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold">
                      {stay.primaryGuestName}
                    </span>
                    <span className="text-muted-foreground block truncate text-xs tabular-nums">
                      {stayRange(
                        stay.checkInAt,
                        stay.checkOutAt ?? stay.expectedCheckOutAt,
                        timezone,
                      )}{" "}
                      · {plural(stay.nights, "night")}
                    </span>
                  </span>
                  {stay.status === "CANCELLED" ? (
                    <span className="border-border text-muted-foreground shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold">
                      Cancelled
                    </span>
                  ) : (
                    <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                      {plural(stay.guestCount, "guest")}
                    </span>
                  )}
                  <CaretRight className="text-muted-foreground size-4 shrink-0" aria-hidden />
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
