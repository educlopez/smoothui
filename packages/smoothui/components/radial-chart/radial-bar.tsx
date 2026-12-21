"use client";

import {
  type ChartColor,
  ChartPattern,
  chartColorAlpha,
  chartColorVar,
  chartPatternFill,
} from "@repo/smoothui/components/chart";
import {
  createRadialScale,
  DEG,
  type PolarDitherOptions,
  radialNumberAt,
} from "@repo/smoothui/components/polar-chart";
import { arc as d3Arc } from "d3-shape";
import * as React from "react";
import {
  seriesOpacity,
  useRadialChart,
  withRadialPart,
} from "./radial-context";
import { useRadialDither } from "./radial-dither";

export interface RadialBarProps {
  className?: string;
  /** Corner radius in pixels. Defaults to 0. */
  cornerRadius?: number;
  /** Fill the bars with ordered-dither cells over a faint tint, one pattern per series sized from the chart's band:
   * `radial` (default) is dense at the tips and thins toward the centre; `angular` ramps around the arc. Wins over
   * `fill`, the series `pattern` and the ramp. */
  dither?: boolean | PolarDitherOptions;
  /** Opacity of the other bins while a bin is hovered. Defaults to 0.35. */
  fadedOpacity?: number;
  /** Paint of the bars instead of their roles, such as `url(#id)` of a `ChartDitherPattern` or `PatternPreset`: one
   * value for every series, or one per series `dataKey`. Replaces the series `pattern` and ramp. */
  fill?: string | Record<string, string>;
  /** Role of the ghost bar. Defaults to `foreground`. */
  ghostColor?: ChartColor;
  /** Comparison value drawn as a dim ghost bar in future bins. */
  ghostDataKey?: string;
  /** Ghost bar opacity. Defaults to 0.12. */
  ghostOpacity?: number;
  /** Value mapped to the band top. Defaults to the chart scale, else the largest stack or ghost value. */
  maxValue?: number;
  /** Angular gap between bars in radians, constant width outward. Defaults to 18% of a bin's angle. */
  padAngle?: number;
  /** Band fraction over which `rampFrom` series reach full opacity. Defaults to 0.6. */
  rampExtent?: number;
  /** Opacity of the other series while a legend item is hovered. Defaults to 0.2. */
  seriesFadedOpacity?: number;
  /** Radial gap in pixels between segments; above 0 every segment is rounded on its own. Defaults to 0. */
  stackGap?: number;
}

