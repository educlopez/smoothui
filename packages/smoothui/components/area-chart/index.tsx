"use client";

import {
  areaPath,
  CartesianChart,
  type CartesianChartProps,
  CHART_CHROME,
  type ChartColor,
  type ChartCurve,
  type ChartFadeEdges,
  ChartPattern,
  type ChartPatternPreset,
  chartColorVar,
  chartPatternFill,
  highlightWindow,
  linePath,
  resolveCurve,
  resolveFadeEdges,
  type SeriesMarkerStyle,
  SeriesMarkers,
  type SeriesPoint,
  useChart,
  useChartId,
  useSeriesPoints,
  withChartRole,
} from "@repo/smoothui/components/chart";
import {
  type DitherMatrixSize,
  ditherPath,
} from "@repo/smoothui/components/chart-dither-pattern";
import { useMemo } from "react";

/**
 * Props of `AreaChart`: the shared cartesian root props. `stacked` stacks the areas in child order and
 * `stackOffset="expand"` turns them into shares of 100%.
 */
export type AreaChartProps = CartesianChartProps;

/**
 * An area chart: one `Area` child per measure, filled from the line down to the baseline (or stacked with
 * `stacked`). Shares every root prop with `LineChart`.
 */
export function AreaChart(props: AreaChartProps) {
  return (
    <CartesianChart
      {...props}
      options={{ name: "area-chart", skeleton: "block" }}
    />
  );
}

/** Ordered-dither settings of an area, after bklit's `Area dither`. */
export interface AreaDitherOptions {
  /** Cell pitch in pixels. Defaults to 3. */
  cell?: number;
  /** Role of the cells. Defaults to the series role. */
  color?: ChartColor;
  /** Exponent on density: above 1 thins the dither, below 1 thickens it. Defaults to 1. */
  gamma?: number;
  /** Gap between cells in pixels. Defaults to 0. */
  gap?: number;
  /** Bayer matrix size: 8 gives smoother ramps, 4 a chunkier grid. Defaults to 8. */
  matrix?: DitherMatrixSize;
  /** How far the ramp follows the area's own top instead of the plot's: 0 runs it down the whole plot, 1 from the
   * line to the baseline at every point. Defaults to 0.35, or 1 on a stacked chart. */
  relative?: number;
  /** Opacity of the flat fill under the cells. Defaults to 0.1. */
  tint?: number;
}

export interface AreaProps {
  /** Grow with the chart's reveal. Defaults to true. */
  animate?: boolean;
  className?: string;
  /** Role of the fill and line. Defaults to the palette position of the series. */
  color?: ChartColor;
  /** Join across missing values; false leaves a gap. Defaults to true. */
  connectNulls?: boolean;
  /** Curve name or d3 curve. Defaults to `monotone`. */
  curve?: ChartCurve;
  /** Dash pattern of the tail. Defaults to `"4 4"`. */
  dashArray?: string;
  /** Row index from which the line turns dashed. */
  dashFromIndex?: number;
  /** Key of the values in each row. */
  dataKey: string;
  /** Fill the area with ordered-dither cells, dense under the line and thinning toward the base. Replaces the
   * gradient, `fill` and `pattern`. */
  dither?: boolean | AreaDitherOptions;
  /** Fade the fill out over the bottom N % of the area (0–100); replaces `gradientToOpacity` when set. */
  fadeBottom?: number;
  /** Fade fill and line at the plot's left and right edges. */
  fadeEdges?: ChartFadeEdges;
  /** Apply this series' `fadeEdges` to its labels too. */
  fadeValueLabels?: boolean;
  /** Paint of the area instead of the gradient, such as `url(#id)` of a `ChartDitherPattern` or `PatternPreset`. */
  fill?: string;
  /** Fill opacity at the top of the gradient. Defaults to 0.32. */
  fillOpacity?: number;
  /** Fill opacity at the bottom of the gradient. Defaults to 0. */
  gradientToOpacity?: number;
  /** Leave the series out of the tooltip and announcements. */
  hideFromTooltip?: boolean;
  markers?: SeriesMarkerStyle;
  /** Name in the tooltip, legend and announcements. Defaults to `dataKey`. */
  name?: string;
  /** Fill with a pattern instead of the gradient. */
  pattern?: ChartPatternPreset;
  /** Draw the segment around the active point slightly thicker. Defaults to true. */
  showHighlight?: boolean;
  /** Draw the line on top of the fill. Defaults to true. */
  showLine?: boolean;
  /** Ring markers at every point. Defaults to false. */
  showMarkers?: boolean;
  /** Value labels above sampled points. Defaults to false. */
  showValue?: boolean;
  /** Role of the line when it differs from the fill. */
  strokeColor?: ChartColor;
  /** Line width in pixels. Defaults to 2. */
  strokeWidth?: number;
  /** Role of the labels. Defaults to the series role. */
  valueLabelColor?: ChartColor;
  /** Formats the labels; defaults to the chart's value format. */
  valueLabelFormatter?: (value: number) => string;
  /** Most labels per series. Defaults to one per 80px of plot width. */
  valueLabelMaxCount?: number;
  /** Fewest labels per series. Defaults to 2. */
  valueLabelMinCount?: number;
  /** Value axis. Defaults to `left`. */
  yAxisId?: string;
}

