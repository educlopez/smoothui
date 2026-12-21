"use client";

import type { ChartMotionValue } from "@repo/smoothui/components/chart";
import {
  type CartesianChartContextValue,
  chartRoleOf,
  flattenChartChildren,
  useChart,
  useTweenedNumbers,
  withChartRole,
} from "@repo/smoothui/components/chart";
import * as React from "react";
import {
  autoStagger,
  type BarValueEnd,
  groupSlot,
  staggeredProgress,
  toFiniteNumber,
} from "./bar-geometry";

/** Square-column snapping shared by `BarSquares` and the chart root. */
export interface BarSquareSnap {
  fit?: boolean;
  groupGap?: number;
  squareGap: number;
}

/** Layout the `BarChart` root hands to its bars. */
export interface BarLayout {
  /** Fixed bar thickness in pixels; unset fills the band. */
  barWidth?: number;
  squareSnap?: BarSquareSnap;
  /** Gap between stacked segments in pixels. */
  stackGap: number;
}

const BarLayoutContext = React.createContext<BarLayout>({ stackGap: 0 });

export const BarLayoutProvider = BarLayoutContext.Provider;

/** The layout of the nearest `BarChart` (defaults outside one). */
export function useBarLayout(): BarLayout {
  return React.useContext(BarLayoutContext);
}

/** Keys of the series that take a column in each band, in child order. */
export function barGroupKeys(chart: CartesianChartContextValue): string[] {
  return chart.series.filter((s) => s.kind === "bar").map((s) => s.key);
}

/** Slot of a series in its band: leading-edge offset from the band centre and thickness. */
export function useBarSlot(
  dataKey: string | undefined,
  groupGap: number,
): { offset: number; thickness: number } {
  const chart = useChart();
  const layout = useBarLayout();
  const keys = barGroupKeys(chart);
  const shared = chart.stacked;
  const slot = shared ? 0 : Math.max(0, dataKey ? keys.indexOf(dataKey) : 0);
  return groupSlot({
    bandWidth: chart.bandWidth,
    count: shared ? 1 : Math.max(1, keys.length),
    fixedWidth: layout.barWidth,
    gap: groupGap,
    slot,
  });
}

/** One bar as drawn, in plot pixels. */
export interface BarRect {
  /** Value-axis pixel of the base and of the value end. */
  basePixel: number;
  /** Category-axis pixel of the bar's centre line. */
  centre: number;
  /** False when the row has no value: nothing is drawn. */
  defined: boolean;
  end: number;
  endPixel: number;
  height: number;
  index: number;
  /** Length along the value axis. */
  length: number;
  /** Outermost segment of its stack (always true when not stacked). */
  outer: boolean;
  /** Entry progress 0–1 of this bar. */
  progress: number;
  /** Final values of the base and the value end (stacked edges included). */
  start: number;
  /** Thickness across the category axis. */
  thickness: number;
  valueEnd: BarValueEnd;
  width: number;
  x: number;
  y: number;
}

export interface BarRectOptions {
  animate?: boolean;
  animationType?: "grow" | "fade";
  baseKey?: string;
  groupGap?: number;
  minBarHeight?: number;
  /** Line up with this series' slot instead of `dataKey`'s (whiskers and ticks). */
  slotKey?: string;
  stackGap?: number;
  staggerDelay?: number;
  yAxisId?: string;
}

/**
 * Pixel rectangles of one bar series: grouped or stacked, floating from `baseKey`, morphing when the data changes
 * (replace intent) and growing in, bar after bar, while the reveal runs. Under reduced motion every bar is at its
 * final geometry on the first render.
 */
