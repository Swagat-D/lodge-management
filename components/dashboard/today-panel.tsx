"use client";

import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import Link from "next/link";
import { useState } from "react";
import type { DashboardData } from "@/lib/dto/dashboard";
import type { ActiveStayView } from "@/lib/dto/stays";
import type { TodayData, TodayRowFull } from "@/lib/dto/today";
import { CheckOutDialog } from "@/components/rooms/check-out-dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type TodayPanelProps = {
  today: TodayData | undefined;
  data: DashboardData;
  timezone: string;
  variant: "web" | "app";
  canCheckOut: boolean;
};

type GroupKey = "overdue" | "due" | "arrived";

const GROUPS: {
  key: GroupKey;
  label: string;
  title: string;
  testId: string;
  pill: string;
  checkout: boolean;
}[] = [
  {
    key: "overdue",
    label: "overdue",
    title: "Overdue",
    testId: "today-overdue",
    pill: "bg-status-occupied/10 text-status-occupied",
    checkout: true,
  },
  {
    key: "due",
    label: "due out",
    title: "Due out today",
    testId: "today-due-out",
    pill: "bg-[color-mix(in_oklch,var(--status-due)_8%,var(--card))] text-status-due",
    checkout: true,
  },
  {
    key: "arrived",
    label: "arrived",
    title: "Arrived today",
    testId: "today-arrived",
    pill: "bg-muted text-foreground",
    checkout: false,
  },
];

function formatTime(iso: string, timezone: string): string {
  return format(new TZDate(new Date(iso), timezone), "h:mm a");
}

function guests(n: number): string {
  return n === 1 ? "1 guest" : `${n} guests`;
}

function findStay(data: DashboardData, roomId: string): ActiveStayView | null {
  if (data.mode !== "full") return null;
  for (const floor of data.floors) {
    const room = floor.rooms.find((item) => item.id === roomId);
    if (room && "stay" in room && room.stay) return room.stay;
  }
  return null;
}

function countLine(today: Extract<TodayData, { mode: "restricted" }>): string {
  const { overdue, dueToday, arrivedToday } = today.counts;
  const room = (n: number) => (n === 1 ? "room" : "rooms");
  return `${overdue} ${room(overdue)} overdue · ${dueToday} ${room(dueToday)} due out today · ${arrivedToday} arrived today`;
}