const LABEL_SPACING = 80;
const LABEL_OFFSET = 8;

/** Evenly sampled row indexes for value labels. */
function sampleIndexes(count: number, length: number): number[] {
  const indexes = Array.from({ length: count }, (_, i) =>
    Math.round((i * (length - 1)) / Math.max(1, count - 1)),
  );
  return Array.from(new Set(indexes));
}

/** White-to-transparent mask stops that fade the left and right edges. */
function EdgeFadeGradient({
  id,
  left,
  right,
}: {
  id: string;
  left: number;
  right: number;
}) {
  return (
    <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stopColor="white" stopOpacity={left ? 0 : 1} />
      <stop offset={left / 100} stopColor="white" stopOpacity={1} />
      <stop offset={1 - right / 100} stopColor="white" stopOpacity={1} />
      <stop offset="1" stopColor="white" stopOpacity={right ? 0 : 1} />
    </linearGradient>
  );
}

/** Paint of an area: an explicit fill, then a pattern, then the gradient. */
function areaFill(
  fill: string | undefined,
  pattern: ChartPatternPreset | undefined,
  id: string,
): string {
  if (fill) {
    return fill;
  }
  return pattern ? chartPatternFill(`${id}-pattern`) : `url(#${id}-fill)`;
}

/** Height of a polyline through `points` at `x`, read from `key`; linear between points. */
function heightAt(
  points: SeriesPoint[],
  x: number,
  key: "y" | "y0",
): number | null {
  let prev: SeriesPoint | null = null;
  for (const p of points) {
    if (!p.defined) {
      continue;
    }
    if (p.x >= x) {
      if (!prev || p.x === prev.x) {
        return p[key];
      }
      const t = (x - prev.x) / (p.x - prev.x);
      return prev[key] + (p[key] - prev[key]) * t;
    }
    prev = p;
  }
  return prev ? prev[key] : null;
}

/** The dither cells of one area, as a single path over the area's frame. */
function useAreaDither(
  points: SeriesPoint[],
  options: AreaDitherOptions | null,
  plotHeight: number,
  stacked: boolean,
): string {
  const key = options ? JSON.stringify(options) : "";
  // biome-ignore lint/correctness/useExhaustiveDependencies: `key` stands for `options`.
  return useMemo(() => {
    if (!options) {
      return "";
    }
    const defined = points.filter((p) => p.defined);
    if (defined.length === 0 || plotHeight <= 0) {
      return "";
    }
    const relative = Math.min(
      1,
      Math.max(0, options.relative ?? (stacked ? 1 : 0.35)),
    );
    const left = Math.min(...defined.map((p) => p.x));
    const right = Math.max(...defined.map((p) => p.x));
    const top = Math.min(...defined.map((p) => p.y));
    const bottom = Math.max(...defined.map((p) => p.y0));
    return ditherPath({
      cell: options.cell ?? 3,
      density: (x, y) => {
        const lineY = heightAt(defined, x, "y") ?? top;
        const baseY = heightAt(defined, x, "y0") ?? bottom;
        const absolute = y / plotHeight;
        const own = (y - lineY) / Math.max(1, baseY - lineY);
        return 1 - (absolute + (own - absolute) * relative);
      },
      gamma: options.gamma ?? 1,
      gap: options.gap ?? 0,
      height: bottom - top,
      matrix: options.matrix ?? 8,
      width: right - left,
      x: left,
      y: top,
    }).d;
  }, [points, key, plotHeight, stacked]);
}

