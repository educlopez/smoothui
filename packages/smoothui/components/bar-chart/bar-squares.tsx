"use client";

import {
  CHART_CHROME,
  type ChartColor,
  ChartPattern,
  type ChartPatternPreset,
  chartColorVar,
  chartPatternFill,
  useChart,
  useChartId,
  withChartRole,
} from "@repo/smoothui/components/chart";
import { motion, useReducedMotion } from "motion/react";
import {
  type BarRect,
  barGroupKeys,
  useBarLayout,
  useBarRects,
  useHoverTransition,
  useRowOpacity,
} from "./bar-context";

/** Square cells of one column from its base: count, size and the step between them. */
export function squareColumn(
  length: number,
  size: number,
  gap: number,
  fit: boolean,
): { count: number; step: number } {
  if (!(size > 0 && length > 0)) {
    return { count: 0, step: size + gap };
  }
  const count = Math.max(0, Math.floor((length + gap) / (size + gap)));
  if (!fit || count < 2) {
    return { count, step: size + gap };
  }
  return { count, step: size + (length - count * size) / (count - 1) };
}

function squareSizing(
  rect: BarRect,
  gapProp: number | undefined,
  fitProp: boolean | undefined,
  snap: ReturnType<typeof useBarLayout>["squareSnap"],
) {
  const gap = gapProp ?? snap?.squareGap ?? 3;
  const fit = fitProp ?? snap?.fit ?? false;
  return { fit, gap, size: rect.thickness };
}

export interface BarSquaresProps {
  /** Cascade the squares upward on entry. Defaults to true. */
  animate?: boolean;
  className?: string;
  /** Role of the squares. Defaults to the palette position of the series. */
  color?: ChartColor;
  /** Key of the values in each row. */
  dataKey: string;
  /** Opacity of the other columns while one is active. Defaults to 0.3. */
  fadedOpacity?: number;
  /** Paint instead of the role, such as `url(#id)` of a `ChartDitherPattern` or `PatternPreset`. Replaces `pattern`. */
  fill?: string;
  /** Gradient stops from the base (0) to the value end (100). */
  gradientStops?: { offset: number; color: ChartColor }[];
  /** Gap between grouped series columns in pixels. Defaults to `squareSnap.groupGap`, else 4. */
  groupGap?: number;
  /** Leave the series out of the tooltip and announcements. */
  hideFromTooltip?: boolean;
  /** Name in the tooltip, legend and announcements. Defaults to `dataKey`. */
  name?: string;
  /** Fill the squares with a pattern in the series role instead of a solid fill. */
  pattern?: ChartPatternPreset;
  /** Spread the gaps so each column fills its height exactly. Defaults to `squareSnap.fit`, else false. */
  squareFit?: boolean;
  /** Gap between squares in pixels. Defaults to the chart's `squareSnap.squareGap`, else 3. */
  squareGap?: number;
  /** Corner radius as a share of the square size, 0–0.5. Defaults to 0.25. */
  squareRadius?: number;
  /** Seconds between one column's entry and the next. */
  staggerDelay?: number;
  /** Fill each column with a gradient through `gradientStops`. Defaults to false. */
  useGradient?: boolean;
  /** Value axis. Defaults to `left`. */
  yAxisId?: string;
}

function BarSquaresImpl({
  dataKey,
  yAxisId,
  color,
  pattern,
  fill: fillProp,
  squareGap,
  squareRadius = 0.25,
  squareFit,
  useGradient = false,
  gradientStops,
  groupGap,
  fadedOpacity = 0.3,
  animate = true,
  staggerDelay,
  className,
}: BarSquaresProps) {
  const chart = useChart();
  const layout = useBarLayout();
  const id = useChartId("bar-squares");
  const series = chart.seriesFor(dataKey);
  const role: ChartColor = color ?? series?.color ?? "chart-1";
  const opacityOf = useRowOpacity(fadedOpacity);
  const reduced = useReducedMotion() === true;
  const hover = useHoverTransition(reduced);
  const rects = useBarRects(dataKey, {
    animate,
    groupGap: groupGap ?? layout.squareSnap?.groupGap ?? 4,
    staggerDelay,
    yAxisId,
  });
  if (chart.orientation !== "vertical") {
    return null;
  }
  const stops = useGradient && gradientStops?.length ? gradientStops : null;

  return (
    <g
      data-slot="chart-bar-squares"
      data-series={dataKey}
      className={className}
    >
      <defs>
        {pattern ? (
          <ChartPattern id={`${id}-pattern`} preset={pattern} color={role} />
        ) : null}
      </defs>
      {rects.map((rect) => {
        if (!rect.defined) {
          return null;
        }
        const { gap, fit, size } = squareSizing(
          rect,
          squareGap,
          squareFit,
          layout.squareSnap,
        );
        const { count, step } = squareColumn(rect.length, size, gap, fit);
        const toward = rect.endPixel <= rect.basePixel ? -1 : 1;
        const radius = Math.min(0.5, Math.max(0, squareRadius)) * size;
        const gradientId = `${id}-gradient-${rect.index}`;
        let fill = chartColorVar(role);
        if (fillProp) {
          fill = fillProp;
        } else if (pattern) {
          fill = chartPatternFill(`${id}-pattern`);
        } else if (stops) {
          fill = `url(#${gradientId})`;
        }
        return (
          <motion.g
            key={rect.index}
            initial={false}
            animate={{ opacity: opacityOf(rect.index) }}
            transition={hover}
          >
            {stops ? (
              <defs>
                <linearGradient
                  id={gradientId}
                  gradientUnits="userSpaceOnUse"
                  x1={0}
                  x2={0}
                  y1={rect.basePixel}
                  y2={rect.basePixel + toward * Math.max(rect.length, 1)}
                >
                  {stops.map((stop) => (
                    <stop
                      key={`${stop.offset}-${stop.color}`}
                      offset={Math.min(100, Math.max(0, stop.offset)) / 100}
                      stopColor={chartColorVar(stop.color)}
                    />
                  ))}
                </linearGradient>
              </defs>
            ) : null}
            <g data-mark="bar" data-index={rect.index} data-end={rect.end}>
              {Array.from({ length: count }, (_, k) => {
                const near = rect.basePixel + toward * k * step;
                const y = toward < 0 ? near - size : near;
                return (
                  <rect
                    key={y}
                    data-square=""
                    x={rect.x}
                    y={y}
                    width={size}
                    height={size}
                    rx={radius}
                    fill={fill}
                  />
                );
              })}
            </g>
          </motion.g>
        );
      })}
    </g>
  );
}

