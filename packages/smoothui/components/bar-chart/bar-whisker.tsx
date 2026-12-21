"use client";

import {
  CHART_CHROME,
  type ChartColor,
  chartColorVar,
  isChartColor,
  useChart,
  useTweenedNumbers,
  withChartRole,
} from "@repo/smoothui/components/chart";
import { motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { useRowColor } from "./bar";
import {
  type BarExtentReader,
  barGroupKeys,
  useBarSlot,
  useHoverTransition,
  useRowOpacity,
} from "./bar-context";
import { autoStagger, staggeredProgress, toFiniteNumber } from "./bar-geometry";

type WithExtent<T> = T & { barExtentKeys?: BarExtentReader };

/** Entry progress of every row, shared by the overlays. */
function useOverlayProgress(animate: boolean): (index: number) => number {
  const chart = useChart();
  const duration = animate ? chart.motion.reveal.duration : 0;
  const count = chart.data.length;
  const stagger = autoStagger(count, duration);
  return (index: number) =>
    animate
      ? staggeredProgress(chart.revealProgress, index, count, duration, stagger)
      : 1;
}

export interface BarWhiskerProps {
  /** Grow the line out from its middle on entry. Defaults to true. */
  animate?: boolean;
  /** `dataKey` of the `Bar` to line up with in grouped charts. Defaults to the first bar. */
  barKey?: string;
  /** Cap length as a share of the bar thickness; 0 hides the caps. Defaults to 0.5. */
  capWidth?: number;
  /** Key whose value in each row is a `ChartColor` for that row's line. */
  colorKey?: string;
  /** Opacity of the rows that are not active. Defaults to 0.3. */
  fadedOpacity?: number;
  /** Must match the `Bar`'s `groupGap` in grouped charts. Defaults to 4. */
  groupGap?: number;
  /** Key of the high end. */
  highKey: string;
  /** Key of the low end. */
  lowKey: string;
  /** Fill of the outlier dots: unset draws hollow dots on the card surface, `currentColor` fills them with the row's
   * line role, a role fills them with that role. */
  outlierFill?: ChartColor | "currentColor";
  /** Outlier dot radius in pixels. Defaults to 3. */
  outlierRadius?: number;
  /** Key holding an array of values drawn as dots (outliers). */
  outliersKey?: string;
  /** Role of the line. Defaults to `foreground`. */
  stroke?: ChartColor;
  /** Dash pattern of the line (not the caps), such as `"4 3"`. */
  strokeDasharray?: string;
  /** Line width in pixels. Defaults to 1.5. */
  strokeWidth?: number;
  /** Value axis. Defaults to `left`. */
  yAxisId?: string;
}

function BarWhiskerImpl({
  lowKey,
  highKey,
  barKey,
  outliersKey,
  stroke = "foreground",
  colorKey,
  strokeWidth = 1.5,
  strokeDasharray,
  capWidth = 0.5,
  outlierRadius = 3,
  outlierFill,
  fadedOpacity = 0.3,
  groupGap = 4,
  animate = true,
  yAxisId = "left",
}: BarWhiskerProps) {
  const chart = useChart();
  const key = barKey ?? barGroupKeys(chart)[0];
  const slot = useBarSlot(key, groupGap);
  const rowColor = useRowColor(colorKey, stroke);
  const opacityOf = useRowOpacity(fadedOpacity);
  const reduced = useReducedMotion() === true;
  const hover = useHoverTransition(reduced);
  const progressOf = useOverlayProgress(animate);
  const target = React.useMemo(
    () =>
      chart.data.flatMap((row) => [
        toFiniteNumber(row[lowKey]) ?? Number.NaN,
        toFiniteNumber(row[highKey]) ?? Number.NaN,
      ]),
    [chart.data, lowKey, highKey],
  );
  const tweened = useTweenedNumbers(
    target,
    animate ? chart.motion.replace : { ...chart.motion.replace, duration: 0 },
  );
  if (chart.stacked) {
    return null;
  }
  const scale = chart.valueScale(yAxisId);
  const vertical = chart.orientation === "vertical";
  const at = (centre: number, value: number) =>
    vertical ? { x: centre, y: scale(value) } : { x: scale(value), y: centre };

  return (
    <g data-slot="chart-bar-whisker">
      {chart.data.map((row, i) => {
        const low = tweened[i * 2] ?? target[i * 2];
        const high = tweened[i * 2 + 1] ?? target[i * 2 + 1];
        if (!(Number.isFinite(low) && Number.isFinite(high))) {
          return null;
        }
        const centre = chart.categoryAt(i) + slot.offset + slot.thickness / 2;
        const p = progressOf(i);
        const mid = (low + high) / 2;
        const a = at(centre, mid + (low - mid) * p);
        const b = at(centre, mid + (high - mid) * p);
        const paint = chartColorVar(rowColor(i));
        const cap = (slot.thickness * capWidth) / 2;
        const outliers =
          outliersKey && Array.isArray(row[outliersKey])
            ? (row[outliersKey] as unknown[]).map(toFiniteNumber)
            : [];
        let dotFill: string = CHART_CHROME.surface;
        if (outlierFill === "currentColor") {
          dotFill = paint;
        } else if (outlierFill !== undefined) {
          dotFill = chartColorVar(outlierFill);
        }
        return (
          <motion.g
            // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no stable id
            key={i}
            data-mark="whisker"
            data-index={i}
            initial={false}
            animate={{ opacity: opacityOf(i) }}
            transition={hover}
          >
            <line
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={paint}
              strokeWidth={strokeWidth}
              strokeDasharray={strokeDasharray}
              strokeLinecap="round"
            />
            {cap > 0 &&
              [a, b].map((end, k) => (
                <line
                  // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no stable id
                  key={k}
                  x1={vertical ? end.x - cap : end.x}
                  x2={vertical ? end.x + cap : end.x}
                  y1={vertical ? end.y : end.y - cap}
                  y2={vertical ? end.y : end.y + cap}
                  stroke={paint}
                  strokeWidth={strokeWidth}
                  strokeLinecap="round"
                />
              ))}
            {p >= 1 &&
              outliers.map((value, k) => {
                if (value === null) {
                  return null;
                }
                const dot = at(centre, value);
                return (
                  <circle
                    // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no stable id
                    key={k}
                    data-mark="outlier"
                    cx={dot.x}
                    cy={dot.y}
                    r={outlierRadius}
                    fill={dotFill}
                    stroke={paint}
                    strokeWidth={1.25}
                  />
                );
              })}
          </motion.g>
        );
      })}
    </g>
  );
}

const BarWhiskerMarked: WithExtent<typeof BarWhiskerImpl> = BarWhiskerImpl;
BarWhiskerMarked.barExtentKeys = (props) =>
  [props.lowKey, props.highKey, props.outliersKey].filter(
    (k): k is string => typeof k === "string",
  );

/** A line between two values on each bar, with caps: error bars, intervals, box plot whiskers and outliers. */
export const BarWhisker = withChartRole(BarWhiskerMarked, {});

export interface BarTickProps {
  /** Fade in on entry. Defaults to true. */
  animate?: boolean;
  /** `dataKey` of the `Bar` to line up with in grouped charts. Defaults to the first bar. */
  barKey?: string;
  /** Key whose value in each row is a `ChartColor` for that row's line. */
  colorKey?: string;
  /** Opacity of the rows that are not active. Defaults to 0.3. */
  fadedOpacity?: number;
  /** Must match the `Bar`'s `groupGap` in grouped charts. Defaults to 4. */
  groupGap?: number;
  /** Role of the line. Unset, it takes the card surface and cuts across a filled bar. */
  stroke?: ChartColor;
  /** Dash pattern, such as `"4 3"`. */
  strokeDasharray?: string;
  /** Line width in pixels. Defaults to 2. */
  strokeWidth?: number;
  /** Key of the value to mark. */
  valueKey: string;
  /** Length as a share of the bar thickness; above 1 it reaches past the bar. Defaults to 1. */
  width?: number;
  /** Value axis. Defaults to `left`. */
  yAxisId?: string;
}

function BarTickImpl({
  valueKey,
  barKey,
  stroke,
  colorKey,
  strokeWidth = 2,
  strokeDasharray,
  width = 1,
  fadedOpacity = 0.3,
  groupGap = 4,
  animate = true,
  yAxisId = "left",
}: BarTickProps) {
  const chart = useChart();
  const key = barKey ?? barGroupKeys(chart)[0];
  const slot = useBarSlot(key, groupGap);
  const opacityOf = useRowOpacity(fadedOpacity);
  const reduced = useReducedMotion() === true;
  const hover = useHoverTransition(reduced);
  const progressOf = useOverlayProgress(animate);
  const target = React.useMemo(
    () => chart.data.map((row) => toFiniteNumber(row[valueKey]) ?? Number.NaN),
    [chart.data, valueKey],
  );
  const tweened = useTweenedNumbers(
    target,
    animate ? chart.motion.replace : { ...chart.motion.replace, duration: 0 },
  );
  if (chart.stacked) {
    return null;
  }
  const scale = chart.valueScale(yAxisId);
  const vertical = chart.orientation === "vertical";

  return (
    <g data-slot="chart-bar-tick">
      {chart.data.map((row, i) => {
        const value = tweened[i] ?? target[i];
        if (!Number.isFinite(value)) {
          return null;
        }
        const centre = chart.categoryAt(i) + slot.offset + slot.thickness / 2;
        const half = (slot.thickness * width) / 2;
        const v = scale(value);
        const own = colorKey ? row[colorKey] : undefined;
        const role = isChartColor(own) ? own : stroke;
        const paint = role ? chartColorVar(role) : CHART_CHROME.surface;
        return (
          <motion.g
            // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no stable id
            key={i}
            initial={false}
            animate={{ opacity: opacityOf(i) }}
            transition={hover}
          >
            <line
              data-mark="tick"
              data-index={i}
              x1={vertical ? centre - half : v}
              x2={vertical ? centre + half : v}
              y1={vertical ? v : centre - half}
              y2={vertical ? v : centre + half}
              stroke={paint}
              strokeWidth={strokeWidth}
              strokeDasharray={strokeDasharray}
              strokeLinecap="round"
              opacity={progressOf(i)}
            />
          </motion.g>
        );
      })}
    </g>
  );
}

const BarTickMarked: WithExtent<typeof BarTickImpl> = BarTickImpl;
BarTickMarked.barExtentKeys = (props) =>
  typeof props.valueKey === "string" ? [props.valueKey] : [];

/** A line across each bar at one value: a median, a mean or a target. */
export const BarTick = withChartRole(BarTickMarked, {});
