"use client";

import {
  FadeMask,
  fadeInStyle,
  isContinuous,
  useRevealed,
  xValueToNumber,
} from "./chart-annotation-shared";
import { type ChartColor, chartColorVar } from "./chart-colors";
import { useChart, withChartRole } from "./chart-context";
import { useTweenedNumbers } from "./chart-motion";
import { useChartId } from "./chart-patterns";

/** Slope and intercept of the least-squares line `y = slope * x + intercept`. */
export interface LeastSquaresFit {
  intercept: number;
  slope: number;
}

/**
 * Ordinary least-squares fit through the points with finite `x` and `y`. Null with fewer than two usable points or when
 * every `x` is the same.
 */
export function leastSquares(
  points: { x: number; y: number }[],
): LeastSquaresFit | null {
  const usable = points.filter(
    (p) => Number.isFinite(p.x) && Number.isFinite(p.y),
  );
  const n = usable.length;
  if (n < 2) {
    return null;
  }
  let sx = 0;
  let sy = 0;
  for (const p of usable) {
    sx += p.x;
    sy += p.y;
  }
  const mx = sx / n;
  const my = sy / n;
  let sxy = 0;
  let sxx = 0;
  for (const p of usable) {
    sxy += (p.x - mx) * (p.y - my);
    sxx += (p.x - mx) * (p.x - mx);
  }
  if (sxx === 0) {
    return null;
  }
  const slope = sxy / sxx;
  return { intercept: my - slope * mx, slope };
}

/**
 * @description A straight trend through a series by least squares, dashed in the comparison role, with an optional label of the slope.
 * @whenToUse Showing the direction of a noisy series.
 */
export interface ChartTrendLineProps {
  /** Fade in after the reveal and tween to a new fit. Defaults to true. */
  animate?: boolean;
  className?: string;
  /** Series to fit. */
  dataKey: string;
  /** Fade one or both ends. Defaults to false. */
  fadeEdges?: boolean | "left" | "right";
  /** Fade size as a percentage of the line per faded end (0–50). Defaults to 15. */
  fadeEdgesLength?: number;
  /** End role of the `gradient` style. Defaults to `chart-5`. */
  gradientEnd?: ChartColor;
  /** Start role of the `gradient` style. Defaults to `stroke`. */
  gradientStart?: ChartColor;
  /** Line opacity. Defaults to 1. */
  opacity?: number;
  /** Role of the line. Defaults to the role of the fitted series. */
  stroke?: ChartColor;
  /** Dash pattern for `dashed`. Defaults to `"6 4"`. */
  strokeDasharray?: string;
  /** Defaults to `dashed`. */
  strokeStyle?: "solid" | "dashed" | "gradient";
  /** Line width. Defaults to 2. */
  strokeWidth?: number;
  /** Value axis. Defaults to `left`. */
  yAxisId?: string;
}

function ChartTrendLineImpl({
  dataKey,
  stroke,
  strokeWidth = 2,
  strokeStyle = "dashed",
  strokeDasharray = "6 4",
  gradientStart,
  gradientEnd = "chart-5",
  fadeEdges = false,
  fadeEdgesLength = 15,
  opacity = 1,
  yAxisId = "left",
  animate = true,
  className,
}: ChartTrendLineProps) {
  const chart = useChart();
  const id = useChartId("trend-line");
  const revealed = useRevealed(chart);
  const series = chart.seriesFor(dataKey);
  const role = stroke ?? series?.color;
  const index = series?.index ?? 0;

  // Dates and numbers fit on their own value; labels and bands fit on the row index.
  const continuous = isContinuous(chart);
  const xs = chart.xValues.map((x, i) => (continuous ? xValueToNumber(x) : i));
  const points = xs.map((x, i) => ({
    x,
    y: chart.valueOf(dataKey, i) ?? Number.NaN,
  }));
  const fit = leastSquares(points);
  const definedRows = xs
    .map((x, i) => (Number.isFinite(x) ? i : -1))
    .filter((i) => i !== -1);
  const [first] = definedRows;
  const last = definedRows.at(-1);
  const target =
    fit && first !== undefined && last !== undefined
      ? [
          fit.slope * xs[first] + fit.intercept,
          fit.slope * xs[last] + fit.intercept,
        ]
      : [Number.NaN, Number.NaN];
  const tweened = useTweenedNumbers(
    target,
    animate ? chart.motion.replace : { ...chart.motion.replace, duration: 0 },
  );
  if (!fit || first === undefined || last === undefined || first === last) {
    return null;
  }

  const a = chart.toPixel(first, tweened[0] ?? target[0], yAxisId);
  const b = chart.toPixel(last, tweened[1] ?? target[1], yAxisId);
  if (![a.x, a.y, b.x, b.y].every(Number.isFinite)) {
    return null;
  }

  const fadeSize = Math.min(50, Math.max(0, fadeEdgesLength)) / 100;
  const fade = {
    end: fadeEdges === true || fadeEdges === "right" ? fadeSize : 0,
    start: fadeEdges === true || fadeEdges === "left" ? fadeSize : 0,
  };
  const masked = fade.start > 0 || fade.end > 0;
  const paint =
    strokeStyle === "gradient"
      ? `url(#${id}-gradient)`
      : chartColorVar(role, index);
  const pad = strokeWidth * 2;
  const box = {
    height: Math.abs(b.y - a.y) + pad * 2,
    width: Math.abs(b.x - a.x) + pad * 2,
    x: Math.min(a.x, b.x) - pad,
    y: Math.min(a.y, b.y) - pad,
  };

  return (
    <g
      data-slot="chart-trend-line"
      data-series={dataKey}
      className={className}
      pointerEvents="none"
      clipPath={`url(#${chart.plotClipId})`}
      style={{ ...(animate ? fadeInStyle(chart, revealed) : undefined) }}
    >
      <defs>
        {strokeStyle === "gradient" && (
          <linearGradient
            id={`${id}-gradient`}
            gradientUnits="userSpaceOnUse"
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
          >
            <stop
              offset="0"
              stopColor={chartColorVar(gradientStart ?? role, index)}
            />
            <stop offset="1" stopColor={chartColorVar(gradientEnd)} />
          </linearGradient>
        )}
        {masked ? (
          <FadeMask
            id={`${id}-fade`}
            {...box}
            direction="custom"
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            fade={fade}
          />
        ) : null}
      </defs>
      <line
        data-mark="trend-line"
        data-slope={fit.slope}
        x1={a.x}
        y1={a.y}
        x2={b.x}
        y2={b.y}
        stroke={paint}
        strokeWidth={strokeWidth}
        strokeOpacity={opacity}
        strokeLinecap="round"
        strokeDasharray={strokeStyle === "dashed" ? strokeDasharray : undefined}
        mask={masked ? `url(#${id}-fade)` : undefined}
      />
    </g>
  );
}

/**
 * A least-squares regression line through one series, across the full data range. Dates and numbers fit on their own
 * value; labels and bars fit on the row index, so the line runs through bar centres.
 */
export const ChartTrendLine = withChartRole(ChartTrendLineImpl, {});