function RadialBarImpl({
  ghostDataKey,
  ghostColor = "foreground",
  ghostOpacity = 0.12,
  maxValue,
  padAngle,
  cornerRadius = 0,
  stackGap = 0,
  rampExtent = 0.6,
  fadedOpacity = 0.35,
  seriesFadedOpacity = 0.2,
  dither,
  fill,
  className,
}: RadialBarProps) {
  const chart = useRadialChart();
  const {
    data,
    series,
    futureBins,
    innerRadius,
    outerRadius,
    binCount,
    hoveredIndex,
  } = chart;
  const fallbackMax = Math.max(chart.stackedMax([ghostDataKey]), 1e-9);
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
  const binSpan =
    binCount > 0
      ? Math.abs(chart.binEndAngle(0) - chart.binStartAngle(0)) * DEG
      : 0;
  const pad = padAngle ?? binSpan * 0.18;
  const path = d3Arc<{
    inner: number;
    outer: number;
    start: number;
    end: number;
    corner: number;
  }>()
    .innerRadius((d) => d.inner)
    .outerRadius((d) => d.outer)
    .startAngle((d) => d.start)
    .endAngle((d) => d.end)
    .cornerRadius((d) => d.corner)
    .padAngle(pad)
    .padRadius(innerRadius);
  const geometry = (
    bin: number,
    inner: number,
    outer: number,
    corner: number,
  ) =>
    path({
      corner: Math.min(corner, Math.max(0, (outer - inner) / 2)),
      end: chart.binEndAngle(bin) * DEG,
      inner,
      outer,
      start: chart.binStartAngle(bin) * DEG,
    }) ?? "";
  const binOpacity = (bin: number) =>
    hoveredIndex === null || hoveredIndex === bin ? 1 : fadedOpacity;
  const rampId = `${chart.chartId}-bar-ramp`;
  const rampStop =
    (innerRadius + (outerRadius - innerRadius) * rampExtent) /
    Math.max(outerRadius, 1);
  const baseStop = innerRadius / Math.max(outerRadius, 1);
  const dithered = useRadialDither(dither, "bar");

  return (
    <g
      data-slot="radial-bar"
      className={className}
      clipPath={`url(#${chart.revealClipId})`}
    >
      <defs>
        {dithered.defs}
        {series.map((s) =>
          s.rampFrom < 1 ? (
            <radialGradient
              key={s.dataKey}
              id={`${rampId}-${s.index}`}
              gradientUnits="userSpaceOnUse"
              cx={0}
              cy={0}
              r={outerRadius}
            >
              <stop
                offset={baseStop}
                stopColor={chartColorVar(s.color, s.index)}
                stopOpacity={s.rampFrom}
              />
              <stop
                offset={Math.min(1, rampStop)}
                stopColor={chartColorVar(s.color, s.index)}
                stopOpacity={1}
              />
            </radialGradient>
          ) : null,
        )}
        {series.map((s) =>
          s.pattern ? (
            <ChartPattern
              key={`p-${s.dataKey}`}
              id={`${rampId}-pattern-${s.index}`}
              preset={s.pattern}
              color={s.color}
            />
          ) : null,
        )}
      </defs>
      {ghostDataKey ? (
        <g data-slot="radial-bar-ghost" opacity={ghostOpacity}>
          {data.map((row, bin) => {
            if (!futureBins[bin]) {
              return null;
            }
            const v = radialNumberAt(row, ghostDataKey);
            if (v === null || v <= 0) {
              return null;
            }
            return (
              <path
                // biome-ignore lint/suspicious/noArrayIndexKey: bins, notches and dots are positional slots; the index is their identity.
                key={bin}
                data-mark="ghost-bar"
                d={geometry(bin, innerRadius, scale(v), cornerRadius)}
                fill={chartColorVar(ghostColor)}
              />
            );
          })}
        </g>
      ) : null}
      {series.map((s, si) => {
        const custom =
          dithered.fillFor(s.dataKey) ??
          (typeof fill === "string" ? fill : fill?.[s.dataKey]);
        let paint = chartColorVar(s.color, s.index);
        if (custom) {
          paint = custom;
        } else if (s.pattern) {
          paint = chartColorAlpha(s.color, 0.3, s.index);
        } else if (s.rampFrom < 1) {
          paint = `url(#${rampId}-${s.index})`;
        }
        return (
          <g
            key={s.dataKey}
            data-series={s.dataKey}
            opacity={seriesOpacity(
              chart,
              s.dataKey,
              s.opacity,
              seriesFadedOpacity,
            )}
          >
            {data.map((row, bin) => {
              if (futureBins[bin]) {
                return null;
              }
              const v = radialNumberAt(row, s.dataKey);
              if (v === null || v <= 0) {
                return null;
              }
              let below = 0;
              let above = 0;
              series.forEach((other, oi) => {
                const ov = Math.max(0, radialNumberAt(row, other.dataKey) ?? 0);
                if (oi < si) {
                  below += ov;
                }
                if (oi > si) {
                  above += ov;
                }
              });
              const r0 = scale(below);
              const r1 = scale(below + v);
              const gapIn =
                stackGap > 0 && si > 0 && below > 0 ? stackGap / 2 : 0;
              const gapOut = stackGap > 0 && above > 0 ? stackGap / 2 : 0;
              const outermost = above <= 0;
              const corner = stackGap > 0 || outermost ? cornerRadius : 0;
              const d = geometry(
                bin,
                r0 + gapIn,
                Math.max(r0 + gapIn, r1 - gapOut),
                corner,
              );
              return (
                <g
                  // biome-ignore lint/suspicious/noArrayIndexKey: bins are positional slots; the index is their identity.
                  key={bin}
                  opacity={binOpacity(bin)}
                >
                  <path
                    data-mark="bar"
                    data-bin={bin}
                    data-radius={r1}
                    d={d}
                    fill={paint}
                  />
                  {s.pattern && !custom ? (
                    <path
                      d={d}
                      fill={chartPatternFill(`${rampId}-pattern-${s.index}`)}
                    />
                  ) : null}
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

/** Stacked arc bars, one per bin, innermost series first; segment area tracks the value. */
export const RadialBar = withRadialPart(RadialBarImpl, "svg");
