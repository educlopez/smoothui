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

/** One slice of a pie or donut. */
export interface PieDatum {
  /** Role of the slice. Defaults to the palette position. */
  color?: ChartColor;
  /** Set on the slice that groups the smallest ones. */
  isOther?: boolean;
  /** Name of the slice, in the centre, the legend and announcements. */
  label: string;
  /** Pattern drawn over the slice in its colour. */
  pattern?: ChartPatternPreset;
  /** Size of the slice; negative values count as zero. */
  value: number;
}

/** Angles of one slice, in radians, 0 at 12 o'clock and clockwise. */
export interface PieArcGeometry {
  endAngle: number;
  index: number;
  startAngle: number;
}

export interface PieContextValue {
  activeIndex: number | null;
  /** Final angles of each slice. */
  arcs: PieArcGeometry[];
  chartId: string;
  colorFor: (index: number) => ChartColor;
  cornerRadius: number;
  /** Slices after grouping. */
  data: PieDatum[];
  /** Angles drawn this frame: the reveal and the data morph applied. */
  drawn: PieArcGeometry[];
  endAngle: number;
  format: ChartFormatters;
  hoverOffset: number;
  innerRadius: number;
  interactive: boolean;
  messages: ChartMessages & PolarChartMessages;
  motion: ChartMotion;
  padAngle: number;
  radius: number;
  revealProgress: number;
  setActiveIndex: (index: number | null) => void;
  startAngle: number;
  total: number;
}

const PieContext = React.createContext<PieContextValue | null>(null);

export const PieProvider = PieContext.Provider;

/** Everything a part of a PieChart needs. Throws outside one. */
export function usePie(): PieContextValue {
  const value = React.useContext(PieContext);
  if (!value) {
    throw new Error("usePie must be used inside PieChart.");
  }
  return value;
}

/**
 * At most `maxSlices` slices: the `maxSlices - 1` largest keep their place, in data order, and the
 * rest become one `Other` slice at the end. Returns the data unchanged when it already fits.
 */
export function groupPieData(
  data: readonly PieDatum[],
  maxSlices = 5,
  otherLabel = "Other",
): PieDatum[] {
  const rows = Array.isArray(data) ? data : [];
  const limit = Math.max(2, Math.floor(maxSlices));
  if (rows.length <= limit) {
    return [...rows];
  }
  const keep = new Set(
    rows
      .map((row, index) => ({
        index,
        value: Math.max(0, Number(row.value) || 0),
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, limit - 1)
      .map((entry) => entry.index),
  );
  const kept = rows.filter((_, index) => keep.has(index));
  const rest = rows.filter((_, index) => !keep.has(index));
  const other = rest.reduce(
    (sum, row) => sum + Math.max(0, Number(row.value) || 0),
    0,
  );
  return [
    ...kept,
    { color: "comparison", isOther: true, label: otherLabel, value: other },
  ];
}
