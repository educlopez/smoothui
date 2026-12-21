"use client";

import { CHART_CHROME, type ChartColor, chartColorVar } from "./chart-colors";
import type { SeriesPoint } from "./chart-series-path";

/** How point markers look on a line or area. */
export interface SeriesMarkerStyle {
  /** Role of the marker; defaults to the series role. */
  color?: ChartColor;
  /** Radius in pixels. Defaults to 3. */
  radius?: number;
  /** `ring` is hollow on the card surface, `dot` is filled. Defaults to `ring`. */
  shape?: "ring" | "dot";
  /** Stroke width of a ring. Defaults to 1.5. */
  strokeWidth?: number;
}

/** Markers at every defined point of a series. */
export function SeriesMarkers({
  points,
  color,
  index = 0,
  markerStyle: style = {},
}: {
  points: SeriesPoint[];
  color?: ChartColor;
  index?: number;
  markerStyle?: SeriesMarkerStyle;
}) {
  const { radius = 3, shape = "ring", strokeWidth = 1.5 } = style;
  const paint = chartColorVar(style.color ?? color, index);
  return (
    <g data-slot="chart-series-markers">
      {points.map((p, i) =>
        p.defined && Number.isFinite(p.x) && Number.isFinite(p.y) ? (
          <circle
            // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no identity of their own.
            key={i}
            data-mark="marker"
            cx={p.x}
            cy={p.y}
            r={radius}
            fill={shape === "ring" ? CHART_CHROME.surface : paint}
            stroke={paint}
            strokeWidth={shape === "ring" ? strokeWidth : 0}
          />
        ) : null,
      )}
    </g>
  );
}
