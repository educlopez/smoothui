"use client";

import type {
  ChartColor,
  ChartFormatters,
  ChartMotion,
  ChartPatternPreset,
} from "@repo/smoothui/components/chart";
import * as React from "react";
import type { GanttMessages } from "./gantt-messages";
import type { GanttRow, GanttScaleName, GanttSegment } from "./gantt-scale";

/** How one segment `kind` is painted. Layers paint fill, then pattern, then outline. */
export interface GanttKindConfig {
  /** Escape hatch on the segment element. */
  className?: string;
  /** Solid fill role. With a `pattern`, it becomes a faint wash under it. Unset: the kind's palette position. */
  color?: ChartColor;
  /** Two roles for a left-to-right gradient fill; wins over `color`. */
  gradient?: [ChartColor, ChartColor];
  /** Angle of the gradient in degrees, 0 = left to right. */
  gradientAngle?: number;
  /** Legend and tooltip label. Defaults to the kind key. */
  label?: string;
  /** Fill opacity. */
  opacity?: number;
  /** Pattern drawn over the fill. */
  pattern?: ChartPatternPreset;
  /** Pattern role. Defaults to `color`, else `comparison`. */
  patternColor?: ChartColor;
  /** Pattern tile scale. */
  patternScale?: number;
  /** Line width of line presets. Defaults to 1.25. */
  patternStrokeWidth?: number;
  /** 1px outline role. */
  stroke?: ChartColor;
  strokeStyle?: "solid" | "dashed";
}

/** Segment `kind` to its look; `default` styles segments with no kind. */
export type GanttConfig = Record<string, GanttKindConfig>;

/** A selected bar: its row and the index of its segment. */
export interface GanttSelection {
  rowId: string;
  segment: number;
}

/** Where the pointer is over the rows. */
export interface GanttHover {
  /** Day from today under the pointer (fractional). */
  day: number;
  /** Row index in the data. */
  row: number;
  /** Plot x in pixels. */
  x: number;
}

/** The region a Gantt part is being rendered into. Each part draws only in the regions it belongs to. */
export type GanttLayer =
  | "header"
  | "axis-top"
  | "axis-bottom"
  | "background"
  | "row"
  | "label"
  | "foreground"
  | "overlay";

/** Paint of a kind, resolved for SVG. */
export interface GanttPaint {
  className?: string;
  /** Role used for swatches and the tooltip dot. */
  color: ChartColor;
  /** Fill value (a role, a gradient or none). */
  fill: string;
  fillOpacity: number;
  kind: string;
  label: string;
  /** Pattern fill drawn over `fill`, when the kind has a pattern. */
  patternFill?: string;
  stroke?: string;
  strokeDasharray?: string;
}

export interface GanttContextValue {
  /** The bar the keyboard is on. */
  active: { row: number; segment: number } | null;
  barHeight: number;
  chartId: string;
  config: GanttConfig;
  /** Live connect drag, for the dependency handles. */
  connect: GanttConnectState | null;
  dateAt: (day: number) => Date;
  dayWidth: number;
  /** Ids of the hidden descriptions of each row (dependencies). */
  descriptionId: (rowIndex: number) => string;
  format: ChartFormatters;
  /** Formats a date the short way, in the chart locale. */
  formatDate: (date: Date, options?: Intl.DateTimeFormatOptions) => string;
  /** True when a `GanttTooltip` draws a date pill on the bottom axis. */
  hasDatePill: boolean;
  highlightedKind: string | null;
  /** Range ticks and bands are drawn over: the view plus a margin. */
  horizon: { start: number; end: number };
  hover: GanttHover | null;
  kinds: string[];
  labelsWidth: number;
  messages: GanttMessages;
  motion: ChartMotion;
  paintFor: (kind: string | undefined) => GanttPaint;
  /** Moves the view by a number of days (no-op when not pannable). */
  panBy: (days: number) => void;
  pannable: boolean;
  plotWidth: number;
  /** Back to the scale's range around today. */
  resetView: () => void;
  revealed: boolean;
  /** 0 → 1 while rows wipe in. */
  revealProgress: number;
  rowById: Map<string, GanttRow>;
  /** Calls a part with the reveal clip of a row. */
  rowClipId: (index: number) => string;
  rowHeight: number;
  /** Reveal progress of one row (staggered). */
  rowProgress: (index: number) => number;
  rows: GanttRow[];
  /** Height of all rows together. */
  rowsHeight: number;
  /** Rows rendered, `[start, end)`. */
  rowWindow: { start: number; end: number };
  scale: GanttScaleName;
  scales: GanttScaleName[];
  /** Left and right pixel of a segment, after the gap between adjacent segments. */
  segmentEdges: (
    row: GanttRow,
    segment: GanttSegment,
    gap?: number,
  ) => { x0: number; x1: number };
  selectable: boolean;
  selected: GanttSelection | null;
  setConnect: (state: GanttConnectState | null) => void;
  setHover: (hover: GanttHover | null) => void;
  setRevealed: (revealed: boolean) => void;
  setScale: (scale: GanttScaleName) => void;
  setSelected: (selection: GanttSelection | null) => void;
  /** Day width the view is heading to; tick tiers come and go by it, so they do not flicker during a zoom. */
  targetDayWidth: number;
  today: Date;
  /** Visible range, days from today (tweened). */
  view: { start: number; end: number };
  /** True after a pan or zoom moved the view away from the scale's own range. */
  viewMoved: boolean;
  weekStartsOn: number;
  /** Plot x of a day. */
  x: (day: number) => number;
}

export interface GanttConnectState {
  sourceId: string;
  targetId: string | null;
  x: number;
  y: number;
}

const GanttContext = React.createContext<GanttContextValue | null>(null);
export const GanttProvider = GanttContext.Provider;

/** Everything a Gantt part needs. Throws outside `GanttChart`. */
export function useGantt(): GanttContextValue {
  const value = React.useContext(GanttContext);
  if (!value) {
    throw new Error("useGantt must be used inside GanttChart.");
  }
  return value;
}

/** Same as `useGantt`, or null outside a chart. */
export function useOptionalGantt(): GanttContextValue | null {
  return React.useContext(GanttContext);
}

/** The hovered row, day and plot x, or null. */
export function useGanttHover(): GanttHover | null {
  return useGantt().hover;
}

const LayerContext = React.createContext<GanttLayer | null>(null);
export const GanttLayerProvider = LayerContext.Provider;

/** The region being rendered, or null outside the chart's layered pipeline. */
export function useGanttLayer(): GanttLayer | null {
  return React.useContext(LayerContext);
}

const RowContext = React.createContext<GanttRow | null>(null);
export const GanttRowProvider = RowContext.Provider;

/** The row being rendered, in the `row` and `label` layers. */
export function useGanttRow(): GanttRow | null {
  return React.useContext(RowContext);
}

/** A component the chart renders through its layers. */
export type GanttPartComponent<P> = ((props: P) => React.ReactNode) & {
  ganttPart?: true;
};

/** Marks a component as a Gantt part: the root renders it once per layer instead of once above the chart. */
export function ganttPart<P>(
  component: (props: P) => React.ReactNode,
): GanttPartComponent<P> {
  const marked = component as GanttPartComponent<P>;
  marked.ganttPart = true;
  return marked;
}

export function isGanttPart(element: React.ReactElement): boolean {
  const type = element.type as { ganttPart?: boolean };
  return (
    (typeof type === "function" || typeof type === "object") &&
    type?.ganttPart === true
  );
}