function AreaImpl({
  dataKey,
  yAxisId = "left",
  color,
  strokeColor,
  fillOpacity = 0.32,
  gradientToOpacity = 0,
  fadeBottom,
  strokeWidth = 2,
  curve,
  animate = true,
  showLine = true,
  showHighlight = true,
  fadeEdges,
  showMarkers = false,
  markers,
  connectNulls = true,
  dashFromIndex,
  dashArray = "4 4",
  pattern,
  dither,
  fill,
  showValue = false,
  valueLabelMinCount = 2,
  valueLabelMaxCount,
  valueLabelFormatter,
  valueLabelColor,
  fadeValueLabels = false,
  className,
}: AreaProps) {
  const chart = useChart();
  const id = useChartId("area");
  const series = chart.seriesFor(dataKey);
  const role = color ?? series?.color;
  const index = series?.index ?? 0;
  const points = useSeriesPoints(dataKey, { yAxisId });
  const curveFn = resolveCurve(curve);
  const fade = resolveFadeEdges(fadeEdges);
  const masked = fade.left > 0 || fade.right > 0;
  const fillPaint = chartColorVar(role, index);
  let ditherOptions: AreaDitherOptions | null = null;
  if (dither) {
    ditherOptions = dither === true ? {} : dither;
  }
  const ditherD = useAreaDither(
    points,
    ditherOptions,
    chart.innerHeight,
    chart.stacked,
  );
  const linePaint = chartColorVar(strokeColor ?? role, index);

  const fillD = areaPath(points, curveFn, connectNulls);
  const dashed = dashFromIndex !== undefined;
  const solid = dashed ? points.slice(0, dashFromIndex + 1) : points;
  const tail = dashed ? points.slice(dashFromIndex) : [];
  const lineD = linePath(solid, curveFn, connectNulls);
  const tailD = tail.length > 1 ? linePath(tail, curveFn, connectNulls) : "";
  const highlight = showHighlight
    ? highlightWindow(points, chart.activeIndex)
    : null;

  // Gradient: either top-to-bottom opacity, or a fade over the bottom N %.
  const fadesBottom = fadeBottom !== undefined;
  const bottomStart = fadesBottom
    ? 1 - Math.min(100, Math.max(0, fadeBottom)) / 100
    : 0;
  const bottomOpacity = fadesBottom ? 0 : gradientToOpacity;

  // Value labels, sampled evenly.
  const labelCount = Math.max(
    valueLabelMinCount,
    Math.min(
      valueLabelMaxCount ?? Math.floor(chart.innerWidth / LABEL_SPACING),
      points.length,
    ),
  );
  const labelIndexes = showValue
    ? sampleIndexes(labelCount, points.length)
    : [];
  const formatLabel = valueLabelFormatter ?? chart.format.value;
  const labelPaint = valueLabelColor
    ? chartColorVar(valueLabelColor)
    : linePaint;
  const maskUrl = masked ? `url(#${id}-mask)` : undefined;

  return (
    <g
      className={className}
      clipPath={animate ? `url(#${chart.revealClipId})` : undefined}
      data-series={dataKey}
      data-slot="chart-area"
    >
      <defs>
        <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={fillPaint} stopOpacity={fillOpacity} />
          {fadesBottom ? (
            <stop
              offset={bottomStart}
              stopColor={fillPaint}
              stopOpacity={fillOpacity}
            />
          ) : null}
          <stop offset="1" stopColor={fillPaint} stopOpacity={bottomOpacity} />
        </linearGradient>
        {pattern ? (
          <ChartPattern
            color={role ?? "chart-1"}
            id={`${id}-pattern`}
            preset={pattern}
          />
        ) : null}
        {masked ? (
          <>
            <EdgeFadeGradient
              id={`${id}-fade`}
              left={fade.left}
              right={fade.right}
            />
            <mask
              height={chart.height}
              id={`${id}-mask`}
              maskUnits="userSpaceOnUse"
              width={chart.innerWidth}
              x={0}
              y={-chart.margin.top}
            >
              <rect
                fill={`url(#${id}-fade)`}
                height={chart.height}
                width={chart.innerWidth}
                x={0}
                y={-chart.margin.top}
              />
            </mask>
          </>
        ) : null}
      </defs>
      <g mask={maskUrl}>
        {ditherOptions ? (
          <>
            <clipPath id={`${id}-dither-clip`}>
              <path d={fillD} />
            </clipPath>
            <path
              d={fillD}
              data-mark="area"
              fill={fillPaint}
              fillOpacity={ditherOptions.tint ?? 0.1}
              stroke="none"
            />
            <path
              clipPath={`url(#${id}-dither-clip)`}
              d={ditherD}
              data-mark="area-dither"
              data-slot="chart-area-dither"
              fill={chartColorVar(ditherOptions.color ?? role, index)}
              shapeRendering="crispEdges"
            />
          </>
        ) : (
          <path
            d={fillD}
            data-mark="area"
            fill={areaFill(fill, pattern, id)}
            stroke="none"
          />
        )}
        {showLine ? (
          <path
            d={lineD}
            data-mark="line"
            fill="none"
            stroke={linePaint}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={strokeWidth}
          />
        ) : null}
        {showLine && tailD ? (
          <path
            d={tailD}
            data-mark="line-tail"
            fill="none"
            stroke={linePaint}
            strokeDasharray={dashArray}
            strokeLinecap="round"
            strokeWidth={strokeWidth}
          />
        ) : null}
        {highlight ? (
          <g clipPath={`url(#${id}-highlight)`} data-slot="chart-highlight">
            <clipPath id={`${id}-highlight`}>
              <rect
                height={chart.height}
                width={highlight.width}
                x={highlight.x}
                y={-chart.margin.top}
              />
            </clipPath>
            <path
              d={lineD}
              fill="none"
              stroke={linePaint}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={strokeWidth + 1.5}
            />
            {tailD ? (
              <path
                d={tailD}
                fill="none"
                stroke={linePaint}
                strokeDasharray={dashArray}
                strokeLinecap="round"
                strokeWidth={strokeWidth + 1.5}
              />
            ) : null}
          </g>
        ) : null}
        {showMarkers ? (
          <SeriesMarkers
            color={strokeColor ?? role}
            index={index}
            markerStyle={markers}
            points={points}
          />
        ) : null}
      </g>
      {labelIndexes.length > 0 ? (
        <g
          data-slot="chart-value-labels"
          mask={fadeValueLabels ? maskUrl : undefined}
        >
          {labelIndexes.map((i) => {
            const p = points[i];
            const v = chart.valueOf(dataKey, i);
            if (!p?.defined || v === null) {
              return null;
            }
            return (
              <text
                className="font-medium text-xs tabular-nums"
                fill={labelPaint}
                key={`${dataKey}-${chart.xValues[i]?.toString() ?? i}`}
                paintOrder="stroke"
                stroke={CHART_CHROME.surface}
                strokeWidth={3}
                textAnchor="middle"
                x={p.x}
                y={p.y - LABEL_OFFSET}
              >
                {formatLabel(v)}
              </text>
            );
          })}
        </g>
      ) : null}
    </g>
  );
}

