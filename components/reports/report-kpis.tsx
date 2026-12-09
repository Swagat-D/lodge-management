import type { OccupancyTotals } from "@/lib/dto/reports";

type ReportKpisProps = {
  totals: OccupancyTotals;
  previous: { label: string; avgOccupancyPct: number } | null;
  tonight: number | null;
};

type Cell = { key: string; label: string; value: string; note: string };

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/** The four numbers a lodge owner checks at month end. */
export function ReportKpis({ totals, previous, tonight }: ReportKpisProps) {
  const available = totals.totalRooms * totals.days;
  const cells: Cell[] = [
    {
      key: "avgOccupancyPct",
      label: "Occupancy",
      value: `${Math.round(totals.avgOccupancyPct)}%`,
      note: previous
        ? `${capitalise(previous.label)} was ${Math.round(previous.avgOccupancyPct)}%`
        : "Rooms filled, on average",
    },
    {
      key: "roomNights",
      label: "Room-nights sold",
      value: String(totals.roomNights),
      note: `of ${available} available`,
    },
    {
      key: "checkIns",
      label: "Check-ins",
      value: String(totals.checkIns),
      note: plural(totals.checkOuts, "check-out"),
    },
    tonight !== null
      ? {
          key: "tonight",
          label: "Occupied tonight",
          value: String(tonight),
          note: `of ${plural(totals.totalRooms, "room")}`,
        }
      : {
          key: "avgLengthOfStay",
          label: "Average stay",
          value: totals.avgLengthOfStay.toFixed(1),
          note: "nights per stay",
        },
  ];

  return (
    <dl
      className="bg-border grid grid-cols-2 gap-px overflow-hidden rounded-xl border lg:grid-cols-4"
      data-testid="report-kpis"
    >
      {cells.map((cell) => (
        <div key={cell.key} className="bg-card px-4 py-3.5 md:px-5 md:py-4">
          <dt className="text-muted-foreground text-xs font-medium md:text-[13px]">{cell.label}</dt>
          <dd
            className="font-display text-foreground mt-1 text-2xl font-medium tracking-tight tabular-nums md:text-[28px]"
            data-testid={`report-kpi-${cell.key}`}
          >
            {cell.value}
          </dd>
          <dd className="text-muted-foreground mt-0.5 text-xs">{cell.note}</dd>
        </div>
      ))}
    </dl>
  );
}
