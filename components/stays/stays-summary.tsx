import type { ReactNode } from "react";
import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import type { StaySummary } from "@/lib/services/stays";
import { cn } from "@/lib/utils";

type Cell = {
  key: string;
  label: string;
  dot?: string;
  value: ReactNode;
  valueClass?: string;
  foot: ReactNode;
  phone?: boolean;
};

function Strong({ children }: { children: ReactNode }) {
  return <span className="text-foreground font-medium tabular-nums">{children}</span>;
}

function checkoutLabel(checkoutTime: string): string {
  const [h, m] = checkoutTime.split(":").map(Number);
  const d = new Date(2000, 0, 1, h ?? 11, m ?? 0);
  return format(d, "h:mm a");
}

function cellsFor(
  tab: "active" | "past",
  s: StaySummary,
  checkoutTime: string,
  timezone: string,
): Cell[] {
  if (tab === "active") {
    return [
      {
        key: "inHouse",
        label: "In-house",
        dot: "bg-status-occupied",
        value: s.inHouse,
        foot: (
          <>
            <Strong>{s.guestsInHouse}</Strong> {s.guestsInHouse === 1 ? "guest" : "guests"}
            <span className="hidden md:inline">
              {" "}
              across {s.roomsInHouse} {s.roomsInHouse === 1 ? "room" : "rooms"}
            </span>
          </>
        ),
        phone: true,
      },
      {
        key: "dueOut",
        label: "Due out today",
        dot: "bg-status-due",
        value: s.dueOut,
        valueClass: s.dueOut > 0 ? "text-status-due" : undefined,
        foot:
          s.overdue > 0 ? (
            <>
              <Strong>{s.overdue}</Strong> overdue
            </>
          ) : (
            <>
              by <Strong>{checkoutLabel(checkoutTime)}</Strong>
            </>
          ),
        phone: true,
      },
      {
        key: "arrivedToday",
        label: "Arrived today",
        dot: "bg-brand",
        value: s.arrivedToday,
        foot:
          s.arrivedRooms.length > 0 ? (
            <>
              {s.arrivedRooms.length === 1 ? "room " : "rooms "}
              <Strong>{s.arrivedRooms.slice(0, 3).join(", ")}</Strong>
            </>
          ) : (
            "No arrivals yet"
          ),
        phone: true,
      },
      {
        key: "avgStay",
        label: "Average stay",
        dot: "bg-status-maintenance",
        value: s.avgNights === null ? "–" : s.avgNights.toFixed(1),
        foot: s.avgScope === "month" ? "nights, stays ended this month" : "nights, all past stays",
      },
    ];
  }
  return [
    {
      key: "pastTotal",
      label: "Past stays",
      value: s.past.total,
      foot: s.past.since ? (
        <>
          since <Strong>{format(new TZDate(new Date(s.past.since), timezone), "MMM yyyy")}</Strong>
        </>
      ) : (
        "None yet"
      ),
      phone: true,
    },
    {
      key: "thisMonth",
      label: "This month",
      value: s.past.thisMonth,
      foot: (
        <>
          <Strong>{s.past.thisMonthGuests}</Strong>{" "}
          {s.past.thisMonthGuests === 1 ? "guest" : "guests"}
        </>
      ),
      phone: true,
    },
    {
      key: "nightsSold",
      label: "Nights sold",
      value: s.past.nightsSold,
      foot: "all checked-out stays",
      phone: true,
    },
    {
      key: "cancelled",
      label: "Cancelled",
      value: s.past.cancelled,
      foot: "not counted above",
    },
  ];
}

/** The Stays summary card: same anatomy as the dashboard KPI strip. Phones show three cells. */
export function StaysSummary({
  tab,
  summary,
  checkoutTime,
  timezone,
}: {
  tab: "active" | "past";
  summary: StaySummary;
  checkoutTime: string;
  timezone: string;
}) {
  const cells = cellsFor(tab, summary, checkoutTime, timezone);
  return (
    <div
      data-testid="stays-summary"
      className="border-border bg-card grid grid-cols-3 overflow-hidden rounded-xl border md:grid-cols-4"
    >
      {cells.map((cell) => (
        <div
          key={cell.key}
          data-testid={`stays-summary-${cell.key}`}
          className={cn(
            "border-border flex min-w-0 flex-col items-start border-r px-3 py-2.5 last:border-r-0 md:px-4 md:py-3",
            !cell.phone && "hidden md:flex",
            cell.phone && "max-md:[&:nth-child(3)]:border-r-0",
          )}
        >
          <span className="text-muted-foreground flex items-center gap-1.5 truncate text-xs font-medium">
            {cell.dot ? (
              <span className={cn("size-1.5 shrink-0 rounded-full", cell.dot)} aria-hidden />
            ) : null}
            {cell.label}
          </span>
          <span
            className={cn(
              "font-display mt-1 text-[1.5rem] leading-none font-semibold tracking-tight tabular-nums md:text-[1.75rem]",
              cell.valueClass,
            )}
          >
            {cell.value}
          </span>
          <span className="text-muted-foreground mt-1.5 block w-full truncate text-xs">
            {cell.foot}
          </span>
        </div>
      ))}
    </div>
  );
}
