"use client";

import {
  CHART_CHROME,
  type ChartColor,
  ChartPattern,
  type ChartPatternPreset,
  chartColorAlpha,
  chartColorVar,
  chartPatternFill,
  isChartColor,
  useChart,
  useChartId,
  withChartRole,
} from "@repo/smoothui/components/chart";
import type { DitherMatrixSize } from "@repo/smoothui/components/chart-dither-pattern";
import { motion, useReducedMotion } from "motion/react";
import * as React from "react";
import {
  type BarRect,
  useBarRects,
  useHoverTransition,
  useRowOpacity,
} from "./bar-context";
import {
  type BarDitherRamp,
  type BarLineCap,
  barDitherPath,
  barPath,
  capRadius,
  fitValueLabel,
} from "./bar-geometry";

/** Ordered-dither settings of a bar, after bklit's `Bar dither`. */
export interface BarDitherOptions {
  /** Cell pitch in pixels. Defaults to 3. */
  cell?: number;
  /** Role of the cells. Defaults to the bar's role. */
  color?: ChartColor;
  /** Density at the bar's base, 0–1. Defaults to 1. */
  from?: number;
  /** Exponent on density: above 1 thins the dither, below 1 thickens it. Defaults to 1. */
  gamma?: number;
  /** Gap between cells in pixels. Defaults to 0. */
  gap?: number;
  /** Bayer matrix size: 8 gives smoother ramps, 4 a chunkier grid. Defaults to 8. */
  matrix?: DitherMatrixSize;
  /** How far the ramp follows the bar's own length instead of the plot's: 0 runs it along the whole plot, 1 from
   * the base to the tip of every bar. Defaults to 0.35, or 1 on a stacked chart. */
  relative?: number;
  /** Opacity of the flat fill under the cells. Defaults to 0.1. */
  tint?: number;
  /** @deprecated Use `tint`. */
  tintOpacity?: number;
  /** Density at the bar's tip (value end), 0–1. Defaults to 0. */
  to?: number;
}

/** Resolves `dither` into a ramp, or null when the bar has none. */
function resolveBarDither(
  dither: boolean | BarDitherOptions | undefined,
  stacked: boolean,
): (BarDitherRamp & { color?: ChartColor; tint: number }) | null {
  if (!dither) {
    return null;
  }
  const options = dither === true ? {} : dither;
  return {
    cell: options.cell ?? 3,
    color: options.color,
    from: options.from ?? 1,
    gamma: options.gamma ?? 1,
    gap: options.gap ?? 0,
    matrix: options.matrix ?? 8,
    relative: options.relative ?? (stacked ? 1 : 0.35),
    tint: options.tint ?? options.tintOpacity ?? 0.1,
    to: options.to ?? 0,
  };
}

export interface BarProps {
  /** Grow in with the reveal and morph when the data changes. Defaults to true. */
  animate?: boolean;
  /** `grow` from the base or `fade` in. Defaults to `grow`. */
  animationType?: "grow" | "fade";
  /** Key where each bar starts: it floats from `baseKey` to `dataKey`. Ignored on stacked charts. */
  baseKey?: string;
  className?: string;
  /** Role of the bars. Defaults to the palette position of the series. */
  color?: ChartColor;
  /** Key whose value in each row is a `ChartColor` for that bar. Rows without a valid role use `color`. */
  colorKey?: string;
  /** Key of the values in each row. */
  dataKey: string;
  /** Fill each bar with ordered-dither cells over a faint tint, ramping from `from` at the base to `to` at the tip
   * (dense at the base by default). Replaces `fill` and `pattern`. */
  dither?: boolean | BarDitherOptions;
  /** Opacity of the other bars while one category is active. Defaults to 0.3. */
  fadedOpacity?: number;
  /** Paint of every bar instead of its role, such as `url(#id)` of a `ChartDitherPattern` or `PatternPreset`.
   * `dither` wins over it; it wins over `pattern`. */
  fill?: string;
  /** Gap in pixels between the columns of grouped series. Defaults to 4. */
  groupGap?: number;
  /** Leave the series out of the tooltip and announcements. */
  hideFromTooltip?: boolean;
  /** Role of the inside outline. Defaults to the bar's role. */
  insideStroke?: ChartColor;
  /** Width of an outline drawn just inside each bar. Defaults to 0. */
  insideStrokeWidth?: number;
  /**
   * Value-end corners: `round` (half the bar's thickness), `butt` or a radius in pixels, never more than half the
   * thickness. Defaults to 6: a thin bar ends fully round, a wide one keeps a 6px corner instead of a pill.
   */
  lineCap?: BarLineCap;
  /** Smallest drawn length in pixels (not stacked), so zero and tiny bars stay visible. Defaults to 0. */
  minBarHeight?: number;
  /** Name in the tooltip, legend and announcements. Defaults to `dataKey`. */
  name?: string;
  /** Pattern drawn over the solid fill. */
  pattern?: ChartPatternPreset;
  /** Role of the pattern lines. Defaults to `foreground`. */
  patternColor?: ChartColor;
  /** Opacity of the pattern lines. Defaults to 0.3. */
  patternOpacity?: number;
  /** A 3D depth bar: flat value end so the `BarDepthBack` lid meets it. */
  perspective?: boolean;
  /** Write the value inside each bar where it fits. Defaults to false. */
  showValue?: boolean;
  /** Gap between stacked segments in pixels; defaults to the chart's `stackGap`. */
  stackGap?: number;
  /** Seconds between one bar's entry and the next. Defaults to a delay that fits the reveal. */
  staggerDelay?: number;
  valueLabelClassName?: string;
  /** Role of the labels. Defaults to the card surface, which reads on any bar fill. */
  valueLabelColor?: ChartColor;
  /** Formats the labels; defaults to the chart's value format. */
  valueLabelFormatter?: (value: number) => string;
  /** Flat, turned, or whichever fits. Defaults to `auto`. */
  valueLabelOrientation?: "auto" | "horizontal" | "vertical";
  /** Where the label sits along the bar (`top` is the value end). Defaults to `center`. */
  valueLabelPosition?: "top" | "center" | "bottom";
  /** Value axis, for two value scales. Defaults to `left`. */
  yAxisId?: string;
}

