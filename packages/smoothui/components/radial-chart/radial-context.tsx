"use client";

import type {
  ChartFormatters,
  ChartMotion,
  ChartPatternPreset,
} from "@repo/smoothui/components/chart";
import {
  type ChartColor,
  chartColorVar,
  paletteColor,
} from "@repo/smoothui/components/chart";
import type { MotionValue } from "motion";
import * as React from "react";

/** One measure drawn by the layers of a RadialChart. */
export interface RadialSeries {
  /** Role of the marks. Defaults to the palette position of the series. */
  color?: ChartColor;
  /** Datum key holding the series value. */
  dataKey: string;
  /** Tint the legend total with the series colour. Defaults to false. */
  emphasize?: boolean;
  /** Legend and centre label. Defaults to `dataKey`. */
  label?: string;
  /** Base opacity of the series' marks. Defaults to 1. */
  opacity?: number;
  /** Pattern drawn over the colour in bars, rings and areas. */
  pattern?: ChartPatternPreset;
  /** Opacity at the band base, rising to full outward. Defaults to 1. */
  rampFrom?: number;
}

/** A series after defaults: label, colour role and position are always set. */
export interface ResolvedRadialSeries extends RadialSeries {
  color: ChartColor;
  index: number;
  label: string;
  opacity: number;
  rampFrom: number;
}

/** Ring radii as fractions of the chart radius. */
export interface RadialLayout {
  axisLabel: number;
  /** Value base. */
  bandInner: number;
  /** Value top. */
  bandOuter: number;
  /** The hole. */
  center: number;
  scrubberOuter: number;
  tickInner: number;
  tickMajorOuter: number;
  tickMinorOuter: number;
}

export const defaultRadialLayout: RadialLayout = {
  axisLabel: 0.885,
  bandInner: 0.408,
  bandOuter: 0.83,
  center: 0.37,
  scrubberOuter: 0.895,
  tickInner: 0.38,
  tickMajorOuter: 0.405,
  tickMinorOuter: 0.393,
};

export type RadialAngleType = "clock" | "band" | "time";
export type RadialOrientation = "radial" | "angular";

export interface RadialChartContextValue {
  /** Bin under an angle (degrees), or null outside a partial arc. */
  angleToBin: (angle: number) => number | null;
  angleType: RadialAngleType;
  /** Centre angle of a bin, in degrees. */
  binAngle: (index: number) => number;
  binCount: number;
  binEndAngle: (index: number) => number;
  /** Label of a bin, as the axis and announcement write it. */
  binLabel: (index: number) => string;
  binStartAngle: (index: number) => number;
  centerRadius: number;
  chartId: string;
  /** Animated crosshair angle (degrees): the scrubber draws it, line markers and active dots ride it. */
  crosshairAngle: MotionValue<number>;
  /** Centre of the circle, in pixels from the stage's top left. */
  cx: number;
  cy: number;
  data: Record<string, unknown>[];
  endAngle: number;
  format: ChartFormatters;
  /** Angle at a fraction (0–1) of the arc. */
  fractionToAngle: (fraction: number) => number;
  /** True when the arc is a full turn. */
  fullCircle: boolean;
  /** True for bins after the last bin with data, when the chart tracks now. */
  futureBins: boolean[];
  height: number;
  hoveredIndex: number | null;
  hoveredSeries: string | null;
  /** Value base radius (`layout.bandInner`). */
  innerRadius: number;
  layout: RadialLayout;
  /** Value base (`minValue`), resolved. */
  minValue: number;
  motion: ChartMotion;
  nowIndex: number | null;
  orientation: RadialOrientation;
  /** Value top radius (`layout.bandOuter`). */
  outerRadius: number;
  /** Chart radius in pixels; the layout fractions multiply it. */
  radius: number;
  /** Clip path sweeping the arc in with the reveal. */
  revealClipId: string;
  revealed: boolean;
  /** 0 → 1 while the marks first appear; 1 at rest. */
  revealProgress: number;
  /** Inner and outer radius of ring `index` on angular charts. */
  ringBand: (index: number) => [number, number];
  series: ResolvedRadialSeries[];
  /** Spring the crosshair uses; the scrubber sets it from its `spring` prop. */
  setCrosshairSpring: (spring: RadialSpringOptions) => void;
  setHoveredIndex: (index: number | null) => void;
  setHoveredSeries: (key: string | null) => void;
  /** Largest per-bin sum of the series (present bins), plus `extraKeys` maxima. */
  stackedMax: (extraKeys?: (string | undefined)[]) => number;
  startAngle: number;
  /** Angle of a time (Date or ms) on a time chart. */
  timeToAngle: (time: Date | number) => number;
  /** Per-series sums over present bins. */
  totals: Record<string, number>;
  trackNow: boolean;
  /** Shared value domain, or null when every layer scales itself. */
  valueDomain: [number, number] | null;
  /** Largest single value of the series and `extraKeys`. */
  valueMax: (extraKeys?: (string | undefined)[]) => number;
  /** Value → radius with the shared domain, or with `fallbackMax` when the chart has none. */
  valueScale: (value: number, fallbackMax?: number) => number;
  /** Value → angle on angular charts. */
  valueToAngle: (value: number, maxOverride?: number) => number;
  width: number;
  xDataKey: string;
}

