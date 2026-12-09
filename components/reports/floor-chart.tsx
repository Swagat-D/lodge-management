"use client";

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import type { FloorBreakdown } from "@/lib/dto/reports";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";

const chartConfig = {
  occupancyPct: { label: "Occupancy", color: "var(--primary)" },
} satisfies ChartConfig;

type FloorChartProps = {
  floors: FloorBreakdown[];
};

export function FloorChart({ floors }: FloorChartProps) {
  const data = floors.map((floor) => ({
    name: floor.floorName,
    occupancyPct: floor.occupancyPct,
    roomNights: floor.roomNights,
  }));

  return (
    <div className="bg-card rounded-xl border" data-testid="floor-chart">
      <div className="px-4 pt-4 md:px-5">
        <h2 className="text-sm font-medium">By floor</h2>
        <p className="text-muted-foreground text-xs">Occupancy percent across floors</p>
      </div>
      <ChartContainer
        config={chartConfig}
        className="aspect-auto h-[220px] w-full px-2"
        initialDimension={{ width: 320, height: 220 }}
      >
        <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16, top: 8, bottom: 8 }}>
          <CartesianGrid horizontal={false} stroke="var(--border)" />
          <XAxis type="number" domain={[0, 100]} hide />
          <YAxis
            type="category"
            dataKey="name"
            width={72}
            tickLine={false}
            axisLine={false}
            tickMargin={4}
          />
          <ChartTooltip
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const point = payload[0]?.payload as {
                name: string;
                occupancyPct: number;
                roomNights: number;
              };
              return (
                <div className="border-border bg-background rounded-lg border px-2.5 py-1.5 text-xs shadow-md">
                  <p className="font-medium">
                    {point.name}: {point.occupancyPct.toFixed(1)}% · {point.roomNights} room-nights
                  </p>
                </div>
              );
            }}
          />
          <Bar
            dataKey="occupancyPct"
            fill="var(--primary)"
            radius={[0, 4, 4, 0]}
            isAnimationActive={false}
          />
        </BarChart>
      </ChartContainer>
    </div>
  );
}
