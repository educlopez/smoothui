"use client";

import {
  CHART_CHROME,
  type ChartColor,
  chartColorVar,
} from "@repo/smoothui/components/chart";
import {
  createRadialScale,
  DEG,
  type PolarDitherOptions,
  polarToCartesian,
  radialNumberAt,
} from "@repo/smoothui/components/polar-chart";
import { areaRadial, lineRadial } from "d3-shape";
import * as React from "react";
import {
  type RadialSpringOptions,
  seriesOpacity,
  useRadialChart,
  withRadialPart,
} from "./radial-context";
import { useRadialDither } from "./radial-dither";
import { type RadialMarkerMotion, RadialRidingDot } from "./radial-marker";
import { type RadialCurveName, radialCurve } from "./radial-path";

export interface RadialAreaProps {
  /** Dot on the outer edge of the hovered bin. Defaults to true. */
  activeDot?: boolean;
  /** Dot locked to the crosshair, on its own spring, or snapped. Defaults to `crosshair`. */
  activeDotMotion?: RadialMarkerMotion;
  /** Spring of `activeDotMotion="spring"`. Defaults to `{ stiffness: 240, damping: 24 }`. */
  activeDotSpring?: RadialSpringOptions;
  /** Inner edge of a single area, for a min–max band. Defaults to the band base. */
  baseDataKey?: string;
  className?: string;
  /** Role of a single area. Defaults to the series colour. */
  color?: ChartColor;
  /** Curve through the bin centres (closed when every bin has a value). Defaults to `catmullRom`. */
  curve?: RadialCurveName;
  /** Draw a single area for this key; omit to draw every series. */
  dataKey?: string;
  /** Fill the area with ordered-dither cells over a faint tint, one pattern per series sized from the chart's band:
   * dense at the outer edge, thinning toward the centre. Wins over a string `fill`. */
  dither?: boolean | PolarDitherOptions;
  /** Opacity of the other series while a legend item is hovered. Defaults to 0.2. */
  fadedOpacity?: number;
  /** Draw the fill; `false` draws the outline only. A string paints the fill instead of the gradient, such as
   * `url(#id)` of a `ChartDitherPattern` or `PatternPreset`. Defaults to true. */
  fill?: boolean | string;
  /** Fill opacity at the outer edge. Defaults to 0.32. */
  fillOpacity?: number;
  /** Role of the ghost. Defaults to `foreground`. */
  ghostColor?: ChartColor;
  /** Comparison value drawn as a dim ghost area in future bins. */
  ghostDataKey?: string;
  /** Ghost fill opacity; its stroke is twice this. Defaults to 0.1. */
  ghostOpacity?: number;
  /** Value mapped to the outer radius. Defaults to the chart scale, else the largest value. */
  maxValue?: number;
  /** Fraction of `fillOpacity` at the band base. Defaults to the series `rampFrom`, else 0.25. */
  rampFrom?: number;
  /** Series mode: stack outward or overlay from the base. Defaults to true. */
  stacked?: boolean;
  /** Which edges get a stroke. Defaults to `outer`. */
  stroke?: "outer" | "both" | "none";
  /** Dashed edge, such as `"4 4"`. */
  strokeDasharray?: string;
  /** Stroke opacity. Defaults to 1. */
  strokeOpacity?: number;
  /** Stroke width in pixels. Defaults to 1.5. */
  strokeWidth?: number;
}

interface Layer {
  color: string;
  inner: (number | null)[];
  isSeries: boolean;
  key: string;
  opacity: number;
  outer: (number | null)[];
  rampFrom: number;
}