export function TodayPanel({ today, data, timezone, variant, canCheckOut }: TodayPanelProps) {
  const [checkout, setCheckout] = useState<{ stay: ActiveStayView; roomNumber: string } | null>(
    null,
  );
  const [sheet, setSheet] = useState<GroupKey | null>(null);

  if (!today) return null;

  function openCheckout(row: TodayRowFull) {
    const stay = findStay(data, row.roomId);
    if (!stay) return;
    setCheckout({ stay, roomNumber: row.roomNumber });
  }

  const dialog = checkout ? (
    <CheckOutDialog
      open
      onOpenChange={(open) => {
        if (!open) setCheckout(null);
      }}
      stay={checkout.stay}
      roomNumber={checkout.roomNumber}
      timezone={timezone}
    />
  ) : null;

  if (today.mode === "restricted" && variant === "app") {
    const { overdue, dueToday, arrivedToday } = today.counts;
    return (
      <section data-testid="today-panel" className="space-y-2">
        <h2 className="font-display px-0.5 text-lg font-semibold tracking-tight">Today</h2>
        <div className="border-border bg-card grid grid-cols-3 divide-x overflow-hidden rounded-xl border">
          {[
            { label: "overdue", value: overdue, tone: "text-status-occupied" },
            { label: "due out today", value: dueToday, tone: "text-status-due" },
            { label: "arrived today", value: arrivedToday, tone: "" },
          ].map((cell) => (
            <p key={cell.label} className="px-3 py-2.5">
              <span
                className={cn(
                  "font-display block text-xl font-semibold tabular-nums",
                  cell.value > 0 && cell.tone,
                )}
              >
                {cell.value}
              </span>
              <span className="text-muted-foreground text-xs">{cell.label}</span>
            </p>
          ))}
        </div>
      </section>
    );
  }

  if (today.mode === "restricted") {
    return (
      <p
        data-testid="today-panel"
        className="border-border bg-card text-muted-foreground rounded-xl border px-4 py-3 text-sm"
      >
        <span className="text-foreground mr-2 font-semibold">Today</span>
        {countLine(today)}
      </p>
    );
  }

  const rowsFor: Record<GroupKey, TodayRowFull[]> = {
    overdue: today.overdue,
    due: today.dueToday,
    arrived: today.arrivedToday,
  };
  const total = today.overdue.length + today.dueToday.length + today.arrivedToday.length;

  if (total === 0 && variant === "web") {
    return (
      <p
        data-testid="today-panel"
        className="border-border bg-card text-muted-foreground rounded-xl border px-4 py-3 text-sm"
      >
        <span className="text-foreground mr-2 font-semibold">Today</span>
        No departures today
      </p>
    );
  }

  const pills = (asButtons: boolean) =>
    GROUPS.map((group) => {
      const count = rowsFor[group.key].length;
      const className = cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 text-xs font-semibold tabular-nums",
        count > 0 ? group.pill : "bg-muted text-muted-foreground font-medium",
        asButtons ? "h-11 px-3.5 text-sm active:scale-[0.97]" : "h-6",
      );
      const label = `${count} ${group.label}`;
      return asButtons ? (
        <button
          key={group.key}
          type="button"
          data-testid={group.testId}
          className={className}
          onClick={() => setSheet(group.key)}
        >
          {label}
        </button>
      ) : (
        <span key={group.key} className={className}>
          {label}
        </span>
      );
    });

  if (variant === "app") {
    // Default view: everything leaving (overdue + due). Tapping a count narrows to that group.
    const shown: { group: (typeof GROUPS)[number]; row: TodayRowFull }[] = GROUPS.filter((group) =>
      sheet ? group.key === sheet : group.checkout,
    ).flatMap((group) => rowsFor[group.key].map((row) => ({ group, row })));

    return (
      <section data-testid="today-panel" className="space-y-2">
        <div className="flex items-baseline justify-between gap-3 px-0.5">
          <h2 className="font-display text-lg font-semibold tracking-tight">Today</h2>
          <div className="text-muted-foreground -mr-1.5 flex items-center text-xs">
            {GROUPS.map((group, index) => {
              const count = rowsFor[group.key].length;
              const pressed = sheet === group.key;
              return (
                <span key={group.key} className="flex items-center">
                  {index > 0 ? <span aria-hidden>·</span> : null}
                  <button
                    type="button"
                    data-testid={group.testId}
                    aria-pressed={pressed}
                    onClick={() => setSheet(pressed ? null : group.key)}
                    className={cn(
                      "min-h-10 rounded-md px-1.5 tabular-nums",
                      count > 0 && group.key === "overdue" && "text-status-occupied font-semibold",
                      count > 0 && group.key === "due" && "text-status-due font-semibold",
                      pressed && "text-foreground underline decoration-2 underline-offset-4",
                    )}
                  >
                    {count} {group.label}
                  </button>
                </span>
              );
            })}
          </div>
        </div>
        <ul className="border-border bg-card divide-border divide-y overflow-hidden rounded-xl border">
          {shown.length === 0 ? (
            <li className="text-muted-foreground px-3.5 py-3 text-sm">
              {sheet === "arrived" ? "No arrivals yet today" : "No departures left today"}
            </li>
          ) : (
            shown.map(({ group, row }) => (
              <li
                key={`${group.key}-${row.stayId}`}
                data-testid={`today-row-${row.roomNumber}`}
                className="flex items-center gap-3 px-3.5 py-2.5"
              >
                <span className="font-display w-11 shrink-0 text-lg font-semibold tabular-nums">
                  {row.roomNumber}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">
                    {row.primaryGuestName}
                    {row.guestCount > 1 ? (
                      <span className="text-muted-foreground font-normal">
                        {" "}
                        +{row.guestCount - 1}
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      "block text-xs",
                      group.key === "overdue" ? "text-status-occupied" : "text-muted-foreground",
                    )}
                  >
                    {group.key === "overdue"
                      ? "Overdue since"
                      : group.key === "due"
                        ? "Due out"
                        : "Arrived"}{" "}
                    {formatTime(row.at, timezone)}
                  </span>
                </span>
                {canCheckOut && group.checkout ? (
                  <Button
                    type="button"
                    size="sm"
                    className="h-10 shrink-0 px-3.5"
                    onClick={() => openCheckout(row)}
                  >
                    Check out
                  </Button>
                ) : null}
              </li>
            ))
          )}
        </ul>
        {dialog}
      </section>
    );
  }

  return (
    <section data-testid="today-panel" className="border-border bg-card rounded-xl border">
      <div className="flex flex-wrap items-center gap-2 px-4 py-2.5">
        <h2 className="mr-1 font-sans text-sm font-semibold">Today</h2>
        {pills(false)}
        <Link
          href="/stays?tab=active"
          className="text-muted-foreground hover:text-foreground ml-auto text-xs font-medium underline-offset-4 hover:underline"
        >
          All stays
        </Link>
      </div>
      {GROUPS.filter((group) => rowsFor[group.key].length > 0).map((group) => (
        <ul key={group.key} data-testid={group.testId} className="border-border border-t">
          {rowsFor[group.key].slice(0, 5).map((row) => (
            <li
              key={row.stayId}
              data-testid={`today-row-${row.roomNumber}`}
              className="border-border/70 flex items-center gap-4 border-t px-4 py-2 first:border-t-0"
            >
              <span
                className={cn(
                  "w-20 shrink-0 text-xs font-semibold",
                  group.key === "overdue"
                    ? "text-status-occupied"
                    : group.key === "due"
                      ? "text-status-due"
                      : "text-muted-foreground",
                )}
              >
                {group.title === "Due out today" ? "Due out" : group.title.replace(" today", "")}
              </span>
              <span className="font-display w-12 shrink-0 text-base font-semibold">
                {row.roomNumber}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm">
                {row.primaryGuestName}
                <span className="text-muted-foreground"> · {guests(row.guestCount)}</span>
              </span>
              <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                {formatTime(row.at, timezone)}
              </span>
              {canCheckOut && group.checkout ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  onClick={() => openCheckout(row)}
                >
                  Check out
                </Button>
              ) : (
                <span className="w-[5.25rem] shrink-0" aria-hidden />
              )}
            </li>
          ))}
        </ul>
      ))}
      {dialog}
    </section>
  );
}
