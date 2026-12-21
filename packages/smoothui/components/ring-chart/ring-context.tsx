"use client";

import type {
  ChartColor,
  ChartFormatters,
  ChartMessages,
  ChartMotion,
  ChartPatternPreset,
} from "@repo/smoothui/components/chart";
import type { PolarChartMessages } from "@repo/smoothui/components/polar-chart";
import * as React from "react";

/** One ring: progress of a value towards its maximum. */
export interface RingDatum {
  /** Role of the ring. Defaults to the palette position. */
  color?: ChartColor;
  label: string;
  /** Value of a full ring. */
  maxValue: number;
  /** Pattern drawn over the progress arc in its colour. */
  pattern?: ChartPatternPreset;
  /** Current value. */
  value: number;
}

/** Radii of one ring, in pixels. */
export interface RingGeometry {
  index: number;
  innerRadius: number;
  outerRadius: number;
}

export interface RingContextValue {
  activeIndex: number | null;
  chartId: string;
  colorFor: (index: number) => ChartColor;
  data: RingDatum[];
  /** Progress drawn this frame, 0 to 1 per ring: the reveal and the data morph applied. */
  drawnProgress: number[];
  endAngle: number;
  format: ChartFormatters;
  interactive: boolean;
  messages: ChartMessages & PolarChartMessages;
  motion: ChartMotion;
  /** Final progress per ring, 0 to 1. */
  progress: number[];
  revealProgress: number;
  /** Ring 0 is the outermost. */
  rings: RingGeometry[];
  setActiveIndex: (index: number | null) => void;
  startAngle: number;
  /** Ring width after the chart scaled to fit, in pixels. */
  strokeWidth: number;
  /** Sum of the values. */
  total: number;
}

const RingContext = React.createContext<RingContextValue | null>(null);

export const RingProvider = RingContext.Provider;

/** Everything a part of a RingChart needs. Throws outside one. */
export function useRing(): RingContextValue {
  const value = React.useContext(RingContext);
  if (!value) {
    throw new Error("useRing must be used inside RingChart.");
  }
  return value;
}

/** Progress of a ring, clamped to 0–1. */
export function ringFraction(datum: RingDatum | undefined): number {
  if (!datum) {
    return 0;
  }
  const max = Number(datum.maxValue);
  const value = Number(datum.value);
  if (!Number.isFinite(max) || max <= 0 || !Number.isFinite(value)) {
    return 0;
  }
  return Math.min(1, Math.max(0, value / max));
}
