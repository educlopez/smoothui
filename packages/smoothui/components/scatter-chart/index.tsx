// biome-ignore-all lint/suspicious/noBitwiseOperators: the seeded jitter hash mixes 32-bit integers.
"use client";

import type { ChartXValue } from "@repo/smoothui/components/chart";
import {
  CartesianChart,
  type CartesianChartProps,
  type ChartColor,
  chartColorVar,
  isChartColor,
  useChart,
  useSeriesPoints,
  withChartRole,
} from "@repo/smoothui/components/chart";
import * as React from "react";
import { normalizeScatterFamilyChildren } from "./scatter-series-normalize";
import { hasContinuousX, insetXDomain } from "./scatter-x-inset";

/** Spread for points that share an x value: `true`, a fraction of the step, or `{ x, y, seed }`. */
export type ScatterJitter =
  | boolean
  | number
  | { x?: number; y?: number; seed?: number };

interface ResolvedJitter {
  seed: number;
  /** Horizontal spread as a fraction of the smallest step between x values, 0–1. */
  x: number;
  /** Largest vertical offset in pixels, up or down. */
  y: number;
}

const DEFAULT_JITTER_X = 0.35;

/** The jitter settings for a `jitter` prop; null when off. */
export function resolveScatterJitter(
  jitter: ScatterJitter | undefined,
): ResolvedJitter | null {
  if (jitter === undefined || jitter === false) {
    return null;
  }
  if (jitter === true) {
    return { seed: 1, x: DEFAULT_JITTER_X, y: 0 };
  }
  if (typeof jitter === "number") {
    return { seed: 1, x: Math.min(1, Math.max(0, jitter)), y: 0 };
  }
  return {
    seed: jitter.seed ?? 1,
    x: Math.min(1, Math.max(0, jitter.x ?? 0)),
    y: Math.max(0, jitter.y ?? 0),
  };
}

const ScatterJitterContext = React.createContext<ResolvedJitter | null>(null);

/** A deterministic number in [0, 1) for a seed and two integers (no Math.random, same on server and client). */
function seededUnit(seed: number, a: number, b: number): number {
  let t = (seed * 2_654_435_761) ^ (a * 2_246_822_519) ^ (b * 3_266_489_917);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
}

/**
 * Points placed by two numeric values, optionally sized by a third, with jitter for overlapping categories and the shared tooltip and keyboard.
 * Correlation or clusters between two measures. Choose LineChart when x is time, BoxPlotChart for distributions per category.
 */
export interface ScatterChartProps extends CartesianChartProps {
  /** Formats the x axis and the tooltip heading. Same as `formatX`, which wins when both are set. */
  formatXLabel?: (value: ChartXValue) => string;
  /**
   * Spread points that share an x value (a strip plot). `true` spreads across 0.35 of the step between x values; a
   * number sets that fraction; `{ x, y, seed }` adds a vertical offset in pixels and picks another pattern. Offsets are
   * seeded, so points never move between renders.
   */
  jitter?: ScatterJitter;
}

/**
 * A scatter chart: one point per row and series, on a time, number or label axis. Compose it with `Scatter` series and
 * the chart utilities (`ChartGrid`, `ChartXAxis`, `ChartYAxis`, `ChartTooltip`).
 */
export function ScatterChart({
  jitter,
  formatXLabel,
  formatX,
  children,
  data,
  xDataKey = "date",
  xDomain,
  ...props
}: ScatterChartProps) {
  const resolved = React.useMemo(() => resolveScatterJitter(jitter), [jitter]);
  const rows = React.useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const normalized = React.useMemo(
    () => normalizeScatterFamilyChildren(children),
    [children],
  );
  const paddedDomain = React.useMemo(
    () =>
      !xDomain && resolved && resolved.x > 0 && hasContinuousX(rows, xDataKey)
        ? insetXDomain(rows, xDataKey, resolved.x / 2 + 0.15)
        : undefined,
    [xDomain, resolved, rows, xDataKey],
  );
  return (
    <ScatterJitterContext.Provider value={resolved}>
      <CartesianChart
        {...props}
        data={rows}
        xDataKey={xDataKey}
        xDomain={xDomain ?? paddedDomain}
        formatX={formatX ?? formatXLabel}
        options={{ name: "scatter-chart", skeleton: "block" }}
      >
        {normalized}
      </CartesianChart>
    </ScatterJitterContext.Provider>
  );
}

