"use client";

import { useMemo } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import type { DayRow } from "@/lib/dto/reports";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import { format, parseISO, startOfWeek } from "date-fns";

const chartConfig = {
  occupancyPct: { label: "Occupancy", color: "var(--primary)" },
} satisfies ChartConfig;

type ChartPoint = {
  key: string;
  label: string;
  occupancyPct: number;
  occupiedRooms: number;
  availableRooms: number;
  guestCount: number;
  totalRooms: number;
};

function aggregateByWeek(days: DayRow[], totalRooms: number): ChartPoint[] {
  const buckets = new Map<string, DayRow[]>();
  for (const day of days) {
    const weekStart = startOfWeek(parseISO(day.date), { weekStartsOn: 1 });
    const key = format(weekStart, "yyyy-MM-dd");
    const list = buckets.get(key) ?? [];
    list.push(day);
    buckets.set(key, list);
  }

  return [...buckets.entries()].map(([key, group]) => {
    const occupiedAvg =
      group.reduce((sum, d) => sum + d.occupiedRooms, 0) / Math.max(1, group.length);
    const guestAvg = group.reduce((sum, d) => sum + d.guestCount, 0) / Math.max(1, group.length);
    const occupancyPct = totalRooms === 0 ? 0 : Math.round((occupiedAvg / totalRooms) * 1000) / 10;
    return {
      key,
      label: `Week of ${format(parseISO(key), "d MMM")}`,
      occupancyPct,
      occupiedRooms: Math.round(occupiedAvg),
      availableRooms: Math.max(0, totalRooms - Math.round(occupiedAvg)),
      guestCount: Math.round(guestAvg),
      totalRooms,
    };
  });
}

function toDailyPoints(days: DayRow[], totalRooms: number): ChartPoint[] {
  return days.map((day) => ({
    key: day.date,
    label: format(parseISO(day.date), "d MMM"),
    occupancyPct: day.occupancyPct,
    occupiedRooms: day.occupiedRooms,
    availableRooms: day.availableRooms,
    guestCount: day.guestCount,
    totalRooms,
  }));
}

type OccupancyChartProps = {
  days: DayRow[];
  totalRooms: number;
};

export function OccupancyChart({ days, totalRooms }: OccupancyChartProps) {
  const byWeek = days.length > 62;
  const data = useMemo(
    () => (byWeek ? aggregateByWeek(days, totalRooms) : toDailyPoints(days, totalRooms)),
    [days, totalRooms, byWeek],
  );

  const tickInterval = Math.max(0, Math.ceil(data.length / 5) - 1);

  return (
    <div className="bg-card rounded-xl border" data-testid="occupancy-chart">
      <div className="px-4 pt-4 md:px-5">
        <h2 className="text-sm font-medium">Occupancy</h2>
        <p className="text-muted-foreground text-xs">
          {byWeek ? "Weekly average for this range" : "Daily occupancy percent"}
        </p>
      </div>
      <div className="-mx-4 min-w-0 overflow-hidden px-0 md:mx-0 md:px-2">
        <ChartContainer
          config={chartConfig}
          className="aspect-auto h-[220px] w-full max-w-full md:h-[280px]"
          initialDimension={{ width: 320, height: 220 }}
        >
          <AreaChart data={data} margin={{ left: 8, right: 12, top: 12, bottom: 4 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={24}
              interval={tickInterval}
            />
            <YAxis
              domain={[0, 100]}
              tickLine={false}
              axisLine={false}
              tickMargin={4}
              width={32}
              tickFormatter={(v) => `${v}%`}
            />
            <ChartTooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const point = payload[0]?.payload as ChartPoint | undefined;
                if (!point) return null;
                return (
                  <div className="border-border bg-background rounded-lg border px-2.5 py-1.5 text-xs shadow-md">
                    <p className="font-medium">
                      {point.label}: {point.occupiedRooms} of {point.totalRooms} rooms (
                      {point.occupancyPct.toFixed(1)}%) · {point.guestCount} guests
                    </p>
                  </div>
                );
              }}
            />
            <Area
              dataKey="occupancyPct"
              type="monotone"
              stroke="var(--primary)"
              fill="var(--primary)"
              fillOpacity={0.1}
              strokeWidth={2}
              isAnimationActive={false}
            />
          </AreaChart>
        </ChartContainer>
      </div>
      <details className="border-t px-4 py-3 md:px-5">
        <summary className="text-muted-foreground cursor-pointer text-xs font-medium">
          View data table
        </summary>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-muted-foreground border-b">
                <th className="py-1.5 pr-3 font-medium">Period</th>
                <th className="py-1.5 pr-3 font-medium">Occupancy</th>
                <th className="py-1.5 pr-3 font-medium">Rooms</th>
                <th className="py-1.5 font-medium">Guests</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.key} className="border-b last:border-0">
                  <td className="py-1.5 pr-3">{row.label}</td>
                  <td className="py-1.5 pr-3 tabular-nums">{row.occupancyPct.toFixed(1)}%</td>
                  <td className="py-1.5 pr-3 tabular-nums">
                    {row.occupiedRooms}/{row.totalRooms}
                  </td>
                  <td className="py-1.5 tabular-nums">{row.guestCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