export function useBarRects(
  dataKey: string,
  options: BarRectOptions = {},
): BarRect[] {
  const chart = useChart();
  const layout = useBarLayout();
  const {
    yAxisId = chart.seriesFor(dataKey)?.yAxisId ?? "left",
    baseKey,
    minBarHeight = 0,
    stackGap = layout.stackGap,
    groupGap = 4,
    animate = true,
    animationType = "grow",
    staggerDelay,
    slotKey,
  } = options;
  const series = chart.seriesFor(dataKey);
  const stacked = chart.stacked && (series?.stackable ?? false);
  const slot = useBarSlot(slotKey ?? dataKey, groupGap);
  const vertical = chart.orientation === "vertical";

  const target = React.useMemo(() => {
    const out: number[] = [];
    const defined: boolean[] = [];
    chart.data.forEach((row, i) => {
      const raw = chart.valueOf(dataKey, i);
      defined.push(raw !== null);
      if (stacked) {
        // Diverging stacks give [lower, upper]; a negative segment starts at its upper edge.
        const edge = chart.stackOf(dataKey, i) ?? [0, 0];
        if ((raw ?? 0) < 0) {
          out.push(edge[1], edge[0]);
        } else {
          out.push(edge[0], edge[1]);
        }
      } else {
        const base = baseKey ? (toFiniteNumber(row[baseKey]) ?? 0) : 0;
        out.push(base, raw ?? base);
      }
    });
    return { defined, out };
  }, [chart, dataKey, stacked, baseKey]);

  // Outer edge of each row's stack, to round only the outermost segment.
  const stackEdges = React.useMemo(() => {
    if (!stacked) {
      return null;
    }
    const keys = chart.series
      .filter((s) => s.stackable && s.kind === "bar" && s.yAxisId === yAxisId)
      .map((s) => s.key);
    return chart.data.map((_, i) => {
      let top = 0;
      let bottom = 0;
      for (const key of keys) {
        const edge = chart.stackOf(key, i);
        if (!edge) {
          continue;
        }
        top = Math.max(top, edge[1], edge[0]);
        bottom = Math.min(bottom, edge[1], edge[0]);
      }
      return { bottom, top };
    });
  }, [stacked, chart, yAxisId]);

  const replace = animate
    ? chart.motion.replace
    : { ...chart.motion.replace, duration: 0 };
  const tweened = useTweenedNumbers(target.out, replace);
  const count = chart.data.length;
  const duration = animate ? chart.motion.reveal.duration : 0;
  const stagger = staggerDelay ?? autoStagger(count, duration);
  const scale = chart.valueScale(yAxisId);

  return React.useMemo(
    () =>
      chart.data.map((_, i) => {
        const finalStart = target.out[i * 2];
        const finalEnd = target.out[i * 2 + 1];
        let lo = tweened[i * 2] ?? finalStart;
        let hi = tweened[i * 2 + 1] ?? finalEnd;
        const progress = animate
          ? staggeredProgress(chart.revealProgress, i, count, duration, stagger)
          : 1;
        if (animationType === "grow" && progress < 1) {
          if (stacked) {
            lo *= progress;
            hi *= progress;
          } else {
            hi = lo + (hi - lo) * progress;
          }
        }
        let basePixel = scale(lo);
        let endPixel = scale(hi);
        const positive = finalEnd >= finalStart;
        // Value pixels grow up the screen (vertical) or to the right (horizontal).
        const { towardValue, valueEnd } = valueDirection(vertical, positive);
        let length = Math.abs(endPixel - basePixel);
        if (
          !stacked &&
          minBarHeight > 0 &&
          target.defined[i] &&
          length < minBarHeight
        ) {
          endPixel = basePixel + towardValue * minBarHeight;
          length = minBarHeight;
        }
        if (stacked && stackGap > 0 && finalStart !== 0 && length > stackGap) {
          basePixel += towardValue * stackGap;
          length -= stackGap;
        }
        const centre = chart.categoryAt(i) + slot.offset + slot.thickness / 2;
        const lead = centre - slot.thickness / 2;
        const low = Math.min(basePixel, endPixel);
        const edges = stackEdges?.[i];
        const outer =
          !edges ||
          (positive ? finalEnd >= edges.top : finalEnd <= edges.bottom);
        return {
          basePixel,
          centre,
          defined: target.defined[i] && Number.isFinite(centre),
          end: finalEnd,
          endPixel,
          height: vertical ? length : slot.thickness,
          index: i,
          length,
          outer,
          progress,
          start: finalStart,
          thickness: slot.thickness,
          valueEnd,
          width: vertical ? slot.thickness : length,
          x: vertical ? lead : low,
          y: vertical ? low : lead,
        };
      }),
    [
      chart,
      target,
      tweened,
      animate,
      count,
      duration,
      stagger,
      animationType,
      stacked,
      scale,
      vertical,
      minBarHeight,
      stackGap,
      slot,
      stackEdges,
    ],
  );
}

/** Which way a bar's value end points: pixels grow up the screen (vertical) or to the right (horizontal). */
function valueDirection(
  vertical: boolean,
  positive: boolean,
): { towardValue: 1 | -1; valueEnd: BarValueEnd } {
  if (vertical) {
    return positive
      ? { towardValue: -1, valueEnd: "top" }
      : { towardValue: 1, valueEnd: "bottom" };
  }
  return positive
    ? { towardValue: 1, valueEnd: "right" }
    : { towardValue: -1, valueEnd: "left" };
}

/** Opacity of row `index` while another row is active. */
export function useRowOpacity(fadedOpacity: number): (index: number) => number {
  const { activeIndex } = useChart();
  return React.useCallback(
    (index: number) =>
      activeIndex !== null && activeIndex !== index ? fadedOpacity : 1,
    [activeIndex, fadedOpacity],
  );
}

/**
 * The hover transition: the hover intent, or instant under reduced motion (the chart's own flag or `reduced`).
 */
export function useHoverTransition(
  reduced = false,
): Pick<ChartMotionValue, "duration" | "ease"> {
  const { motion } = useChart();
  return motion.reduced || reduced
    ? { duration: 0, ease: motion.hover.ease }
    : { duration: motion.hover.duration, ease: motion.hover.ease };
}

interface BarExtentProps {
  dataKey: string;
  extentA?: string;
  extentB?: string;
  extentC?: string;
  hideFromTooltip: true;
}

function BarExtentImpl(_props: BarExtentProps) {
  return null;
}

/**
 * Invisible series the `BarChart` root appends for overlays that are not series themselves (whiskers, ticks), so the
 * value axis widens to fit their keys. Hidden from the tooltip and the announcement; drawn by nothing.
 */
export const BarExtent = withChartRole(BarExtentImpl, {
  extentProps: ["extentA", "extentB", "extentC"],
  series: "other",
  stackable: false,
});

/** Static marker an overlay sets so the root knows which keys must fit on the value axis. */
export type BarExtentReader = (props: Record<string, unknown>) => string[];

/**
 * The children of a preset root (WaterfallChart, BoxPlotChart): as given when they hold a series, else with the
 * default series inserted before the first axis, so a grid stays under the bars and the axes above them.
 */
export function withDefaultSeries(
  children: React.ReactNode,
  defaults: React.ReactNode,
): React.ReactNode {
  const elements = flattenChartChildren(children);
  if (elements.some((element) => chartRoleOf(element)?.series)) {
    return children;
  }
  const at = elements.findIndex((element) => chartRoleOf(element)?.axis);
  const index = at === -1 ? elements.length : at;
  return [
    ...elements.slice(0, index),
    <React.Fragment key="bar-default-series">{defaults}</React.Fragment>,
    ...elements.slice(index),
  ];
}