export interface ScatterProps {
  /** Draw with the chart's reveal. Defaults to true. */
  animate?: boolean;
  className?: string;
  /** Role of the series (tooltip, legend, dots). Defaults to the palette position of the series. */
  color?: ChartColor;
  /** Key of the values in each row. */
  dataKey: string;
  /** Dim the other points while one is active. Defaults to true. */
  fadeOnHover?: boolean;
  /** Role of the dot fill when it differs from `color`, or any paint such as `url(#id)` of a `ChartDitherPattern` or
   * `PatternPreset`. */
  fill?: ChartColor | (string & {});
  /** Leave the series out of the tooltip and announcements. */
  hideFromTooltip?: boolean;
  /** Blur of dimmed points in pixels when `inactiveMode` is `blur`. Defaults to 2. */
  inactiveBlur?: number;
  /** `blur` adds `inactiveBlur` on top of the dimming. Defaults to `opacity`. */
  inactiveMode?: "opacity" | "blur";
  /** Opacity of dimmed points. Defaults to 0.3. */
  inactiveOpacity?: number;
  /** Name in the tooltip, legend and announcements. Defaults to `dataKey`. */
  name?: string;
  /** Dot radius in pixels. Defaults to 5. */
  radius?: number;
  /** Gap between the dot and its ring, in pixels. Defaults to 2. */
  ringGap?: number;
  /** Scale up the active point. Defaults to true. */
  showActiveHighlight?: boolean;
  /** Role of the outer ring. Defaults to the fill. */
  stroke?: ChartColor;
  /** Width of the outer ring in pixels; rings are opt-in. Defaults to 0. */
  strokeWidth?: number;
  /** Value axis. Defaults to `left`; pair `right` with a `ChartYAxis yAxisId="right"`. */
  yAxisId?: string;
  /** Colour the dots by height: `true` goes from `negative` (low) to `positive` (high); or pick the two roles. */
  yGradient?: boolean | { from?: ChartColor; to?: ChartColor };
}

const ACTIVE_SCALE = 1.4;

