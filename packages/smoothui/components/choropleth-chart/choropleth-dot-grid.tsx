"use client";

import {
  type ChartColor,
  chartColorVar,
} from "@repo/smoothui/components/chart";
import { type GeoPermissibleObjects, geoContains } from "d3-geo";
import * as React from "react";
import { useChoropleth, withChoroplethLayer } from "./choropleth-context";
import { defaultRegionColor, useRegionHandlers } from "./choropleth-feature";
import {
  type ChoroplethColor,
  type ChoroplethFeatureData,
  circlesPath,
  resolveChoroplethColor,
} from "./choropleth-geometry";

export interface ChoroplethDotGridProps {
  /** Dot diameter as a fraction of `gap`. Defaults to 0.7. */
  dotSize?: number;
  /** Fade the grid out toward the map edges, as % per side. 0 keeps hard edges. Defaults to 12. */
  edgeFade?: number;
  /** Opacity of the other regions while one is active. Defaults to 0.4. */
  fadedOpacity?: number;
  /** One role for every region's dots; wins over `getFeatureColor`. */
  fill?: ChartColor;
  /** Distance between dot centres in pixels. Defaults to 7. */
  gap?: number;
  /** Colour of each region's dots: a `ChartColor` or a `sequentialColor`/`divergingColor` step. */
  getFeatureColor?: (
    feature: ChoroplethFeatureData,
    index: number,
  ) => ChoroplethColor | null | undefined;
  /** Fade ocean dots out while the camera is focused. Defaults to true. */
  hideOceanOnFocus?: boolean;
  /** `hex` offsets every other row. Defaults to `hex`. */
  lattice?: "hex" | "square";
  /** Role of the ocean dots. Defaults to `muted`. */
  oceanColor?: ChartColor;
  /** Ocean dot size relative to land dots. Defaults to 0.55. */
  oceanDotScale?: number;
  /** Opacity of the ocean dots. Defaults to 0.55. */
  oceanOpacity?: number;
  /** Continue the grid over oceans. Defaults to true. */
  showOcean?: boolean;
  /** Dot diameter (fraction of `gap`) at `focusMaxZoom`; dots grow toward it as the camera zooms in. Defaults to 0.9. */
  zoomDotSize?: number;
}

