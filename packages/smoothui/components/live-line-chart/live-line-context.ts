"use client";

import type {
  ChartFormatters,
  ChartMargin,
} from "@repo/smoothui/components/chart";
import type { ScaleLinear } from "d3-scale";
import * as React from "react";

/** One streamed reading: `time` in Unix seconds and its value (under `value`, or the chart's `dataKey`). */
export interface LiveLinePoint {
  time: number;
  value?: number;
  [key: string]: unknown;
}

/** Short-term direction of a live line. */
export type LiveMomentum = "up" | "down" | "flat";

export interface LiveLineChartContextValue {
  chartId: string;
  data: LiveLinePoint[];
  dataKey: string;
  /** The value drawn at the tip: it glides toward the latest value. */
  displayValue: number;
  format: ChartFormatters;
  height: number;
  innerHeight: number;
  innerWidth: number;
  margin: ChartMargin;
  momentum: LiveMomentum;
  /** The moment at the right end of the line, in Unix seconds. */
  now: number;
  /** HTML layer over the plot, for the value badge. */
  overlay: HTMLDivElement | null;
  /** 0 → 1 phase of the pulse while the chart runs; null when it is still. */
  pulsePhase: number | null;
  running: boolean;
  /** Seconds between two x ticks. */
  tickUnit: number;
  width: number;
  window: number;
  xScale: ScaleLinear<number, number>;
  yScale: ScaleLinear<number, number>;
}

const LiveLineChartContext =
  React.createContext<LiveLineChartContextValue | null>(null);

/** Everything a part of a live line chart needs. Throws outside `LiveLineChart`. */
export function useLiveLineChart(): LiveLineChartContextValue {
  const value = React.useContext(LiveLineChartContext);
  if (!value) {
    throw new Error("useLiveLineChart must be used inside a LiveLineChart.");
  }
  return value;
}

/** Marker the parts set so the root can size its margins without importing them. */
export type LiveChartPartRole = "line" | "x-axis" | "y-axis" | "grid";

export const LiveLineChartProvider = LiveLineChartContext.Provider;