function ScatterImpl({
  dataKey,
  yAxisId = "left",
  color,
  fill,
  stroke,
  strokeWidth = 0,
  ringGap = 2,
  radius = 5,
  fadeOnHover = true,
  inactiveOpacity = 0.3,
  inactiveMode = "opacity",
  inactiveBlur = 2,
  showActiveHighlight = true,
  yGradient,
  animate = true,
  className,
}: ScatterProps) {
  const chart = useChart();
  const jitter = React.useContext(ScatterJitterContext);
  const series = chart.seriesFor(dataKey);
  const index = series?.index ?? 0;
  const customPaint = fill !== undefined && !isChartColor(fill) ? fill : null;
  const dotRole =
    (isChartColor(fill) ? fill : undefined) ?? color ?? series?.color;
  const gradient = yGradient
    ? {
        from: (typeof yGradient === "object" && yGradient.from) || "negative",
        to: (typeof yGradient === "object" && yGradient.to) || "positive",
      }
    : null;
  const dotPaint = customPaint ?? chartColorVar(dotRole, index);
  // Height colour: the share of the top role at a pixel height (top of the plot = all `to`).
  const heightPaint = (y: number) => {
    if (!gradient || customPaint) {
      return dotPaint;
    }
    const t =
      chart.innerHeight > 0
        ? Math.min(1, Math.max(0, 1 - y / chart.innerHeight))
        : 0.5;
    return `color-mix(in oklab, ${chartColorVar(gradient.to)} ${Math.round(t * 100)}%, ${chartColorVar(gradient.from)})`;
  };
  const ringPaint = chartColorVar(stroke ?? dotRole, index);
  const points = useSeriesPoints(dataKey, { yAxisId });

  // Smallest gap between distinct x positions, in pixels: the step the jitter spreads across.
  const stepPx = React.useMemo(() => {
    if (!jitter) {
      return 0;
    }
    const xs = [
      ...new Set(
        points.map((p) => Math.round(p.x * 100) / 100).filter(Number.isFinite),
      ),
    ].sort((a, b) => a - b);
    let step = Number.POSITIVE_INFINITY;
    for (let i = 1; i < xs.length; i += 1) {
      step = Math.min(step, xs[i] - xs[i - 1]);
    }
    return Number.isFinite(step) ? step : chart.bandWidth;
  }, [jitter, points, chart.bandWidth]);

  const active = chart.activeIndex;
  const dimming = fadeOnHover && active !== null;
  const { hover } = chart.motion;
  const easing = `cubic-bezier(${hover.ease.join(",")})`;
  const transition = chart.motion.reduced
    ? undefined
    : ["opacity", "transform", "filter"]
        .map((property) => `${property} ${hover.duration}s ${easing}`)
        .join(", ");

  return (
    <g
      data-slot="chart-scatter"
      data-series={dataKey}
      className={className}
      clipPath={animate ? `url(#${chart.revealClipId})` : undefined}
    >
      {points.map((point, i) => {
        if (
          !(
            point.defined &&
            Number.isFinite(point.x) &&
            Number.isFinite(point.y)
          )
        ) {
          return null;
        }
        const dx =
          jitter && jitter.x > 0
            ? (seededUnit(jitter.seed, i, index) - 0.5) * jitter.x * stepPx
            : 0;
        const dy =
          jitter && jitter.y > 0
            ? (seededUnit(jitter.seed + 7, i, index) - 0.5) * 2 * jitter.y
            : 0;
        const isActive = active === i;
        const dimmed = dimming && !isActive;
        return (
          <g
            // biome-ignore lint/suspicious/noArrayIndexKey: one point per row, keyed by row position
            key={i}
            transform={`translate(${point.x + dx},${point.y + dy})`}
          >
            <g
              data-mark="point"
              data-active={isActive || undefined}
              opacity={dimmed ? inactiveOpacity : 1}
              style={{
                filter:
                  dimmed && inactiveMode === "blur"
                    ? `blur(${inactiveBlur}px)`
                    : undefined,
                transform:
                  isActive && showActiveHighlight
                    ? `scale(${ACTIVE_SCALE})`
                    : undefined,
                transformBox: "fill-box",
                transformOrigin: "center",
                transition,
              }}
            >
              <circle r={radius} fill={heightPaint(point.y)} />
              {strokeWidth > 0 && (
                <circle
                  r={radius + ringGap + strokeWidth / 2}
                  fill="none"
                  stroke={ringPaint}
                  strokeWidth={strokeWidth}
                />
              )}
            </g>
          </g>
        );
      })}
    </g>
  );
}

/** One measure of a ScatterChart (or ComposedChart) drawn as points. */
export const Scatter = withChartRole(ScatterImpl, {
  series: "scatter",
  stackable: false,
});

// Helpers shared with the composed, candlestick and live charts.
export type { ScatterFamilyMessages } from "./scatter-family-messages";
export {
  scatterFamilyMessages,
  useScatterFamilyMessages,
} from "./scatter-family-messages";
export { normalizeScatterFamilyChildren } from "./scatter-series-normalize";
export { hasContinuousX, insetXDomain, smallestXStep } from "./scatter-x-inset";

export default ScatterChart;
