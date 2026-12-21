"use client";

import {
  Bar,
  type BarChartMessages,
  type BarChartProps,
  BarChartRoot,
  type BarProps,
  BarTick,
  BarWhisker,
  useBarChartMessages,
  withDefaultSeries,
} from "@repo/smoothui/components/bar-chart";
import type {
  ChartColor,
  ChartTooltipPoint,
  ChartTooltipRow,
} from "@repo/smoothui/components/chart";
import * as React from "react";
import { type BoxPlotOptions, boxPlotData } from "./box-plot-data";

/**
 * The spread of a measure per category: median, quartiles, whiskers and outliers, computed from the raw values or passed as a summary.
 * Comparing distributions, not single values, across a few categories. Choose ScatterChart to show every point, BarChart for one value per category.
 */
export interface BoxPlotChartProps
  extends Omit<BarChartProps, "stacked" | "stackOffset">, BoxPlotOptions {
  /** Role of the default boxes. Defaults to `chart-1`. */
  color?: ChartColor;
  /** Ordered-dither cells in the default boxes, with `Bar`'s `BarDitherOptions`: dense at the base, thinning toward the tip. */
  dither?: BarProps["dither"];
  /** Paint of the default boxes instead of its role, such as `url(#id)` of a `ChartDitherPattern` or `PatternPreset`. */
  fill?: string;
  /** Pattern over the default boxes. */
  pattern?: BarProps["pattern"];
}

/**
 * A box plot: how values spread in each group. Rows of raw samples go through `boxPlotData`; each box runs from the
 * first to the third quartile with a median line, whiskers and outlier dots. Without series children it draws the
 * three layers itself (whisker, box, median); pass `BarWhisker`, `Bar` and `BarTick` to style or group them.
 */
export function BoxPlotChart({
  data,
  valuesKey,
  whisker,
  color = "chart-1",
  children,
  dither,
  fill,
  pattern,
  ...props
}: BoxPlotChartProps) {
  const messages = useBarChartMessages(props.messages);
  const rows = React.useMemo(
    () => boxPlotData(Array.isArray(data) ? data : [], { valuesKey, whisker }),
    [data, valuesKey, whisker],
  );
  // The bar spans Q1 to Q3; the live region reads the whole five-number summary.
  const announceValues = React.useCallback(
    (d: Record<string, unknown>) =>
      (
        [
          ["boxMax", messages.boxMax],
          ["boxQ3", messages.boxQ3],
          ["boxMedian", messages.boxMedian],
          ["boxQ1", messages.boxQ1],
          ["boxMin", messages.boxMin],
        ] as const
      ).map(([key, label]) => {
        const v = Number(d[key]);
        return {
          label,
          value:
            d[key] === null || d[key] === undefined || !Number.isFinite(v)
              ? null
              : v,
        };
      }),
    [messages],
  );
  return (
    <BarChartRoot
      {...props}
      data={rows}
      chartName="box-plot-chart"
      announceValues={announceValues}
    >
      {withDefaultSeries(
        children,
        <>
          <BarWhisker
            lowKey="boxMin"
            highKey="boxMax"
            outliersKey="boxOutliers"
          />
          <Bar
            dataKey="boxQ3"
            baseKey="boxQ1"
            name={messages.boxQ3}
            color={color}
            dither={dither}
            fill={fill}
            lineCap={4}
            pattern={pattern}
          />
          <BarTick valueKey="boxMedian" />
        </>,
      )}
    </BarChartRoot>
  );
}

/** `ChartTooltip rows` for a box plot: max, Q3, median, Q1 and min of the active box. */
export function useBoxPlotTooltipRows(
  color: ChartColor = "chart-1",
  /** The same `messages` the chart takes, for the row labels. */
  overrides?: Partial<BarChartMessages>,
): (point: ChartTooltipPoint) => ChartTooltipRow[] {
  const messages = useBarChartMessages(overrides);
  return React.useCallback(
    (point: ChartTooltipPoint) =>
      (
        [
          ["boxMax", messages.boxMax],
          ["boxQ3", messages.boxQ3],
          ["boxMedian", messages.boxMedian],
          ["boxQ1", messages.boxQ1],
          ["boxMin", messages.boxMin],
        ] as const
      ).map(([key, label]) => {
        const v = Number(point.datum[key]);
        return { color, key, label, value: Number.isFinite(v) ? v : null };
      }),
    [messages, color],
  );
}

export default BoxPlotChart;