function RadialAreaImpl({
  dataKey,
  baseDataKey,
  stacked = true,
  color,
  dither,
  fill = true,
  fillOpacity = 0.32,
  rampFrom,
  stroke = "outer",
  strokeWidth = 1.5,
  strokeOpacity = 1,
  strokeDasharray,
  curve = "catmullRom",
  ghostDataKey,
  ghostColor = "foreground",
  ghostOpacity = 0.1,
  maxValue,
  activeDot = true,
  activeDotMotion = "crosshair",
  activeDotSpring,
  fadedOpacity = 0.2,
  className,
}: RadialAreaProps) {
  const chart = useRadialChart();
  const { data, series, futureBins, innerRadius, outerRadius } = chart;
  let dataMax = chart.valueMax([ghostDataKey]);
  if (dataKey) {
    dataMax = chart.valueMax([dataKey, ghostDataKey]);
  } else if (stacked) {
    dataMax = chart.stackedMax([ghostDataKey]);
  }
  const fallbackMax = Math.max(dataMax, 1e-9);
  const scale = React.useMemo(() => {
    if (maxValue !== undefined) {
      return createRadialScale({
        innerRadius,
        maxValue,
        minValue: chart.minValue,
        outerRadius,
      });
    }
    return (v: number) => chart.valueScale(v, fallbackMax);
  }, [maxValue, innerRadius, outerRadius, chart, fallbackMax]);

  const present = (i: number) => !futureBins[i];
  const layers: Layer[] = [];
  if (dataKey) {
    const s = series.find((x) => x.dataKey === dataKey);
    let layerColor = chartColorVar("chart-1");
    if (color) {
      layerColor = chartColorVar(color);
    } else if (s) {
      layerColor = chartColorVar(s.color, s.index);
    }
    layers.push({
      color: layerColor,
      inner: data.map((row) => {
        if (!baseDataKey) {
          return innerRadius;
        }
        const b = radialNumberAt(row, baseDataKey);
        return b === null ? null : scale(b);
      }),
      isSeries: Boolean(s),
      key: dataKey,
      opacity: s?.opacity ?? 1,
      outer: data.map((row, i) => {
        const v = radialNumberAt(row, dataKey);
        return v === null || (s && !present(i)) ? null : scale(v);
      }),
      rampFrom: rampFrom ?? s?.rampFrom ?? 0.25,
    });
  } else {
    const running = data.map(() => 0);
    for (const s of series) {
      layers.push({
        color: chartColorVar(s.color, s.index),
        inner: data.map((_, i) => (stacked ? scale(running[i]) : innerRadius)),
        isSeries: true,
        key: s.dataKey,
        opacity: s.opacity,
        outer: data.map((row, i) => {
          const v = radialNumberAt(row, s.dataKey);
          if (v === null || !present(i)) {
            return null;
          }
          if (stacked) {
            running[i] += Math.max(0, v);
            return scale(running[i]);
          }
          return scale(v);
        }),
        rampFrom: rampFrom ?? (s.rampFrom < 1 ? s.rampFrom : 0.25),
      });
    }
  }
  const closedFor = (outer: (number | null)[]) =>
    chart.fullCircle && outer.length > 2 && outer.every((v) => v !== null);
  const pathFor = (layer: Layer) => {
    const closed = closedFor(layer.outer);
    const area = areaRadial<number>()
      .defined((i) => layer.outer[i] !== null && layer.inner[i] !== null)
      .angle((i) => chart.binAngle(i) * DEG)
      .innerRadius((i) => layer.inner[i] ?? innerRadius)
      .outerRadius((i) => layer.outer[i] ?? innerRadius)
      .curve(radialCurve(curve, closed));
    const line = (edge: (number | null)[]) =>
      lineRadial<number>()
        .defined((i) => edge[i] !== null && layer.outer[i] !== null)
        .angle((i) => chart.binAngle(i) * DEG)
        .radius((i) => edge[i] ?? innerRadius)
        .curve(radialCurve(curve, closed));
    const indexes = data.map((_, i) => i);
    return {
      area: area(indexes) ?? "",
      inner: line(layer.inner)(indexes) ?? "",
      outer: line(layer.outer)(indexes) ?? "",
    };
  };

  // Ghost: future bins plus the last present bin, so the ghost meets the data.
  let ghost: { area: string; outer: string } | null = null;
  if (ghostDataKey) {
    const first = futureBins.findIndex(Boolean);
    const outer = data.map((row, i) => {
      if (first === -1 || i < first - 1) {
        return null;
      }
      const v = radialNumberAt(row, ghostDataKey);
      return v === null ? null : scale(v);
    });
    if (outer.some((v) => v !== null)) {
      const p = pathFor({
        color: "",
        inner: data.map(() => innerRadius),
        isSeries: false,
        key: "ghost",
        opacity: 1,
        outer,
        rampFrom: 1,
      });
      ghost = { area: p.area, outer: p.outer };
    }
  }

  const dithered = useRadialDither(dither, "area");
  const gradientId = (i: number) => `${chart.chartId}-area-${i}`;
  const areaPaint = (layer: Layer, i: number) => {
    const ditherPaint = layer.isSeries
      ? dithered.fillFor(layer.key)
      : undefined;
    if (ditherPaint) {
      return ditherPaint;
    }
    return typeof fill === "string" ? fill : `url(#${gradientId(i)})`;
  };
  const base = innerRadius / Math.max(outerRadius, 1);
  const hovered = chart.hoveredIndex;
  const dotR = Math.min(5, Math.max(2.5, chart.radius * 0.014));
  const ridingAllowed = dataKey !== undefined || !stacked;

  return (
    <g data-slot="radial-area" className={className}>
      <defs>
        {dithered.defs}
        {layers.map((layer, i) => (
          <radialGradient
            key={layer.key}
            id={gradientId(i)}
            gradientUnits="userSpaceOnUse"
            cx={0}
            cy={0}
            r={outerRadius}
          >
            <stop
              offset={base}
              stopColor={layer.color}
              stopOpacity={fillOpacity * layer.rampFrom}
            />
            <stop
              offset={1}
              stopColor={layer.color}
              stopOpacity={fillOpacity}
            />
          </radialGradient>
        ))}
      </defs>
      {ghost ? (
        <g
          data-slot="radial-area-ghost"
          clipPath={`url(#${chart.revealClipId})`}
        >
          <path
            data-mark="ghost-area"
            d={ghost.area}
            fill={chartColorVar(ghostColor)}
            fillOpacity={ghostOpacity}
          />
          <path
            d={ghost.outer}
            fill="none"
            stroke={chartColorVar(ghostColor)}
            strokeOpacity={ghostOpacity * 2}
            strokeWidth={1}
            strokeDasharray="3 3"
          />
        </g>
      ) : null}
      {layers.map((layer, i) => {
        const p = pathFor(layer);
        return (
          <g
            key={layer.key}
            data-series={layer.isSeries ? layer.key : undefined}
            data-comparison={layer.isSeries ? undefined : layer.key}
            opacity={seriesOpacity(
              chart,
              layer.isSeries ? layer.key : "",
              layer.opacity,
              layer.isSeries ? fadedOpacity : 1,
            )}
          >
            <g clipPath={`url(#${chart.revealClipId})`}>
              {fill ? (
                <path data-mark="area" d={p.area} fill={areaPaint(layer, i)} />
              ) : null}
              {!fill && stroke === "none" && (
                <path data-mark="area" d={p.area} fill="none" />
              )}
              {stroke !== "none" && (
                <path
                  data-mark="area-edge"
                  d={p.outer}
                  fill="none"
                  stroke={layer.color}
                  strokeWidth={strokeWidth}
                  strokeOpacity={strokeOpacity}
                  strokeDasharray={strokeDasharray}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
              {stroke === "both" && (
                <path
                  d={p.inner}
                  fill="none"
                  stroke={layer.color}
                  strokeWidth={strokeWidth}
                  strokeOpacity={strokeOpacity}
                  strokeDasharray={strokeDasharray}
                />
              )}
            </g>
            {activeDot && ridingAllowed ? (
              <RadialRidingDot
                dataKey={layer.key}
                scale={scale}
                markerMotion={activeDotMotion}
                spring={activeDotSpring}
                radius={dotR}
                fill={layer.color}
                stroke={CHART_CHROME.surface}
              />
            ) : null}
            {activeDot &&
              !ridingAllowed &&
              hovered !== null &&
              layer.outer[hovered] !== null && (
                <circle
                  data-mark="active-dot"
                  {...(() => {
                    const pt = polarToCartesian(
                      chart.binAngle(hovered),
                      layer.outer[hovered] ?? innerRadius,
                    );
                    return { cx: pt.x, cy: pt.y };
                  })()}
                  r={dotR}
                  fill={layer.color}
                  stroke={CHART_CHROME.surface}
                  strokeWidth={2}
                />
              )}
          </g>
        );
      })}
    </g>
  );
}

/** A filled radial area with a gradient rising from the band base; every series stacked, or one keyed area or band. */
export const RadialArea = withRadialPart(RadialAreaImpl, "svg");
