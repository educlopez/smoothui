"use client";

import type {
  ChartColor,
  ChartFormatters,
  ChartMessages,
  ChartMotion,
} from "@repo/smoothui/components/chart";
import type { PolarChartMessages } from "@repo/smoothui/components/polar-chart";
import * as React from "react";
import type { SunburstArc, SunburstFocus } from "./sunburst-partition";

/** Where a segment is drawn this frame, relative to the current focus. */
export interface SunburstDrawnArc {
  endAngle: number;
  innerRadius: number;
  outerRadius: number;
  /** Depth below the focus (1 is the first ring). */
  relativeDepth: number;
  /** 0 → 1 while this ring first appears. */
  reveal: number;
  startAngle: number;
  /** Inside the focus and below it. */
  visible: boolean;
}

export interface SunburstBreadcrumbItem {
  id: string;
  isCurrent: boolean;
  label: string;
}

export interface SunburstContextValue {
  arcs: SunburstArc[];
  breadcrumb: SunburstBreadcrumbItem[];
  chartId: string;
  colorFor: (arcIndex: number) => ChartColor;
  drawn: SunburstDrawnArc[];
  focus: SunburstFocus;
  focusById: Record<string, SunburstFocus>;
  format: ChartFormatters;
  hoveredIndex: number | null;
  /** Ids on the path from the root to the active segment. */
  hoverPath: Set<string>;
  interactive: boolean;
  maxDepth: number;
  messages: ChartMessages & PolarChartMessages;
  motion: ChartMotion;
  radius: number;
  revealProgress: number;
  /** Width of one ring at the current focus, in pixels; the centre hub has the same radius. */
  ringWidth: number;
  rootId: string;
  setHoveredIndex: (index: number | null) => void;
  zoomTo: (id: string) => void;
}

const SunburstContext = React.createContext<SunburstContextValue | null>(null);

export const SunburstProvider = SunburstContext.Provider;

/** Everything a part of a SunburstChart needs. Throws outside one. */
export function useSunburst(): SunburstContextValue {
  const value = React.useContext(SunburstContext);
  if (!value) {
    throw new Error("useSunburst must be used inside SunburstChart.");
  }
  return value;
}

/** The trail from the root to the focus, and `zoomTo`, for a custom breadcrumb inside `SunburstBreadcrumb`. */
export function useSunburstBreadcrumbItems(): {
  items: SunburstBreadcrumbItem[];
  zoomTo: (id: string) => void;
} {
  const { breadcrumb, zoomTo } = useSunburst();
  return { items: breadcrumb, zoomTo };
}
