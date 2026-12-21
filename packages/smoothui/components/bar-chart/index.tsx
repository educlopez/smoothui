"use client";

import {
  CartesianChart,
  type CartesianChartProps,
  type CartesianChartShellOptions,
  flattenChartChildren,
  useChartFormat,
} from "@repo/smoothui/components/chart";
import * as React from "react";
import {
  BarExtent,
  type BarExtentReader,
  type BarLayout,
  BarLayoutProvider,
  type BarSquareSnap,
} from "./bar-context";
import type { BarChartMessages } from "./bar-messages";

/**
 * Bars for categories, vertical or horizontal, grouped or stacked, composed from Bar parts, axes, grid, tooltip and legend; lollipop, squares, whisker and depth variants come as parts of the family.
 * Comparing a value across categories or a few periods. Choose LineChart for a long ordered series, PieChart or RingChart for parts of one whole, WaterfallChart for how a total builds up.
 */
export interface BarChartProps extends Omit<
  CartesianChartProps,
  "xDataKey" | "messages"
> {
  /** Gap between bar groups as a share of the band, 0–1. Defaults to 0.2. */
  barGap?: number;
  /** Fixed bar thickness in pixels. Unset, bars fill the band. */
  barWidth?: number;
  /** Replaces any of the English strings: the shared chart ones plus the bar family's (waterfall and box plot labels). */
  messages?: CartesianChartProps["messages"] & Partial<BarChartMessages>;
  /** `vertical` bars rise from the category axis at the bottom; `horizontal` bars run right from categories on the
   * left. Defaults to `vertical`. */
  orientation?: "vertical" | "horizontal";
  /** Square-column settings shared with `BarSquares` (its `squareGap`, `groupGap` and `squareFit` defaults). */
  squareSnap?: BarSquareSnap;
  /** Gap between stacked segments in pixels. Defaults to 0. */
  stackGap?: number;
  /** Key of the category of each row. Defaults to `name`. */
  xDataKey?: string;
}

const LABEL_CHAR_WIDTH = 7;
const CATEGORY_AXIS_GAP = 16;

interface ExtentAware {
  barCategoryAxis?: boolean;
  barExtentKeys?: BarExtentReader;
}

/**
 * A bar chart: one `Bar` child per measure, grouped side by side, or stacked with `stacked`. Categories run along x
 * (or down y with `orientation="horizontal"`); negative values grow the other way from zero. Pointer and keyboard
 * explore it a category at a time, and the other bars dim.
 */
export function BarChart(props: BarChartProps) {
  return <BarChartRoot {...props} chartName="bar-chart" />;
}

/** The shared root of BarChart, WaterfallChart and BoxPlotChart; `chartName` is written to `data-chart`. */
export function BarChartRoot({
  chartName,
  xDataKey = "name",
  barGap = 0.2,
  barWidth,
  orientation = "vertical",
  stackGap = 0,
  squareSnap,
  margin,
  children,
  data,
  announceValues,
  ...props
}: BarChartProps & {
  chartName: string;
  announceValues?: CartesianChartShellOptions["announceValues"];
}) {
  const format = useChartFormat({
    formatX: props.formatX,
    xFormat: props.xFormat,
  });
  const elements = flattenChartChildren(children);

  // Overlays that widen the value axis (whiskers, ticks) become invisible extent series at the end, so the palette
  // positions of the real series do not move.
  const extents: React.ReactElement[] = [];
  let categoryAxis = false;
  elements.forEach((element, i) => {
    const type = element.type as ExtentAware;
    if (type?.barCategoryAxis) {
      categoryAxis = true;
    }
    const keys =
      type
        ?.barExtentKeys?.(element.props as Record<string, unknown>)
        .filter(Boolean) ?? [];
    if (!keys.length) {
      return;
    }
    extents.push(
      <BarExtent
        // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no stable id
        key={`bar-extent-${i}`}
        dataKey={keys[0]}
        extentA={keys[1]}
        extentB={keys[2]}
        extentC={keys[3]}
        hideFromTooltip
      />,
    );
  });

  // Horizontal bars put the category labels on the left: make room for the longest one.
  const rows = Array.isArray(data) ? data : [];
  let resolvedMargin = margin;
  if (
    orientation === "horizontal" &&
    categoryAxis &&
    margin?.left === undefined
  ) {
    const longest = rows.reduce<number>((max, row) => {
      const v = row[xDataKey];
      const text =
        v instanceof Date || typeof v === "number" || typeof v === "string"
          ? format.x(v)
          : String(v ?? "");
      return Math.max(max, text.length);
    }, 1);
    resolvedMargin = {
      ...margin,
      left: 8 + Math.min(160, longest * LABEL_CHAR_WIDTH) + CATEGORY_AXIS_GAP,
    };
  }

  const layout = React.useMemo<BarLayout>(
    () => ({ barWidth, squareSnap, stackGap }),
    [barWidth, stackGap, squareSnap],
  );

  return (
    <BarLayoutProvider value={layout}>
      <CartesianChart
        {...props}
        data={rows}
        xDataKey={xDataKey}
        margin={resolvedMargin}
        options={{
          announceValues,
          bandPadding: Math.min(0.95, Math.max(0, barGap)),
          name: chartName,
          orientation,
          skeleton: "bars",
          xScale: "band",
        }}
      >
        {children}
        {extents}
      </CartesianChart>
    </BarLayoutProvider>
  );
}

export interface BarChartLoadingProps extends Omit<
  BarChartProps,
  "data" | "status" | "children"
> {
  data?: BarChartProps["data"];
}

/** A bar chart that is still loading: the bar skeleton at the chart's own size, before any data exists. */
export function BarChartLoading({ data = [], ...props }: BarChartLoadingProps) {
  return <BarChart {...props} data={data} status="loading" />;
}

export type { BarDitherOptions, BarProps } from "./bar";
// Parts of the family, so one install brings the whole chart.
export { Bar, useRowColor } from "./bar";
export type { BarXAxisProps, BarYAxisProps } from "./bar-axes";
export { BarXAxis, BarYAxis } from "./bar-axes";
export {
  BarExtent,
  BarLayoutProvider,
  useBarLayout,
  withDefaultSeries,
} from "./bar-context";
export type {
  BarDepthBackProps,
  BarDepthConfig,
  BarDepthFrontProps,
  BarDepthProviderProps,
  BarDepthSegment,
  BarPulseProps,
} from "./bar-depth";
export {
  BarDepthBack,
  BarDepthFront,
  BarDepthProvider,
  BarPulse,
} from "./bar-depth";
export { toFiniteNumber } from "./bar-geometry";
export type { BarLollipopProps } from "./bar-lollipop";
export { BarLollipop } from "./bar-lollipop";
export type { BarChartMessages } from "./bar-messages";
export { barChartMessages, useBarChartMessages } from "./bar-messages";
export type { BarColumnTrackProps, BarSquaresProps } from "./bar-squares";
export { BarColumnTrack, BarSquares, squareColumn } from "./bar-squares";
export type { BarTickProps, BarWhiskerProps } from "./bar-whisker";
export { BarTick, BarWhisker } from "./bar-whisker";

export default BarChart;
