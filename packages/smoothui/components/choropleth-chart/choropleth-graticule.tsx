"use client";

import {
  CHART_CHROME,
  type ChartColor,
  chartColorVar,
} from "@repo/smoothui/components/chart";
import { geoGraticule } from "d3-geo";
import * as React from "react";
import { useChoropleth, withChoroplethLayer } from "./choropleth-context";

export interface ChoroplethGraticuleProps {
  /** Fade the lines out while the camera is focused on a region or marker. Defaults to true. */
  hideOnFocus?: boolean;
  /** Step between lines, `[longitude, latitude]` in degrees. Defaults to `[10, 10]`. */
  step?: [number, number];
  /** Role of the lines. Defaults to the grid role (`--border`). */
  stroke?: ChartColor;
  /** Line width in pixels; it stays the same while zooming. Defaults to 0.5. */
  strokeWidth?: number;
}

function ChoroplethGraticuleImpl({
  stroke,
  strokeWidth = 0.5,
  step = [10, 10],
  hideOnFocus = true,
}: ChoroplethGraticuleProps) {
  const { path, focusedKey } = useChoropleth();
  const [lon, lat] = step;
  const d = React.useMemo(
    () => path(geoGraticule().step([lon, lat])()) ?? "",
    [path, lon, lat],
  );
  const hidden = hideOnFocus && focusedKey !== null;
  return (
    <path
      data-slot="choropleth-graticule"
      d={d}
      fill="none"
      stroke={stroke ? chartColorVar(stroke) : CHART_CHROME.grid}
      strokeWidth={strokeWidth}
      vectorEffect="non-scaling-stroke"
      opacity={hidden ? 0 : 1}
      pointerEvents="none"
      className="transition-opacity duration-200 ease-out"
    />
  );
}

/** Latitude and longitude lines under the regions. */
export const ChoroplethGraticule = withChoroplethLayer(
  ChoroplethGraticuleImpl,
  "camera",
);
