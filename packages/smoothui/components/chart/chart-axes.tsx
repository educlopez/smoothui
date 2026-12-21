"use client";

import { motion } from "motion/react";
import { CHART_CHROME, type ChartColor, chartColorVar } from "./chart-colors";
import { useChart, withChartRole } from "./chart-context";
import { useChartReducedMotion } from "./chart-motion";
import { fitXTicks, fitYTicks, type ValueAxisTick } from "./chart-tick-fit";

/** A number of labels, or one per chart width breakpoint (640 / 768 / 1024 / 1280 px). */
export type ResponsiveChartLabelCount =
  | number
  | { base: number; sm?: number; md?: number; lg?: number; xl?: number };

/** The label count for a chart of `width` pixels. */
export function resolveLabelCount(
  count: ResponsiveChartLabelCount,
  width: number,
): number {
  if (typeof count === "number") {
    return count;
  }
  let n = count.base;
  if (width >= 640 && count.sm !== undefined) {
    n = count.sm;
  }
  if (width >= 768 && count.md !== undefined) {
    n = count.md;
  }
  if (width >= 1024 && count.lg !== undefined) {
    n = count.lg;
  }
  if (width >= 1280 && count.xl !== undefined) {
    n = count.xl;
  }
  return n;
}

/**
 * @description The category axis of a cartesian chart: ticks written in the chart locale, thinned to fit the width, with the hovered value highlighted.
 * @whenToUse Any cartesian chart that people read along its categories or dates.
 */
export interface ChartXAxisProps {
  /** Role of the label under the active point (`highlight`). Defaults to foreground. */
  activeLabelColor?: ChartColor;
  /** Distance in pixels for `nearbyLabelColor`. Defaults to 80. */
  highlightRadius?: number;
  /** What labels do near the active point: `fade` hides the ones the tooltip covers, `highlight` emphasises the
   * nearest, `none` leaves them. Defaults to `fade`. */
  hoverEffect?: "fade" | "highlight" | "none";
  labelClassName?: string;
  /** Label text per data row; overrides the date and number formatting. */
  labels?: string[];
  /** Role of labels near it (`highlight`). */
  nearbyLabelColor?: ChartColor;
  /** How many labels to show. Defaults to 5. */
  numTicks?: ResponsiveChartLabelCount;
  /** Distance in pixels within which `fade` hides a label. Defaults to 50. */
  tickerHalfWidth?: number;
  /** `data` puts labels on data rows (aligned with the crosshair); `domain` spaces them evenly over the range. */
  tickMode?: "data" | "domain";
}