/** Resolves the role of each row: its `colorKey` value when it is a role, else the series role. */
export function useRowColor(
  colorKey: string | undefined,
  fallback: ChartColor,
): (index: number) => ChartColor {
  const { data } = useChart();
  return React.useCallback(
    (index: number) => {
      const value = colorKey ? data[index]?.[colorKey] : undefined;
      return isChartColor(value) ? value : fallback;
    },
    [data, colorKey, fallback],
  );
}

function BarImpl({
  dataKey,
  yAxisId,
  baseKey,
  color,
  colorKey,
  pattern,
  patternColor = "foreground",
  patternOpacity = 0.3,
  dither,
  fill,
  insideStrokeWidth = 0,
  insideStroke,
  lineCap = 6,
  animate = true,
  animationType = "grow",
  fadedOpacity = 0.3,
  staggerDelay,
  stackGap,
  groupGap = 4,
  perspective = false,
  minBarHeight = 0,
  showValue = false,
  valueLabelFormatter,
  valueLabelColor,
  valueLabelOrientation = "auto",
  valueLabelPosition = "center",
  valueLabelClassName,
  className,
}: BarProps) {
  const chart = useChart();
  const id = useChartId("bar");
  const series = chart.seriesFor(dataKey);
  const role: ChartColor = color ?? series?.color ?? "chart-1";
  const rowColor = useRowColor(colorKey, role);
  const opacityOf = useRowOpacity(fadedOpacity);
  const reduced = useReducedMotion() === true;
  const hover = useHoverTransition(reduced);
  const rects = useBarRects(dataKey, {
    animate,
    animationType,
    baseKey: chart.stacked ? undefined : baseKey,
    groupGap,
    minBarHeight,
    stackGap,
    staggerDelay,
    yAxisId,
  });
  const ditherOptions = resolveBarDither(dither, chart.stacked);
  const valueExtent =
    chart.orientation === "vertical" ? chart.innerHeight : chart.innerWidth;
  const formatLabel = valueLabelFormatter ?? chart.format.value;
  const labelPaint = valueLabelColor
    ? chartColorVar(valueLabelColor)
    : CHART_CHROME.surface;

  return (
    <g data-slot="chart-bar" data-series={dataKey} className={className}>
      <defs>
        {pattern && !ditherOptions && !fill && (
          <ChartPattern
            id={`${id}-pattern`}
            preset={pattern}
            color={patternColor}
            opacity={patternOpacity}
          />
        )}
      </defs>
      {rects.map((rect) => {
        if (!rect.defined) {
          return null;
        }
        const rowRole = rowColor(rect.index);
        const paint = chartColorVar(rowRole);
        const radius =
          perspective || !rect.outer
            ? 0
            : capRadius(lineCap, rect.thickness, rect.length);
        const roundSegment =
          chart.stacked && !rect.outer && (stackGap ?? 0) > 0 && !perspective
            ? capRadius(lineCap, rect.thickness, rect.length)
            : 0;
        const d = barPath(
          rect.x,
          rect.y,
          rect.width,
          rect.height,
          Math.max(radius, roundSegment),
          rect.valueEnd,
        );
        const fade = animationType === "fade" ? rect.progress : 1;
        const value = chart.valueOf(dataKey, rect.index);
        const label =
          showValue && value !== null && rect.progress >= 1
            ? formatLabel(value)
            : null;
        const fit = label
          ? fitValueLabel(
              label,
              rect.thickness,
              rect.length,
              valueLabelOrientation,
              chart.orientation,
            )
          : null;
        return (
          <motion.g
            key={rect.index}
            initial={false}
            animate={{ opacity: opacityOf(rect.index) }}
            transition={hover}
          >
            <g opacity={fade}>
              {ditherOptions ? (
                <>
                  <path
                    data-mark="bar"
                    data-index={rect.index}
                    data-start={rect.start}
                    data-end={rect.end}
                    d={d}
                    fill={chartColorAlpha(rowRole, ditherOptions.tint)}
                  />
                  <clipPath id={`${id}-clip-${rect.index}`}>
                    <path d={d} />
                  </clipPath>
                  <path
                    clipPath={`url(#${id}-clip-${rect.index})`}
                    d={barDitherPath(rect, ditherOptions, valueExtent)}
                    data-slot="chart-bar-dither"
                    fill={chartColorVar(ditherOptions.color ?? rowRole)}
                    pointerEvents="none"
                    shapeRendering="crispEdges"
                  />
                </>
              ) : (
                <path
                  data-mark="bar"
                  data-index={rect.index}
                  data-start={rect.start}
                  data-end={rect.end}
                  d={d}
                  fill={fill ?? paint}
                />
              )}
              {pattern && !ditherOptions && !fill && (
                <path
                  d={d}
                  fill={chartPatternFill(`${id}-pattern`)}
                  pointerEvents="none"
                />
              )}
              {insideStrokeWidth > 0 &&
                rect.width > insideStrokeWidth * 2 &&
                rect.height > insideStrokeWidth * 2 && (
                  <path
                    d={barPath(
                      rect.x + insideStrokeWidth / 2,
                      rect.y + insideStrokeWidth / 2,
                      rect.width - insideStrokeWidth,
                      rect.height - insideStrokeWidth,
                      Math.max(
                        0,
                        Math.max(radius, roundSegment) - insideStrokeWidth / 2,
                      ),
                      rect.valueEnd,
                    )}
                    fill="none"
                    stroke={chartColorVar(insideStroke ?? rowRole)}
                    strokeWidth={insideStrokeWidth}
                  />
                )}
              {label && fit ? (
                <BarValueLabel
                  rect={rect}
                  text={label}
                  turned={fit === "vertical"}
                  position={valueLabelPosition}
                  fill={labelPaint}
                  className={valueLabelClassName}
                />
              ) : null}
            </g>
          </motion.g>
        );
      })}
    </g>
  );
}

