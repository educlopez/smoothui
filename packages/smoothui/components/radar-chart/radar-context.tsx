"use client";

import type {
  ChartColor,
  ChartFormatters,
  ChartMessages,
  ChartMotion,
} from "@repo/smoothui/components/chart";
import type { PolarChartMessages } from "@repo/smoothui/components/polar-chart";
import * as React from "react";

/** One axis of a radar chart. */
export interface RadarMetric {
  /** Key of the metric in each series' `values`. */
  key: string;
  /** Label at the end of the axis. */
  label: string;
}

/** One series: a polygon with a value per metric. */
export interface RadarDatum {
  /** Role of the series. Defaults to the palette position. */
  color?: ChartColor;
  label: string;
  /** Metric key → value, from 0 to the chart's `maxValue`. */
  values: Record<string, number>;
}

export interface RadarContextValue {
  /** The metric the keyboard is on. */
  activeMetric: number | null;
  /** Angle of a metric's axis, 0 at 12 o'clock, clockwise. */
  angleFor: (metricIndex: number) => number;
  chartId: string;
  /** Called by a point's click: locks the series when `lockOnPointClick` is on. */
  clickPoint: (seriesIndex: number, metricKey: string) => void;
  colorFor: (index: number) => ChartColor;
  data: RadarDatum[];
  format: ChartFormatters;
  /** Position of a series' value on a metric, with the reveal applied. */
  getPointPosition: (
    seriesIndex: number,
    metricKey: string,
  ) => { x: number; y: number };
  /** The active series. */
  hoveredIndex: number | null;
  interactive: boolean;
  levels: number;
  maxValue: number;
  messages: ChartMessages & PolarChartMessages;
  metrics: RadarMetric[];
  motion: ChartMotion;
  /** Radius of the outermost level, in pixels. */
  radius: number;
  revealProgress: number;
  setActiveMetric: (index: number | null) => void;
  /** Asks to make a series active, honouring the hover delay and the click lock. */
  setHoveredIndex: (index: number | null) => void;
  /** Available horizontal space for labels, including the plot margins. */
  width?: number;
}

const RadarContext = React.createContext<RadarContextValue | null>(null);

export const RadarProvider = RadarContext.Provider;

/** Everything a part of a RadarChart needs. Throws outside one. */
export function useRadar(): RadarContextValue {
  const value = React.useContext(RadarContext);
  if (!value) {
    throw new Error("useRadar must be used inside RadarChart.");
  }
  return value;
}
