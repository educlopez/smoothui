"use client";

import {
  CartesianChart,
  type CartesianChartProps,
  chartRoleOf,
} from "@repo/smoothui/components/chart";
import {
  hasContinuousX,
  insetXDomain,
  normalizeScatterFamilyChildren,
  type ScatterFamilyMessages,
  useScatterFamilyMessages,
} from "@repo/smoothui/components/scatter-chart";
import * as React from "react";
import {
  type ComposedBarLayout,
  ComposedBarLayoutContext,
} from "./composed-bar";

/**
 * Bars and lines on one cartesian plot, with a second value axis when the units differ.
 * Two related measures that read best as different marks, such as volume as bars and a rate as a line. Keep to two measures; past that, use small multiples.
 */
export interface ComposedChartProps extends Omit<
  CartesianChartProps,
  "messages"
> {
  /**
   * With any `SeriesBar` or `Candlestick`, inset the x axis by half a row on each side so the first and last columns clear the plot
   * edges; lines and points share the inset axis and stay centred on their columns. Defaults to true.
   */
  barEdgeInset?: boolean;
  /** Gap between the `SeriesBar` columns of one row, in pixels. Defaults to 4. */
  barGap?: number;
  /** Fixed width of every `SeriesBar` column, in pixels. */
  barSize?: number;
  /** Largest width of a `SeriesBar` column, in pixels. */
  maxBarSize?: number;
  /** Replaces any of the English strings: the shared chart ones plus the price and profit/loss names. */
  messages?: CartesianChartProps["messages"] & Partial<ScatterFamilyMessages>;
  /** Gap between stacked segments, in pixels, with `stacked`. Defaults to 0. */
  stackGap?: number;
}

/**
 * One chart for several kinds of marks on one shared axis: `SeriesBar`, `Line`, `Area`, `Scatter`, `Candlestick` and
 * `ProfitLossLine` children, each on the value axis its `yAxisId` names, with one tooltip and one grid.
 */
export function ComposedChart({
  barSize,
  maxBarSize,
  barGap = 4,
  stackGap = 0,
  barEdgeInset = true,
  children,
  data,
  xDataKey = "date",
  xDomain,
  ...props
}: ComposedChartProps) {
  const messages = useScatterFamilyMessages(props.messages);
  const rows = React.useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const normalized = React.useMemo(
    () =>
      normalizeScatterFamilyChildren(children, { candleName: messages.close }),
    [children, messages.close],
  );
  const hasBars = normalized.some((el) => {
    const kind = chartRoleOf(el)?.series;
    return kind === "bar" || kind === "candlestick";
  });
  const continuous = hasContinuousX(rows, xDataKey);
  const insetDomain = React.useMemo(
    () =>
      !xDomain && hasBars && barEdgeInset && continuous
        ? insetXDomain(rows, xDataKey, 0.5)
        : undefined,
    [xDomain, hasBars, barEdgeInset, continuous, rows, xDataKey],
  );
  const layout = React.useMemo<ComposedBarLayout>(
    () => ({ barGap, barSize, maxBarSize, stackGap }),
    [barSize, maxBarSize, barGap, stackGap],
  );
  return (
    <ComposedBarLayoutContext.Provider value={layout}>
      <CartesianChart
        {...props}
        data={rows}
        xDataKey={xDataKey}
        xDomain={xDomain ?? insetDomain}
        options={{
          bandOuterPadding:
            hasBars && barEdgeInset && !continuous ? 0.5 : undefined,
          name: "composed-chart",
          skeleton: hasBars ? "bars" : "line",
        }}
      >
        {normalized}
      </CartesianChart>
    </ComposedBarLayoutContext.Provider>
  );
}

// Parts of the family, so one install brings the whole chart.
export { Area, type AreaProps } from "@repo/smoothui/components/area-chart";
export { Line, type LineProps } from "@repo/smoothui/components/line-chart";
export {
  Scatter,
  type ScatterProps,
} from "@repo/smoothui/components/scatter-chart";
export type { ComposedBarLayout, SeriesBarProps } from "./composed-bar";
export { SeriesBar } from "./composed-bar";

export default ComposedChart;