function BarValueLabel({
  rect,
  text,
  turned,
  position,
  fill,
  className,
}: {
  rect: BarRect;
  text: string;
  turned: boolean;
  position: "top" | "center" | "bottom";
  fill: string;
  className?: string;
}) {
  const inset = (turned ? text.length * 3.3 : 8) + 4;
  const along = (() => {
    // Pixel along the value axis, from the base toward the value end.
    const toward = rect.endPixel >= rect.basePixel ? 1 : -1;
    if (position === "center") {
      return (rect.basePixel + rect.endPixel) / 2;
    }
    if (position === "top") {
      return rect.endPixel - toward * inset;
    }
    return rect.basePixel + toward * inset;
  })();
  const vertical = rect.valueEnd === "top" || rect.valueEnd === "bottom";
  const x = vertical ? rect.centre : along;
  const y = vertical ? along : rect.centre;
  return (
    <text
      data-slot="chart-bar-value"
      x={x}
      y={y}
      dy="0.35em"
      textAnchor="middle"
      fill={fill}
      transform={turned ? `rotate(-90 ${x} ${y})` : undefined}
      className={className ?? "font-medium text-xs tabular-nums"}
      pointerEvents="none"
    >
      {text}
    </text>
  );
}

/** One measure of a BarChart: a bar per row, grouped with the other `Bar` children or stacked on them. */
export const Bar = withChartRole(BarImpl, {
  extentProps: ["baseKey"],
  series: "bar",
});