function ChartXAxisImpl({
  numTicks = 5,
  tickMode = "data",
  labels,
  hoverEffect = "fade",
  tickerHalfWidth = 50,
  activeLabelColor = "foreground",
  nearbyLabelColor,
  highlightRadius = 80,
  labelClassName,
}: ChartXAxisProps) {
  const {
    data,
    xValues,
    categoryAt,
    categoryPixel,
    innerWidth,
    innerHeight,
    width,
    activeIndex,
    format,
    xKind,
    motion: m,
  } = useChart();
  const reduced = useChartReducedMotion();
  const count = Math.max(1, resolveLabelCount(numTicks, width));
  const ticks: { pixel: number; text: string; index: number | null }[] = [];
  if (
    tickMode === "domain" &&
    (xKind === "time" || xKind === "linear") &&
    xValues.length > 1
  ) {
    const [first] = xValues;
    const last = xValues.at(-1) ?? first;
    const a = first instanceof Date ? first.getTime() : Number(first);
    const b = last instanceof Date ? last.getTime() : Number(last);
    for (let i = 0; i < count; i += 1) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const raw = a + (b - a) * t;
      const value = first instanceof Date ? new Date(raw) : raw;
      ticks.push({
        index: null,
        pixel: categoryPixel(value),
        text: format.x(value),
      });
    }
  } else if (data.length) {
    const n = Math.min(count, data.length);
    const picked = new Set<number>();
    for (let i = 0; i < n; i += 1) {
      picked.add(n === 1 ? 0 : Math.round((i * (data.length - 1)) / (n - 1)));
    }
    for (const i of picked) {
      ticks.push({
        index: i,
        pixel: categoryAt(i),
        text: labels?.[i] ?? format.x(xValues[i]),
      });
    }
  }
  const activePixel = activeIndex === null ? null : categoryAt(activeIndex);
  // Labels that would touch are thinned at an even stride; edge labels anchor inward so none clips the plot.
  const fitted = fitXTicks(ticks, innerWidth);

  return (
    <g data-slot="chart-x-axis" transform={`translate(0,${innerHeight})`}>
      {fitted.map((tick, i) => {
        const distance =
          activePixel === null
            ? Number.POSITIVE_INFINITY
            : Math.abs(tick.pixel - activePixel);
        const isActive = tick.index !== null && tick.index === activeIndex;
        let opacity = 1;
        let fill: string = CHART_CHROME.label;
        if (hoverEffect === "fade" && distance < tickerHalfWidth) {
          opacity = 0;
        }
        if (hoverEffect === "highlight") {
          if (isActive || distance < 1) {
            fill = chartColorVar(activeLabelColor);
          } else if (nearbyLabelColor && distance < highlightRadius) {
            fill = chartColorVar(nearbyLabelColor);
          }
        }
        return (
          <motion.text
            // biome-ignore lint/suspicious/noArrayIndexKey: ticks are positional; labels can repeat.
            key={`${tick.text}-${i}`}
            x={tick.pixel}
            y={18}
            textAnchor={tick.anchor}
            fill={fill}
            className={labelClassName ?? "text-xs tabular-nums"}
            animate={{ opacity }}
            transition={{
              duration: reduced ? 0 : m.hover.duration,
              ease: m.hover.ease,
            }}
          >
            {tick.text}
          </motion.text>
        );
      })}
    </g>
  );
}

/**
 * Category labels under the plot. They fade where the tooltip's date pill passes.
 */
export const ChartXAxis = withChartRole(ChartXAxisImpl, { axis: "x" });

/**
 * @description A value axis of a cartesian chart, on the left or right, with compact ticks written in the chart's format.
 * @whenToUse Any cartesian chart whose values are read, not only compared.
 */
export interface ChartYAxisProps {
  /** Compact notation (12K) for large numbers. Defaults to true. */
  formatLargeNumbers?: boolean;
  /** Formats each label; wins over the chart's value format. */
  formatValue?: (value: number) => string;
  labelClassName?: string;
  /** How many labels to aim for. Defaults to 5. */
  numTicks?: number;
  /** Side of the plot. Defaults to `left`, or `right` for `yAxisId="right"`. */
  orientation?: "left" | "right";
  /** Value axis these labels belong to. Defaults to `left`. */
  yAxisId?: string;
}

function ChartYAxisImpl({
  yAxisId = "left",
  orientation,
  numTicks = 5,
  formatLargeNumbers = true,
  formatValue,
  labelClassName,
}: ChartYAxisProps) {
  const { valueScale, innerWidth, format } = useChart();
  const side = orientation ?? (yAxisId === "right" ? "right" : "left");
  const scale = valueScale(yAxisId);
  const text = formatValue ?? (formatLargeNumbers ? format.tick : format.value);
  const x = side === "left" ? -8 : innerWidth + 8;
  const ticks = fitYTicks<ValueAxisTick>(
    scale.ticks(numTicks).map((value) => ({
      pixel: scale(value),
      text: text(value),
      value,
    })),
  );
  return (
    <g data-slot="chart-y-axis" data-axis={yAxisId}>
      {ticks.map((tick) => (
        <text
          key={tick.value}
          x={x}
          y={tick.pixel}
          dy="0.32em"
          textAnchor={side === "left" ? "end" : "start"}
          fill={CHART_CHROME.label}
          className={labelClassName ?? "text-xs tabular-nums"}
        >
          {tick.text}
        </text>
      ))}
    </g>
  );
}

/**
 * Value labels on the left or right of the plot. Pair `yAxisId` with the series for two value axes.
 */
export const ChartYAxis = withChartRole(ChartYAxisImpl, { axis: "y" });