function ChoroplethDotGridImpl({
  gap = 7,
  dotSize = 0.7,
  zoomDotSize = 0.9,
  lattice = "hex",
  showOcean = true,
  oceanColor = "muted",
  oceanOpacity = 0.55,
  oceanDotScale = 0.55,
  hideOceanOnFocus = true,
  edgeFade = 12,
  fill,
  getFeatureColor,
  fadedOpacity = 0.4,
}: ChoroplethDotGridProps) {
  const chart = useChoropleth();
  const handlers = useRegionHandlers();
  const {
    features,
    projection,
    path,
    width,
    height,
    camera,
    focusMaxZoom,
    focusedKey,
    active,
    chartId,
    clickToZoom,
  } = chart;
  const step = Math.max(2, gap);

  // Each dot belongs to the region its centre lands on, so a dot is always whole.
  const { land, ocean } = React.useMemo(() => {
    const landDots = features.map(() => [] as [number, number][]);
    const oceanDots: [number, number][] = [];
    if (width <= 0 || height <= 0 || !projection.invert) {
      return { land: landDots, ocean: oceanDots };
    }
    const boxes = features.map((entry) =>
      path.bounds(entry.feature as GeoPermissibleObjects),
    );
    const rowHeight = lattice === "hex" ? (step * Math.sqrt(3)) / 2 : step;
    for (let row = 0, y = rowHeight / 2; y < height; row += 1, y += rowHeight) {
      const offset = lattice === "hex" && row % 2 === 1 ? step / 2 : 0;
      for (let x = step / 2 + offset; x < width; x += step) {
        const lonLat = projection.invert([x, y]);
        let owner = -1;
        if (lonLat?.every(Number.isFinite)) {
          for (let i = 0; i < features.length; i += 1) {
            const [[x0, y0], [x1, y1]] = boxes[i];
            if (x < x0 || x > x1 || y < y0 || y > y1) {
              continue;
            }
            if (
              geoContains(features[i].feature as GeoPermissibleObjects, lonLat)
            ) {
              owner = i;
              break;
            }
          }
        }
        if (owner >= 0) {
          landDots[owner].push([x, y]);
        } else {
          oceanDots.push([x, y]);
        }
      }
    }
    return { land: landDots, ocean: oceanDots };
  }, [features, projection, path, width, height, step, lattice]);

  const zoomT =
    focusMaxZoom > 1
      ? Math.min(1, Math.max(0, (camera.k - 1) / (focusMaxZoom - 1)))
      : 0;
  const r = (step * (dotSize + (zoomDotSize - dotSize) * zoomT)) / 2;
  const activeIndex = active?.kind === "feature" ? active.index : null;
  const fade = Math.min(50, Math.max(0, edgeFade)) / 100;
  const maskId = `${chartId}-dot-fade`;
  const stops = (
    <>
      <stop
        offset={0}
        stopColor="currentColor"
        stopOpacity={fade > 0 ? 0 : 1}
      />
      <stop offset={fade} stopColor="currentColor" stopOpacity={1} />
      <stop offset={1 - fade} stopColor="currentColor" stopOpacity={1} />
      <stop
        offset={1}
        stopColor="currentColor"
        stopOpacity={fade > 0 ? 0 : 1}
      />
    </>
  );
  const oceanHidden = hideOceanOnFocus && focusedKey !== null;

  return (
    <g
      data-series="choropleth-dots"
      mask={fade > 0 ? `url(#${maskId}-h)` : undefined}
    >
      {fade > 0 ? (
        <defs>
          <linearGradient id={`${maskId}-gh`} x1="0" x2="1" y1="0" y2="0">
            {stops}
          </linearGradient>
          <linearGradient id={`${maskId}-gv`} x1="0" x2="0" y1="0" y2="1">
            {stops}
          </linearGradient>
          <mask
            id={`${maskId}-v`}
            maskUnits="userSpaceOnUse"
            x={0}
            y={0}
            width={width}
            height={height}
            style={{ maskType: "alpha" }}
          >
            <rect width={width} height={height} fill={`url(#${maskId}-gv)`} />
          </mask>
          <mask
            id={`${maskId}-h`}
            maskUnits="userSpaceOnUse"
            x={0}
            y={0}
            width={width}
            height={height}
            style={{ maskType: "alpha" }}
          >
            <rect
              width={width}
              height={height}
              fill={`url(#${maskId}-gh)`}
              mask={`url(#${maskId}-v)`}
            />
          </mask>
        </defs>
      ) : null}
      {showOcean ? (
        <path
          data-mark="ocean-dots"
          d={circlesPath(ocean, r * oceanDotScale)}
          fill={chartColorVar(oceanColor)}
          opacity={oceanHidden ? 0 : oceanOpacity}
          pointerEvents="none"
          className="transition-opacity duration-200 ease-out"
        />
      ) : null}
      {features.map((entry, i) => {
        if (!land[i].length) {
          return null;
        }
        let paint = defaultRegionColor(chart, entry.value);
        if (fill) {
          paint = chartColorVar(fill);
        } else if (getFeatureColor) {
          paint = resolveChoroplethColor(
            getFeatureColor(entry.feature, entry.index),
          );
        }
        const faded = activeIndex !== null && activeIndex !== entry.index;
        return (
          <path
            key={entry.key}
            data-mark="feature-dots"
            data-feature-key={entry.key}
            d={circlesPath(land[i], r)}
            fill={paint}
            opacity={faded ? fadedOpacity : 1}
            className={
              clickToZoom
                ? "cursor-pointer transition-opacity duration-200 ease-out"
                : "transition-opacity duration-200 ease-out"
            }
            {...handlers(entry.index)}
          />
        );
      })}
    </g>
  );
}

/** The map as one dot lattice instead of filled regions; use it in place of `ChoroplethFeature`. */
export const ChoroplethDotGrid = withChoroplethLayer(
  ChoroplethDotGridImpl,
  "camera",
);