/** A bar drawn as a column of discrete squares (vertical charts). One per series, grouped like `Bar`. */
export const BarSquares = withChartRole(BarSquaresImpl, {
  series: "bar",
  stackable: false,
});

export interface BarColumnTrackProps {
  /** Role of the track. Unset, it takes the grid role. */
  color?: ChartColor;
  /** Paint of the track instead of its role, such as `url(#id)` of a `PatternPreset`. Replaces `pattern`. */
  fill?: string;
  /** Match `BarSquares` `groupGap`. */
  groupGap?: number;
  /** Track opacity. Defaults to 0.3. */
  opacity?: number;
  /** Fill the track with a pattern instead. */
  pattern?: ChartPatternPreset;
  /** Match `BarSquares` `squareFit`. */
  squareFit?: boolean;
  /** Match `BarSquares` `squareGap`. */
  squareGap?: number;
  /** Match `BarSquares` `squareRadius`. Defaults to 0.25. */
  squareRadius?: number;
}

function TrackColumn({
  dataKey,
  fill,
  opacity,
  squareGap,
  squareRadius,
  squareFit,
  groupGap,
}: Omit<BarColumnTrackProps, "color" | "pattern"> & {
  dataKey: string;
  fill: string;
}) {
  const layout = useBarLayout();
  const rects = useBarRects(dataKey, {
    groupGap: groupGap ?? layout.squareSnap?.groupGap ?? 4,
  });
  return (
    <g data-series-track={dataKey} opacity={opacity}>
      {rects.map((rect) => {
        if (!rect.defined) {
          return null;
        }
        const { gap, fit, size } = squareSizing(
          rect,
          squareGap,
          squareFit,
          layout.squareSnap,
        );
        const filled = squareColumn(rect.length, size, gap, fit).count;
        const full = squareColumn(rect.basePixel, size, gap, fit);
        const radius = Math.min(0.5, Math.max(0, squareRadius ?? 0.25)) * size;
        if (rect.endPixel > rect.basePixel) {
          return null;
        }
        return (
          <g key={rect.index}>
            {Array.from(
              { length: Math.max(0, full.count - filled) },
              (_, k) => {
                const y = rect.basePixel - (filled + k) * full.step - size;
                return y < -0.5 ? null : (
                  <rect
                    key={y}
                    x={rect.x}
                    y={y}
                    width={size}
                    height={size}
                    rx={radius}
                    fill={fill}
                  />
                );
              },
            )}
          </g>
        );
      })}
    </g>
  );
}

function BarColumnTrackImpl({
  color,
  pattern,
  fill: fillProp,
  opacity = 0.3,
  ...rest
}: BarColumnTrackProps) {
  const chart = useChart();
  const id = useChartId("bar-track");
  if (chart.orientation !== "vertical") {
    return null;
  }
  let fill: string = CHART_CHROME.grid;
  if (fillProp) {
    fill = fillProp;
  } else if (pattern) {
    fill = chartPatternFill(`${id}-pattern`);
  } else if (color) {
    fill = chartColorVar(color);
  }
  return (
    <g data-slot="chart-bar-column-track">
      <defs>
        {pattern ? (
          <ChartPattern
            id={`${id}-pattern`}
            preset={pattern}
            color={color ?? "comparison"}
          />
        ) : null}
      </defs>
      {barGroupKeys(chart).map((key) => (
        <TrackColumn
          key={key}
          dataKey={key}
          fill={fill}
          opacity={opacity}
          {...rest}
        />
      ))}
    </g>
  );
}

/** The empty space above each square column, as a quiet track of squares. Place it before `BarSquares`. */
export const BarColumnTrack = withChartRole(BarColumnTrackImpl, {});
