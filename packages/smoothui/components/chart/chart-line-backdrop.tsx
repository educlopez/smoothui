"use client";

import { area as d3Area } from "d3-shape";
import type * as React from "react";
import { fadeInStyle, useRevealed } from "./chart-annotation-shared";
import { type ChartColor, chartColorVar } from "./chart-colors";
import { useChart, withChartRole } from "./chart-context";
import { type ChartCurve, resolveCurve } from "./chart-curves";
import { useChartId } from "./chart-patterns";
import type { SeriesPoint } from "./chart-series-path";
import { useSeriesPoints } from "./use-chart-series-points";

/** One stop of the backdrop's radial gradient, centre (0) to rim (1). */
export interface LineBackdropStop {
  color: ChartColor;
  offset: number;
  opacity?: number;
}

/**
 * @description A soft wash under a line that follows its shape, in the line's role, to lift it from the grid.
 * @whenToUse A single hero line on a landing or report. Leave it out when several lines compete.
 */
export interface LineBackdropProps {
  /** Follow the line's data and value-domain tweens. Defaults to true. */
  animate?: boolean;
  /** Gradient centre as fractions of the plot. Defaults to `{ x: 0.5, y: 1 }`. */
  center?: { x: number; y: number };
  /** Your own SVG fill in plot coordinates; replaces the gradient. */
  children?: React.ReactNode;
  className?: string;
  /** Keep it the same as the `Line`. Defaults to `monotone`. */
  curve?: ChartCurve;
  /** Series to follow; match the `Line`. */
  dataKey: string;
  /** Overall opacity. Defaults to 1. */
  opacity?: number;
  /** Gradient radii as fractions of the plot width and height. Defaults to `{ x: 0.75, y: 1 }`. */
  radius?: { x: number; y: number };
  /** Fill between the line and the top, or the line and the bottom. Defaults to `above`. */
  side?: "above" | "below";
  /** Radial gradient stops. Defaults to the series role at 35 % fading to 0. */
  stops?: LineBackdropStop[];
  /** Value axis. Defaults to `left`. */
  yAxisId?: string;
}

function LineBackdropImpl({
  dataKey,
  yAxisId = "left",
  side = "above",
  curve,
  animate = true,
  stops,
  center = { x: 0.5, y: 1 },
  radius = { x: 0.75, y: 1 },
  opacity = 1,
  children,
  className,
}: LineBackdropProps) {
  const chart = useChart();
  const id = useChartId("line-backdrop");
  const revealed = useRevealed(chart);
  const tweened = useSeriesPoints(dataKey, { yAxisId });
  const series = chart.seriesFor(dataKey);
  const role = series?.color ?? "chart-1";
  const { innerWidth: w, innerHeight: h } = chart;

  const points: SeriesPoint[] = animate
    ? tweened
    : chart.data.map((_, i) => {
        const v = chart.valueOf(dataKey, i);
        const p = chart.toPixel(i, v ?? 0, yAxisId);
        return { defined: v !== null, x: p.x, y: p.y, y0: p.y };
      });
  const edge = side === "above" ? 0 : h;
  const d =
    d3Area<SeriesPoint>()
      .defined((p) => p.defined && Number.isFinite(p.x) && Number.isFinite(p.y))
      .x((p) => p.x)
      .y0(() => edge)
      .y1((p) => p.y)
      .curve(resolveCurve(curve))(points.filter((p) => p.defined)) ?? "";
  if (!d || chart.orientation !== "vertical") {
    return null;
  }

  const resolvedStops = stops ?? [
    { color: role, offset: 0, opacity: 0.35 },
    { color: role, offset: 1, opacity: 0 },
  ];
  const cx = center.x * w;
  const cy = center.y * h;

  return (
    <g
      data-slot="chart-line-backdrop"
      data-series={dataKey}
      className={className}
      pointerEvents="none"
      opacity={opacity}
      style={{ ...fadeInStyle(chart, revealed) }}
    >
      <defs>
        <clipPath id={`${id}-clip`}>
          <path d={d} />
        </clipPath>
        {!children && (
          <radialGradient
            id={`${id}-gradient`}
            gradientUnits="userSpaceOnUse"
            cx={0}
            cy={0}
            r={1}
            gradientTransform={`translate(${cx} ${cy}) scale(${Math.max(1e-3, radius.x * w)} ${Math.max(1e-3, radius.y * h)})`}
          >
            {resolvedStops.map((stop, i) => (
              <stop
                // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no identity of their own.
                key={i}
                offset={stop.offset}
                stopColor={chartColorVar(stop.color)}
                stopOpacity={stop.opacity ?? 1}
              />
            ))}
          </radialGradient>
        )}
      </defs>
      <g clipPath={`url(#${id}-clip)`}>
        {children ?? (
          <rect
            data-mark="line-backdrop"
            x={0}
            y={0}
            width={w}
            height={h}
            fill={`url(#${id}-gradient)`}
          />
        )}
      </g>
    </g>
  );
}

/**
 * A fill clipped to the region between a series and the top (or bottom) of the plot: a radial glow, or your own SVG.
 * It follows the line's morphs and fades in once the line has drawn. Render it before the `Line`.
 */
export const LineBackdrop = withChartRole(LineBackdropImpl, {});
