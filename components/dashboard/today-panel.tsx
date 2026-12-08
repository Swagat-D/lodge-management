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

function formatTime(iso: string, timezone: string): string {
  return format(new TZDate(new Date(iso), timezone), "h:mm a");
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

function isEmptyFull(today: Extract<TodayData, { mode: "full" }>): boolean {
  return (
    today.overdue.length === 0 && today.dueToday.length === 0 && today.arrivedToday.length === 0
  );
}

export function TodayPanel({ today, data, timezone, variant, canCheckOut }: TodayPanelProps) {
  const [checkout, setCheckout] = useState<{ stay: ActiveStayView; roomNumber: string } | null>(
    null,
  );
  const [sheet, setSheet] = useState<"overdue" | "due" | "arrived" | null>(null);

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

  if (today.mode === "restricted") {
    return (
      <p data-testid="today-panel" className="text-muted-foreground text-sm">
        {countLine(today)}
      </p>
    );
  }

  if (isEmptyFull(today)) {
    return (
      <p data-testid="today-panel" className="text-muted-foreground text-sm">
        No departures today
      </p>
    );
  }

  if (variant === "app") {
    const groups = [
      { key: "overdue" as const, label: "overdue", rows: today.overdue, testId: "today-overdue" },
      { key: "due" as const, label: "due out", rows: today.dueToday, testId: "today-due-out" },
      {
        key: "arrived" as const,
        label: "arrived",
        rows: today.arrivedToday,
        testId: "today-arrived",
      },
    ];
    const active = groups.find((group) => group.key === sheet);

    return (
      <div data-testid="today-panel">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {groups.map((group) => (
            <button
              key={group.key}
              type="button"
              data-testid={group.testId}
              className="border-border bg-card inline-flex h-11 shrink-0 items-center rounded-full border px-3 text-sm font-medium"
              onClick={() => setSheet(group.key)}
            >
              {group.rows.length} {group.label}
            </button>
          ))}
        </div>
        {active ? (
          <div className="bg-background fixed inset-0 z-50 flex flex-col md:hidden">
            <div className="flex h-14 items-center justify-between border-b px-4">
              <h2 className="text-base font-semibold capitalize">{active.label}</h2>
              <Button type="button" variant="ghost" onClick={() => setSheet(null)}>
                Close
              </Button>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-4">
              {active.rows.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                  {active.key === "arrived" ? "No arrivals today" : "No departures today"}
                </p>
              ) : (
                active.rows.map((row) => (
                  <div
                    key={row.stayId}
                    data-testid={`today-row-${row.roomNumber}`}
                    className="border-border space-y-3 rounded-xl border p-3"
                  >
                    <RowSummary row={row} timezone={timezone} />
                    {canCheckOut && active.key !== "arrived" ? (
                      <Button
                        type="button"
                        className="h-11 w-full"
                        variant="outline"
                        onClick={() => openCheckout(row)}
                      >
                        Check out
                      </Button>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </div>
        ) : null}
        {dialog}
      </div>
    );
  }

  const columns: {
    title: string;
    rows: TodayRowFull[];
    testId: string;
    tone: string;
    checkout: boolean;
  }[] = [
    {
      title: "Overdue",
      rows: today.overdue,
      testId: "today-overdue",
      tone: "text-rose-700 dark:text-rose-400",
      checkout: true,
    },
    {
      title: "Due out today",
      rows: today.dueToday,
      testId: "today-due-out",
      tone: "text-amber-800 dark:text-amber-300",
      checkout: true,
    },
    {
      title: "Arrived today",
      rows: today.arrivedToday,
      testId: "today-arrived",
      tone: "text-foreground",
      checkout: false,
    },
  ];

  return (
    <section
      data-testid="today-panel"
      className="border-border bg-card rounded-xl border shadow-xs"
    >
      <div className="grid gap-0 md:grid-cols-3">
        {columns.map((column) => (
          <div
            key={column.testId}
            data-testid={column.testId}
            className="border-border border-b p-4 last:border-b-0 md:border-r md:border-b-0 md:last:border-r-0"
          >
            <div className="mb-3 flex items-baseline justify-between gap-2">
              <h2 className={cn("text-sm font-medium", column.tone)}>{column.title}</h2>
              <span className="text-muted-foreground text-sm tabular-nums">
                {column.rows.length}
              </span>
            </div>
            {column.rows.length === 0 ? (
              <p className="text-muted-foreground text-sm">None</p>
            ) : (
              <ul className="space-y-2">
                {column.rows.slice(0, 5).map((row) => (
                  <li
                    key={row.stayId}
                    data-testid={`today-row-${row.roomNumber}`}
                    className="flex items-center gap-2"
                  >
                    <RowSummary row={row} timezone={timezone} />
                    {canCheckOut && column.checkout ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="ml-auto shrink-0"
                        onClick={() => openCheckout(row)}
                      >
                        Check out
                      </Button>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            <Link
              href="/stays?tab=active"
              data-qa-inline
              className="text-muted-foreground mt-3 inline-block text-sm underline-offset-4 hover:underline"
            >
              View all
            </Link>
          </div>
        ))}
      </div>
      {dialog}
    </section>
  );
}

function RowSummary({ row, timezone }: { row: TodayRowFull; timezone: string }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-sm font-semibold tabular-nums">{row.roomNumber}</span>
        <span className="truncate text-sm">{row.primaryGuestName}</span>
      </div>
      <p className="text-muted-foreground text-xs">
        <span className="tabular-nums">{row.guestCount}</span> guests ·{" "}
        {formatTime(row.at, timezone)}
      </p>
    </div>
  );
}
