"use client";

import {
  CHART_CHROME,
  type ChartColor,
  ChartPattern,
  type ChartPatternPreset,
  chartColorVar,
  chartPatternFill,
  isChartColor,
  sequentialColor,
} from "@repo/smoothui/components/chart";
import * as React from "react";
import {
  type ChoroplethContextValue,
  useChoropleth,
  withChoroplethLayer,
} from "./choropleth-context";
import {
  type ChoroplethColor,
  type ChoroplethFeatureData,
  resolveChoroplethColor,
} from "./choropleth-geometry";

export interface ChoroplethFeatureProps {
  /** Opacity of the other regions while one is active. Defaults to 0.4. */
  fadedOpacity?: number;
  /** One paint for every region, a role or any SVG paint such as `url(#id)` of a `ChartDitherPattern` or
   * `PatternPreset`; wins over `getFeatureFill` and `getFeatureColor`. */
  fill?: ChartColor | (string & {});
  /**
   * Colour of each region: a `ChartColor`, or a step from `sequentialColor(t, base)` or `divergingColor(t)`.
   * Unset: a sequential scale of the root's `getFeatureValue` on `chart-1`, the muted surface for regions without a
   * value, and flat `chart-1` when no region has a value.
   */
  getFeatureColor?: (
    feature: ChoroplethFeatureData,
    index: number,
  ) => ChoroplethColor | null | undefined;
  /**
   * Paint of each region as any SVG paint, such as `url(#id)` of a dither or pattern definition picked by value; wins
   * over `getFeatureColor`. Return null or undefined to keep the colour the other props give.
   */
  getFeatureFill?: (
    feature: ChoroplethFeatureData,
    index: number,
  ) => string | null | undefined;
  /** Pattern drawn over a region, or null for none. */
  getFeaturePattern?: (
    feature: ChoroplethFeatureData,
    index: number,
  ) => ChartPatternPreset | null | undefined;
  /** Role of the pattern lines. Defaults to `foreground`. */
  patternColor?: ChartColor;
  /** Role of the borders. Defaults to the card surface, so borders read as gaps. */
  stroke?: ChartColor;
  /** Border width in pixels; it stays the same while zooming. Defaults to 0.5. */
  strokeWidth?: number;
}

/** The colour of a region when nothing else decides it. */
export function defaultRegionColor(
  chart: ChoroplethContextValue,
  value: number | null,
  base: ChartColor = "chart-1",
) {
  if (!chart.valueExtent) {
    return chartColorVar(base);
  }
  if (value === null) {
    return CHART_CHROME.track;
  }
  const [lo, hi] = chart.valueExtent;
  return sequentialColor(hi === lo ? 1 : (value - lo) / (hi - lo), base);
}

/** Pointer and click handlers shared by the region paths and the dot grid. */
export function useRegionHandlers() {
  const chart = useChoropleth();
  const {
    focusedKey,
    features,
    setActive,
    setPointer,
    clickToZoom,
    focusFeature,
    reset,
    consumeDrag,
  } = chart;
  const point = React.useCallback(
    (event: React.PointerEvent<SVGElement>): [number, number] | null => {
      const svg = (event.currentTarget as SVGElement).ownerSVGElement;
      const rect = svg?.getBoundingClientRect();
      if (!rect) {
        return null;
      }
      return [event.clientX - rect.left, event.clientY - rect.top];
    },
    [],
  );
  return React.useCallback(
    (index: number) => ({
      onClick: (event: React.MouseEvent<SVGElement>) => {
        event.stopPropagation();
        if (consumeDrag() || !clickToZoom) {
          return;
        }
        if (focusedKey === features[index]?.key) {
          reset();
        } else {
          focusFeature(index);
        }
      },
      onPointerLeave: () => {
        setActive(null);
        setPointer(null);
      },
      onPointerMove: (event: React.PointerEvent<SVGElement>) => {
        const key = features[index]?.key;
        if (focusedKey !== null && key !== focusedKey) {
          setActive(null);
          return;
        }
        setPointer(point(event));
        setActive({ index, kind: "feature", source: "pointer" });
      },
    }),
    [
      features,
      focusedKey,
      setActive,
      setPointer,
      point,
      clickToZoom,
      focusFeature,
      reset,
      consumeDrag,
    ],
  );
}

function ChoroplethFeatureImpl({
  fill,
  stroke,
  strokeWidth = 0.5,
  fadedOpacity = 0.4,
  getFeatureColor,
  getFeatureFill,
  getFeaturePattern,
  patternColor = "foreground",
}: ChoroplethFeatureProps) {
  const chart = useChoropleth();
  const handlers = useRegionHandlers();
  const { features, active, chartId, clickToZoom } = chart;
  const activeIndex = active?.kind === "feature" ? active.index : null;
  const patterns = React.useMemo(() => {
    if (!getFeaturePattern) {
      return new Map<number, ChartPatternPreset>();
    }
    const map = new Map<number, ChartPatternPreset>();
    for (const entry of features) {
      const preset = getFeaturePattern(entry.feature, entry.index);
      if (preset) {
        map.set(entry.index, preset);
      }
    }
    return map;
  }, [features, getFeaturePattern]);
  const presets = [...new Set(patterns.values())];
  const patternId = (preset: ChartPatternPreset) =>
    `${chartId}-pattern-${preset}`;
  const strokePaint = stroke ? chartColorVar(stroke) : CHART_CHROME.surface;

  return (
    <g data-series="choropleth-features">
      {presets.length > 0 ? (
        <defs>
          {presets.map((preset) => (
            <ChartPattern
              key={preset}
              id={patternId(preset)}
              preset={preset}
              color={patternColor}
              opacity={0.35}
            />
          ))}
        </defs>
      ) : null}
      {features.map((entry) => {
        let paint = defaultRegionColor(chart, entry.value);
        const regionFill = getFeatureFill?.(entry.feature, entry.index);
        if (fill) {
          paint = isChartColor(fill) ? chartColorVar(fill) : fill;
        } else if (regionFill) {
          paint = regionFill;
        } else if (getFeatureColor) {
          paint = resolveChoroplethColor(
            getFeatureColor(entry.feature, entry.index),
          );
        }
        const faded = activeIndex !== null && activeIndex !== entry.index;
        const preset = patterns.get(entry.index);
        return (
          <g
            key={entry.key}
            opacity={faded ? fadedOpacity : 1}
            className="transition-opacity duration-200 ease-out"
          >
            <path
              data-mark="feature"
              data-feature-key={entry.key}
              data-active={activeIndex === entry.index ? "" : undefined}
              d={entry.d}
              fill={paint}
              stroke={strokePaint}
              strokeWidth={strokeWidth}
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
              className={clickToZoom ? "cursor-pointer" : undefined}
              {...handlers(entry.index)}
            />
            {preset ? (
              <path
                data-mark="feature-pattern"
                d={entry.d}
                fill={chartPatternFill(patternId(preset))}
                pointerEvents="none"
              />
            ) : null}
          </g>
        );
      })}
    </g>
  );
}

/** The regions of the map, filled by value, with hover and click-to-zoom. */
export const ChoroplethFeature = withChoroplethLayer(
  ChoroplethFeatureImpl,
  "camera",
);
