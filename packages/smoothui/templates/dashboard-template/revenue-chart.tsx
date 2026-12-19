"use client";

import AreaChart, { Area } from "@repo/smoothui/components/area-chart";
import {
  ChartGrid,
  ChartTooltip,
  ChartXAxis,
  ChartYAxis,
} from "@repo/smoothui/components/chart";
import { cn } from "@repo/smoothui-utils";
import type { SeriesPoint } from "./dashboard-data";

const HEIGHT = 240;

export interface RevenueChartProps {
  className?: string;
  /** Names the range in the chart's accessible label, such as "12 months". */
  label: string;
  points: SeriesPoint[];
}

/**
 * Monthly recurring revenue over the selected range, drawn with the SmoothUI
 * chart core: one area in the first chart role, a grid, both axes and a
 * tooltip. Arrow keys move between points and each move is announced.
 */
export const RevenueChart = ({
  className,
  label,
  points,
}: RevenueChartProps) => {
  const first = points[0]?.value ?? 0;
  const last = points.at(-1)?.value ?? 0;
  const direction = last >= first ? "rose" : "fell";
  const values = points.map((point) => point.value);
  const low = Math.min(...values);
  const high = Math.max(...values);
  // Frame the range instead of starting at zero, so a month of small moves
  // still reads as a shape. Headroom keeps the line off the plot's edges.
  const pad = Math.max((high - low) * 0.15, high * 0.01);
  const yDomain: [number, number] = [Math.max(0, low - pad), high + pad];

  return (
    <div className={cn("min-w-0", className)}>
      <AreaChart
        aria-label={`Monthly recurring revenue, last ${label}`}
        data={points}
        height={HEIGHT}
        locale="en-US"
        summary={`Revenue ${direction} over the last ${label}.`}
        valueFormat={{
          currency: "USD",
          maximumFractionDigits: 0,
          style: "currency",
        }}
        xDataKey="label"
        yDomain={yDomain}
      >
        <ChartGrid />
        <Area dataKey="value" fadeBottom={80} name="MRR" />
        <ChartXAxis numTicks={{ base: 4, md: 7 }} />
        <ChartYAxis numTicks={4} />
        <ChartTooltip />
      </AreaChart>
    </div>
  );
};

export default RevenueChart;
