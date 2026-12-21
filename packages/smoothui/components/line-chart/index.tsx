"use client";

import {
  areaPath,
  CartesianChart,
  type CartesianChartProps,
  type ChartColor,
  type ChartCurve,
  type ChartFadeEdges,
  chartColorVar,
  highlightWindow,
  linePath,
  resolveCurve,
  resolveFadeEdges,
  type SeriesMarkerStyle,
  SeriesMarkers,
  useChart,
  useChartId,
  useSeriesPoints,
  withChartRole,
} from "@repo/smoothui/components/chart";

/**
 * Props of `LineChart`: the shared cartesian root props (data, format, status, accessibility, motion and
 * interaction). Compose `Line` children with `ChartGrid`, `ChartXAxis`, `ChartYAxis`, `ChartTooltip` and
 * `ChartLegend`.
 */
export type LineChartProps = CartesianChartProps;

/**
 * A line chart: rows along a time or category axis, one `Line` child per measure. Colours come by position from the
 * chart palette, numbers and dates follow one format, and the plot is a keyboard group with a live region.
 */
export function LineChart(props: LineChartProps) {
  return (
    <CartesianChart
      {...props}
      options={{ name: "line-chart", skeleton: "line" }}
    />
  );
}

export interface LineProps {
  /** Draw with the chart's reveal. Defaults to true. */
  animate?: boolean;
  className?: string;
  /** Role of the line. Defaults to the palette position of the series. */
  color?: ChartColor;
  /** Join across missing values (`null`, `undefined`, `NaN`); false leaves a gap. Defaults to true. */
  connectNulls?: boolean;
  /** Curve name or d3 curve. Defaults to `monotone`. */
  curve?: ChartCurve;
  /** Dash pattern of the tail. Defaults to `"4 4"`. */
  dashArray?: string;
  /** Row index from which the line turns dashed (a forecast tail). */
  dashFromIndex?: number;
  /** Key of the values in each row. */
  dataKey: string;
  /** Fade the line at the plot's left and right edges. */
  fadeEdges?: ChartFadeEdges;
  /** Paint of an area under the line, down to the baseline, such as `url(#id)` of a `ChartDitherPattern` or
   * `PatternPreset`. Unset draws the line alone. */
  fill?: string;
  /** A soft blurred copy under the line. Defaults to false. */
  glow?: boolean;
  /** Leave the series out of the tooltip and announcements. */
  hideFromTooltip?: boolean;
  /** Marker look when `showMarkers` is on. */
  markers?: SeriesMarkerStyle;
  /** Name in the tooltip, legend and announcements. Defaults to `dataKey`. */
  name?: string;
  /** Draw the segment around the active point slightly thicker. Defaults to true. */
  showHighlight?: boolean;
  /** Ring markers at every point. Defaults to false. */
  showMarkers?: boolean;
  /** Dash pattern for the whole line. */
  strokeDasharray?: string;
  /** Two roles for a gradient along the line, start to end. Wins over `color`. */
  strokeGradient?: [ChartColor, ChartColor];
  /** Line width in pixels. Defaults to 2. */
  strokeWidth?: number;
  /** Value axis. Defaults to `left`; pair `right` with a `ChartYAxis yAxisId="right"`. */
  yAxisId?: string;
}

function LineImpl({
  dataKey,
  yAxisId = "left",
  color,
  strokeGradient,
  strokeWidth = 2,
  curve,
  strokeDasharray,
  dashFromIndex,
  dashArray = "4 4",
  connectNulls = true,
  animate = true,
  fadeEdges,
  glow = false,
  fill,
  showHighlight = true,
  showMarkers = false,
  markers,
  className,
}: LineProps) {
  const chart = useChart();
  const id = useChartId("line");
  const series = chart.seriesFor(dataKey);
  const role = color ?? series?.color;
  const index = series?.index ?? 0;
  const points = useSeriesPoints(dataKey, { yAxisId });
  const curveFn = resolveCurve(curve);
  const fade = resolveFadeEdges(fadeEdges);
  const highlight = showHighlight
    ? highlightWindow(points, chart.activeIndex)
    : null;

  const dashed = dashFromIndex !== undefined;
  const solidPoints = dashed ? points.slice(0, dashFromIndex + 1) : points;
  const tailPoints = dashed ? points.slice(dashFromIndex) : [];
  const d = linePath(solidPoints, curveFn, connectNulls);
  const tail =
    tailPoints.length > 1 ? linePath(tailPoints, curveFn, connectNulls) : "";
  const paint = strokeGradient
    ? `url(#${id}-gradient)`
    : chartColorVar(role, index);
  const masked = fade.left > 0 || fade.right > 0;

  return (
    <g
      className={className}
      clipPath={animate ? `url(#${chart.revealClipId})` : undefined}
      data-series={dataKey}
      data-slot="chart-line"
    >
      <defs>
        {strokeGradient ? (
          <linearGradient id={`${id}-gradient`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor={chartColorVar(strokeGradient[0])} />
            <stop offset="1" stopColor={chartColorVar(strokeGradient[1])} />
          </linearGradient>
        ) : null}
        {masked ? (
          <>
            <linearGradient id={`${id}-fade`} x1="0" x2="1" y1="0" y2="0">
              <stop
                offset="0"
                stopColor="white"
                stopOpacity={fade.left ? 0 : 1}
              />
              <stop
                offset={fade.left / 100}
                stopColor="white"
                stopOpacity={1}
              />
              <stop
                offset={1 - fade.right / 100}
                stopColor="white"
                stopOpacity={1}
              />
              <stop
                offset="1"
                stopColor="white"
                stopOpacity={fade.right ? 0 : 1}
              />
            </linearGradient>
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
        {glow ? (
          <filter
            height="200%"
            id={`${id}-glow`}
            width="120%"
            x="-10%"
            y="-50%"
          >
            <feGaussianBlur stdDeviation={strokeWidth * 2} />
          </filter>
        ) : null}
      </defs>
      <g mask={masked ? `url(#${id}-mask)` : undefined}>
        {fill ? (
          <path
            d={areaPath(points, curveFn, connectNulls)}
            data-mark="area"
            fill={fill}
            stroke="none"
          />
        ) : null}
        {glow ? (
          <path
            d={d}
            fill="none"
            filter={`url(#${id}-glow)`}
            opacity={0.45}
            stroke={paint}
            strokeWidth={strokeWidth * 2}
          />
        ) : null}
        <path
          d={d}
          data-mark="line"
          fill="none"
          stroke={paint}
          strokeDasharray={strokeDasharray}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={strokeWidth}
        />
        {tail ? (
          <path
            d={tail}
            data-mark="line-tail"
            fill="none"
            stroke={paint}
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
              d={d}
              fill="none"
              stroke={paint}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={strokeWidth + 1.5}
            />
            {tail ? (
              <path
                d={tail}
                fill="none"
                stroke={paint}
                strokeDasharray={dashArray}
                strokeLinecap="round"
                strokeWidth={strokeWidth + 1.5}
              />
            ) : null}
          </g>
        ) : null}
        {showMarkers ? (
          <SeriesMarkers
            color={role}
            index={index}
            markerStyle={markers}
            points={points}
          />
        ) : null}
      </g>
    </g>
  );
}

/** One measure of a `LineChart` drawn as a line. */
export const Line = withChartRole(LineImpl, {
  series: "line",
  stackable: false,
});

export default LineChart;
