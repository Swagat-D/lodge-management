import { TZDate } from "@date-fns/tz";
import { format } from "date-fns";
import type { OccupancyTotals } from "@/lib/dto/reports";
import { cn } from "@/lib/utils";

type ReportKpisProps = {
  totals: OccupancyTotals;
  timezone: string;
};

function formatPeakDay(ymd: string, timezone: string): string {
  const [y, m, d] = ymd.split("-").map(Number);
  return format(new TZDate(y!, m! - 1, d!, timezone), "d MMM yyyy");
}

const CELLS: {
  key: string;
  label: string;
  value: (t: OccupancyTotals, tz: string) => string;
}[] = [
  {
    key: "avgOccupancyPct",
    label: "Avg occupancy",
    value: (t) => `${t.avgOccupancyPct.toFixed(1)}%`,
  },
  {
    key: "roomNights",
    label: "Room-nights",
    value: (t) => String(t.roomNights),
  },
  {
    key: "guestNights",
    label: "Guest-nights",
    value: (t) => String(t.guestNights),
  },
  {
    key: "checkIns",
    label: "Check-ins",
    value: (t) => String(t.checkIns),
  },
  {
    key: "checkOuts",
    label: "Check-outs",
    value: (t) => String(t.checkOuts),
  },
  {
    key: "avgLengthOfStay",
    label: "Avg stay",
    value: (t) => `${t.avgLengthOfStay.toFixed(1)} nights`,
  },
  {
    key: "peakDay",
    label: "Peak day",
    value: (t, tz) => (t.peakDay ? formatPeakDay(t.peakDay, tz) : "—"),
  },
];

export function ReportKpis({ totals, timezone }: ReportKpisProps) {
  return (
    <div
      className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7"
      data-testid="report-kpis"
    >
      {CELLS.map((cell) => (
        <div
          key={cell.key}
          data-testid={`report-kpi-${cell.key}`}
          className="bg-card rounded-xl border px-3 py-3 md:px-4"
        >
          <p className="text-muted-foreground text-xs font-medium tracking-wide">{cell.label}</p>
          <p className={cn("text-foreground mt-1 text-base font-medium tabular-nums md:text-lg")}>
            {cell.value(totals, timezone)}
          </p>
        </div>
      ))}
    </div>
  );
}