/** Spring options for moving parts. */
export interface RadialSpringOptions {
  damping?: number;
  mass?: number;
  stiffness?: number;
}

const RadialChartContext = React.createContext<RadialChartContextValue | null>(
  null,
);

export const RadialChartProvider = RadialChartContext.Provider;

/** Everything a radial layer needs. Throws outside a RadialChart. */
export function useRadialChart(): RadialChartContextValue {
  const value = React.useContext(RadialChartContext);
  if (!value) {
    throw new Error("useRadialChart must be used inside a RadialChart.");
  }
  return value;
}

/** Where a RadialChart routes a child: the SVG group (default), the HTML hole or below the chart. */
export type RadialPart = "svg" | "center" | "legend";

export type RadialPartComponent<P> = React.FC<P> & { radialPart?: RadialPart };

/** Marks a component with the place the RadialChart renders it. Returns the same component. */
export function withRadialPart<P>(
  component: React.FC<P>,
  part: RadialPart,
): RadialPartComponent<P> {
  const marked = component as RadialPartComponent<P>;
  marked.radialPart = part;
  return marked;
}

export function radialPartOf(element: React.ReactElement): RadialPart {
  const type = element.type as { radialPart?: RadialPart };
  return (
    (typeof type === "function" || typeof type === "object"
      ? type?.radialPart
      : undefined) ?? "svg"
  );
}

/** CSS value of a series' role (palette slot for its position when unset). */
export function radialSeriesColor(
  color: ChartColor | undefined,
  index: number,
): string {
  return chartColorVar(color, index);
}

export function resolveRadialSeries(
  series: RadialSeries[],
): ResolvedRadialSeries[] {
  return series.map((s, index) => ({
    ...s,
    color: s.color ?? paletteColor(index),
    index,
    label: s.label ?? s.dataKey,
    opacity: s.opacity ?? 1,
    rampFrom: s.rampFrom ?? 1,
  }));
}

/** Opacity of a series' marks while a legend item may be hovered. */
export function seriesOpacity(
  chart: Pick<RadialChartContextValue, "hoveredSeries">,
  key: string,
  base: number,
  faded: number,
): number {
  if (chart.hoveredSeries === null || chart.hoveredSeries === key) {
    return base;
  }
  return base * faded;
}

/** Time of a datum key on a time chart, in ms (Date, ms or ISO string). */
export function radialTimeOf(value: unknown): number | null {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value.getTime();
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === "string") {
    const t = Date.parse(value);
    return Number.isNaN(t) ? null : t;
  }
  return null;
}
