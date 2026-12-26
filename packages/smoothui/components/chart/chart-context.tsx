"use client";

import type { ScaleLinear } from "d3-scale";
import * as React from "react";
import type { ChartColor } from "./chart-colors";
import type { ChartFormatters, ChartXValue } from "./chart-format";
import type { ChartMotion } from "./chart-motion";
import type { ChartStatus } from "./chart-state";

/** One row of chart data. */
export type ChartDatum = Record<string, unknown>;

/** Space around the plot, in pixels. */
export interface ChartMargin {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

/** What a series child is, so the root can size the value axis and stack. */
export type ChartSeriesKind =
  | "line"
  | "area"
  | "bar"
  | "scatter"
  | "band"
  | "candlestick"
  | "other";

/** A series child as the root sees it, in child order. */
export interface ChartSeriesDescriptor {
  /** Role after the position default is applied. */
  color: ChartColor;
  /** Role of one value, for a series whose colour depends on it (a profit/loss line); the tooltip swatch and dot
   * follow it. */
  colorAt?: (value: number) => ChartColor;
  /** Every role the series paints with, for a split legend swatch. Unset uses `color`. */
  colors?: ChartColor[];
  /** Extra keys whose values widen the value domain (bands, ranges, candles). */
  extentKeys: string[];
  /** Hidden from the tooltip and the announcement. */
  hideFromTooltip: boolean;
  /** Position among the series, from 0. */
  index: number;
  /** The data key, unique per chart. */
  key: string;
  kind: ChartSeriesKind;
  /** Display name: the series' `name`, else its key. */
  name: string;
  /** Takes part in stacking when the root stacks. */
  stackable: boolean;
  /** Value-axis group. `left` by default. */
  yAxisId: string;
}

/** How the category axis is scaled. */
export type ChartXKind = "time" | "linear" | "point" | "band";

export interface CartesianChartContextValue {
  activeIndex: number | null;
  /** Width of one band (band scales), else the gap between rows. */
  bandWidth: number;
  /** Pixel of row `index` along the category axis (band centre for band scales). */
  categoryAt: (index: number) => number;
  /** Pixel of a category value along the category axis (dates and numbers between rows too). */
  categoryPixel: (value: ChartXValue) => number;
  chartId: string;
  data: ChartDatum[];
  format: ChartFormatters;
  height: number;
  innerHeight: number;
  innerWidth: number;
  margin: ChartMargin;
  motion: ChartMotion;
  /** `vertical`: categories along x, values up y (default). `horizontal`: categories down y, values along x. */
  orientation: "vertical" | "horizontal";
  /** HTML layer above the SVG, for tooltips and labels; null until mounted. */
  overlay: HTMLDivElement | null;
  /** Id of the clip path of the plot rectangle (brush zoom, overflow). */
  plotClipId: string;
  /** An x axis whose labels break onto `lines` lines asks the root for room below the plot. Ignored when the
   * consumer sets `margin.bottom`. */
  reserveXAxisLines?: (lines: number) => void;
  /** Id of the clip path that reveals the series layer. Series wrap themselves in it. */
  revealClipId: string;
  /** 0 → 1 while the marks first appear; 1 at rest. */
  revealProgress: number;
  series: ChartSeriesDescriptor[];
  seriesFor: (key: string) => ChartSeriesDescriptor | undefined;
  setActiveIndex: (index: number | null) => void;
  stacked: boolean;
  /** Lower and upper edge of a stacked series at a row (equal to [0, value] when not stacked). */
  stackOf: (key: string, index: number) => [number, number] | null;
  stackOffset: "none" | "expand";
  status: ChartStatus;
  /** Pixel position of row `index` at `value`, already oriented. */
  toPixel: (
    index: number,
    value: number,
    yAxisId?: string,
  ) => { x: number; y: number };
  /** Raw value of a series at a row; null when missing. */
  valueOf: (key: string, index: number) => number | null;
  /** Value scale per axis id; `valueScale("left")` maps a value to its pixel along the value axis. */
  valueScale: (yAxisId?: string) => ScaleLinear<number, number>;
  width: number;
  xDataKey: string;
  xKind: ChartXKind;
  /** Category of each row, in data order. */
  xValues: ChartXValue[];
  /** Ids of the value axes in use. */
  yAxisIds: string[];
}

const CartesianChartContext =
  React.createContext<CartesianChartContextValue | null>(null);

export const CartesianChartProvider = CartesianChartContext.Provider;

/**
 * Everything a part of a cartesian chart needs: sizes, scales, data, series, the active point and formatters. Throws
 * outside a chart, so a misplaced child fails loudly in development.
 */
export function useChart(): CartesianChartContextValue {
  const value = React.useContext(CartesianChartContext);
  if (!value) {
    throw new Error(
      "useChart must be used inside a chart root such as LineChart or AreaChart.",
    );
  }
  return value;
}

/** Same as `useChart`, or null outside a chart (for parts that also work on their own). */
export function useOptionalChart(): CartesianChartContextValue | null {
  return React.useContext(CartesianChartContext);
}

/**
 * Static description of a chart child, read by the root before it renders. A series sets `series`; an axis sets
 * `axis`; a part drawn as HTML (legends, brushes) sets `layer: "html-before" | "html-after"`.
 */
export interface ChartChildRole {
  axis?: "x" | "y";
  /** Role of one value of the series, read from the child's props; see `ChartSeriesDescriptor.colorAt`. */
  colorAt?: (props: Record<string, unknown>, value: number) => ChartColor;
  /** Every role the series paints with, read from the child's props; see `ChartSeriesDescriptor.colors`. */
  colors?: (props: Record<string, unknown>) => ChartColor[];
  /** Extra prop names whose data keys widen the value domain (e.g. `["upperKey", "lowerKey"]`). */
  extentProps?: string[];
  /** Includes keyboard controls in the plot even when point inspection is off. */
  hasControls?: boolean;
  layer?: "svg" | "html-before" | "html-after";
  series?: ChartSeriesKind;
  /** Is it stacked when the root stacks? Defaults to true for areas and bars. */
  stackable?: boolean;
}

/** A component that declares its role to the chart root. */
export type ChartRoleComponent<P> = React.FC<P> & {
  chartRole?: ChartChildRole;
};

/** Marks a component with its chart role. Returns the same component. */
export function withChartRole<P>(
  component: React.FC<P>,
  role: ChartChildRole,
): ChartRoleComponent<P> {
  const marked = component as ChartRoleComponent<P>;
  marked.chartRole = role;
  return marked;
}

/** Children flattened through fragments, keeping only elements. */
export function flattenChartChildren(
  children: React.ReactNode,
): React.ReactElement[] {
  const out: React.ReactElement[] = [];
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) {
      return;
    }
    if (child.type === React.Fragment) {
      out.push(
        ...flattenChartChildren(
          (child.props as { children?: React.ReactNode }).children,
        ),
      );
      return;
    }
    out.push(child);
  });
  return out;
}

/** The role a child declared, if any. */
export function chartRoleOf(
  element: React.ReactElement,
): ChartChildRole | undefined {
  const type = element.type as { chartRole?: ChartChildRole };
  return typeof type === "function" || typeof type === "object"
    ? type?.chartRole
    : undefined;
}