/** One measure of an `AreaChart` drawn as a filled area. */
export const Area = withChartRole(AreaImpl, { series: "area" });

export interface PatternAreaProps {
  /** Role of the pattern. Defaults to the palette position of the series it shadows. */
  color?: ChartColor;
  curve?: ChartCurve;
  dataKey: string;
  /** Fade the pattern out over the bottom N % of the area (0–100). Defaults to 0. */
  fadeBottom?: number;
  fadeEdges?: ChartFadeEdges;
  /** Pattern opacity. Defaults to 1. */
  fillOpacity?: number;
  /** Pattern to fill with. Defaults to `diagonal-up`. */
  pattern?: ChartPatternPreset;
  yAxisId?: string;
}

function PatternAreaImpl({
  dataKey,
  yAxisId = "left",
  pattern = "diagonal-up",
  color,
  curve,
  fillOpacity = 1,
  fadeBottom = 0,
  fadeEdges,
}: PatternAreaProps) {
  const chart = useChart();
  const id = useChartId("pattern-area");
  const series = chart.seriesFor(dataKey);
  const points = useSeriesPoints(dataKey, { yAxisId });
  const fade = resolveFadeEdges(fadeEdges);
  const d = areaPath(points, resolveCurve(curve), true);
  const bottom = 1 - Math.min(100, Math.max(0, fadeBottom)) / 100;
  return (
    <g clipPath={`url(#${chart.revealClipId})`} data-slot="chart-pattern-area">
      <defs>
        <ChartPattern
          color={color ?? series?.color ?? "chart-1"}
          id={`${id}-pattern`}
          preset={pattern}
        />
        <EdgeFadeGradient
          id={`${id}-mask-fill`}
          left={fade.left}
          right={fade.right}
        />
        <linearGradient id={`${id}-mask-bottom`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="white" stopOpacity={1} />
          <stop offset={bottom} stopColor="white" stopOpacity={1} />
          <stop offset="1" stopColor="white" stopOpacity={fadeBottom ? 0 : 1} />
        </linearGradient>
        <mask id={`${id}-mask`}>
          <rect
            fill={`url(#${id}-mask-fill)`}
            height={chart.innerHeight}
            width={chart.innerWidth}
          />
        </mask>
        <mask id={`${id}-mask2`}>
          <rect
            fill={`url(#${id}-mask-bottom)`}
            height={chart.innerHeight}
            width={chart.innerWidth}
          />
        </mask>
      </defs>
      <g mask={`url(#${id}-mask)`}>
        <path
          d={d}
          data-mark="area"
          fill={chartPatternFill(`${id}-pattern`)}
          mask={`url(#${id}-mask2)`}
          opacity={fillOpacity}
        />
      </g>
    </g>
  );
}

/** An area filled with a pattern; pair it with an `Area` that has `fillOpacity={0}` for the line. */
export const PatternArea = withChartRole(PatternAreaImpl, {});

export default AreaChart;
