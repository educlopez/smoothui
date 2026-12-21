"use client";

import {
  Bar,
  type BarChartMessages,
  type BarChartProps,
  BarChartRoot,
  type BarProps,
  useBarChartMessages,
  withDefaultSeries,
} from "@repo/smoothui/components/bar-chart";
import type {
  ChartTooltipPoint,
  ChartTooltipRow,
} from "@repo/smoothui/components/chart";
import * as React from "react";
import { type WaterfallOptions, waterfallData } from "./waterfall-data";

/**
 * How a starting value becomes an end value: each step a floating bar that rises or falls, coloured by increase or decrease, with optional totals.
 * Explaining a change in a total through its contributions: a budget, a margin bridge, a monthly variance. Choose BarChart when the categories are independent.
 */
export interface WaterfallChartProps
  extends Omit<BarChartProps, "stacked" | "stackOffset">, WaterfallOptions {
  /** Ordered-dither cells in the default bars, with `Bar`'s `BarDitherOptions`: dense at the base, thinning toward the tip. */
  dither?: BarProps["dither"];
  /** Paint of the default bars instead of its role, such as `url(#id)` of a `ChartDitherPattern` or `PatternPreset`. */
  fill?: string;
  /** Pattern over the default bars. */
  pattern?: BarProps["pattern"];
}

/**
 * A waterfall: how a starting value becomes an end value one change at a time. Rows go through `waterfallData`;
 * gains rise in the positive role, losses fall in the negative role and totals stand on zero. Without a series child
 * it draws the range bar itself; pass your own `Bar baseKey="waterfallStart" dataKey="waterfallEnd"
 * colorKey="waterfallColor"` to style it.
 */
export function WaterfallChart({
  data,
  valueKey,
  totalKey,
  colors,
  children,
  dither,
  fill,
  pattern,
  ...props
}: WaterfallChartProps) {
  const messages = useBarChartMessages(props.messages);
  const colorsKey = JSON.stringify(colors ?? null);
  const rows = React.useMemo(
    () =>
      waterfallData(Array.isArray(data) ? data : [], {
        colors: colorsKey === "null" ? undefined : JSON.parse(colorsKey),
        totalKey,
        valueKey,
      }),
    [data, valueKey, totalKey, colorsKey],
  );
  // The bar plots the running total; a gain or a loss is announced as its change, a total as the running total.
  const announceValues = React.useCallback(
    (d: Record<string, unknown>) => {
      const end = Number(d.waterfallEnd);
      const start = Number(d.waterfallStart);
      return d.waterfallKind === "total"
        ? [
            {
              label: messages.waterfallTotal,
              value: Number.isFinite(end) ? end : null,
            },
          ]
        : [
            {
              label: messages.waterfallChange,
              value:
                Number.isFinite(end) && Number.isFinite(start)
                  ? end - start
                  : null,
            },
          ];
    },
    [messages],
  );
  return (
    <BarChartRoot
      {...props}
      data={rows}
      chartName="waterfall-chart"
      announceValues={announceValues}
    >
      {withDefaultSeries(
        children,
        <Bar
          dataKey="waterfallEnd"
          baseKey="waterfallStart"
          colorKey="waterfallColor"
          name={messages.waterfallTotal}
          dither={dither}
          fill={fill}
          lineCap={4}
          pattern={pattern}
        />,
      )}
    </BarChartRoot>
  );
}

/**
 * `ChartTooltip rows` for a waterfall: the change for gains and losses, the running total for totals, each in its
 * bar's role.
 */
export function useWaterfallTooltipRows(
  /** The same `messages` the chart takes, for the row labels. */
  overrides?: Partial<BarChartMessages>,
): (point: ChartTooltipPoint) => ChartTooltipRow[] {
  const messages = useBarChartMessages(overrides);
  return React.useCallback(
    (point: ChartTooltipPoint) => {
      const d = point.datum;
      const end = Number(d.waterfallEnd);
      const color = d.waterfallColor as ChartTooltipRow["color"];
      return d.waterfallKind === "total"
        ? [{ color, key: "total", label: messages.waterfallTotal, value: end }]
        : [
            {
              color,
              key: "change",
              label: messages.waterfallChange,
              value: end - Number(d.waterfallStart),
            },
          ];
    },
    [messages],
  );
}

export default WaterfallChart;
