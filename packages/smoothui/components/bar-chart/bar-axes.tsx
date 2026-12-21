"use client";

import {
  type AxisLabelAnchor,
  balanceLabelLines,
  CHART_CHROME,
  estimateLabelWidth,
  fitXTicks,
  fitYTicks,
  type ResponsiveChartLabelCount,
  resolveLabelCount,
  useChart,
  type ValueAxisTick,
  withChartRole,
} from "@repo/smoothui/components/chart";
import { motion, useReducedMotion } from "motion/react";
import { useLayoutEffect } from "react";
import { useHoverTransition } from "./bar-context";

/** Rows to label: every row, or at most `max` spread evenly with the first and last kept. */
function pickRows(count: number, max: number, all: boolean): number[] {
  if (all || count <= max) {
    return Array.from({ length: count }, (_, i) => i);
  }
  const n = Math.max(1, max);
  const out = new Set<number>();
  for (let i = 0; i < n; i += 1) {
    out.add(n === 1 ? 0 : Math.round((i * (count - 1)) / (n - 1)));
  }
  return [...out];
}

/** Asks the chart root for room below the plot for labels that break onto `lines` lines. */
function ReserveXAxisLines({ lines }: { lines: number }) {
  const { reserveXAxisLines } = useChart();
  useLayoutEffect(() => {
    reserveXAxisLines?.(lines);
  }, [lines, reserveXAxisLines]);
  useLayoutEffect(() => () => reserveXAxisLines?.(1), [reserveXAxisLines]);
  return null;
}

export interface BarXAxisProps {
  /** Horizontal bars: compact notation (12K). Defaults to true. Ignored with `formatValue`. */
  formatLargeNumbers?: boolean;
  /** Horizontal bars: formats each value tick; wins over the chart's value format. */
  formatValue?: (value: number) => string;
  labelClassName?: string;
  /** Most category labels, or one count per chart width breakpoint. Defaults to 12. */
  maxLabels?: ResponsiveChartLabelCount;
  /** Horizontal bars: about how many value ticks. Defaults to 5. */
  numTicks?: number;
  /** Label every category, even if they crowd. Defaults to false. */
  showAllLabels?: boolean;
  /** Distance in pixels within which a category label hides under the tooltip's pill. Defaults to 50. */
  tickerHalfWidth?: number;
  /** Horizontal bars: value axis the ticks read. Defaults to `left`. */
  yAxisId?: string;
}

function BarXAxisImpl({
  tickerHalfWidth = 50,
  showAllLabels = false,
  maxLabels = 12,
  numTicks = 5,
  formatValue,
  formatLargeNumbers = true,
  yAxisId = "left",
  labelClassName,
}: BarXAxisProps) {
  const chart = useChart();
  const reduced = useReducedMotion() === true;
  const hover = useHoverTransition(reduced);
  const {
    innerHeight,
    innerWidth,
    orientation,
    data,
    categoryAt,
    xValues,
    format,
    activeIndex,
    width,
    valueScale,
  } = chart;
  const className = labelClassName ?? "text-xs tabular-nums";

  if (orientation === "horizontal") {
    const scale = valueScale(yAxisId);
    const text =
      formatValue ?? (formatLargeNumbers ? format.tick : format.value);
    // Long locale labels ("250 mil US$") thin at an even stride instead of printing over each other.
    const ticks = fitXTicks<ValueAxisTick>(
      scale.ticks(numTicks).map((value) => ({
        pixel: scale(value),
        text: text(value),
        value,
      })),
      innerWidth,
    );
    return (
      <g
        data-slot="chart-x-axis"
        data-axis="value"
        transform={`translate(0,${innerHeight})`}
      >
        {ticks.map((tick) => (
          <text
            key={tick.value}
            x={tick.pixel}
            y={18}
            textAnchor={tick.anchor}
            fill={CHART_CHROME.label}
            className={className}
          >
            {tick.text}
          </text>
        ))}
      </g>
    );
  }

  const picked = pickRows(
    data.length,
    Math.max(1, resolveLabelCount(maxLabels, width)),
    showAllLabels,
  ).map((i) => {
    const text = format.x(xValues[i]);
    return { i, lines: [text], pixel: categoryAt(i), text };
  });
  // `showAllLabels` keeps every row on purpose. Otherwise labels that would touch first break onto two lines, then
  // thin at an even stride; the widest line decides whether a label fits.
  let rows: ((typeof picked)[number] & { anchor: AxisLabelAnchor })[] =
    picked.map((row) => ({ ...row, anchor: "middle" }));
  if (!showAllLabels) {
    rows = fitXTicks(picked, innerWidth);
    if (rows.length < picked.length) {
      rows = fitXTicks(
        picked.map((row) => {
          const lines = balanceLabelLines(row.text);
          const widest = lines.reduce((a, b) =>
            estimateLabelWidth(b) > estimateLabelWidth(a) ? b : a,
          );
          return { ...row, lines, text: widest };
        }),
        innerWidth,
      );
    }
  }
  const activePixel = activeIndex === null ? null : categoryAt(activeIndex);
  return (
    <g
      data-slot="chart-x-axis"
      data-axis="category"
      transform={`translate(0,${innerHeight})`}
    >
      <ReserveXAxisLines
        lines={Math.max(1, ...rows.map((row) => row.lines.length))}
      />
      {rows.map(({ i, pixel: x, lines, anchor }) => {
        const hidden =
          activePixel !== null && Math.abs(x - activePixel) < tickerHalfWidth;
        return (
          <motion.text
            key={i}
            x={x}
            y={18}
            textAnchor={anchor}
            fill={CHART_CHROME.label}
            className={className}
            initial={false}
            animate={{ opacity: hidden ? 0 : 1 }}
            transition={hover}
          >
            {lines.length > 1
              ? lines.map((line, n) => (
                  <tspan key={line} x={x} dy={n === 0 ? 0 : "1.2em"}>
                    {line}
                  </tspan>
                ))
              : lines[0]}
          </motion.text>
        );
      })}
    </g>
  );
}

/** The bottom axis: category labels on vertical bars, value ticks on horizontal bars. */
export const BarXAxis = withChartRole(BarXAxisImpl, { axis: "x" });

export interface BarYAxisProps {
  /** Vertical bars: formats each value tick. */
  formatValue?: (value: number) => string;
  labelClassName?: string;
  /** Most category labels when `showAllLabels` is false. Defaults to 20. */
  maxLabels?: number;
  /** Vertical bars: about how many value ticks. Defaults to 5. */
  numTicks?: number;
  /** Label every category that has a line of room; rows too thin for one thin out evenly. Defaults to true. */
  showAllLabels?: boolean;
  /** Value axis the ticks read on vertical bars. Defaults to `left`. */
  yAxisId?: string;
}

function BarYAxisImpl({
  showAllLabels = true,
  maxLabels = 20,
  numTicks = 5,
  formatValue,
  yAxisId = "left",
  labelClassName,
}: BarYAxisProps) {
  const {
    orientation,
    data,
    categoryAt,
    xValues,
    format,
    activeIndex,
    valueScale,
  } = useChart();
  const className = labelClassName ?? "text-xs tabular-nums";

  if (orientation === "vertical") {
    const scale = valueScale(yAxisId);
    const text = formatValue ?? format.tick;
    const ticks = fitYTicks<ValueAxisTick>(
      scale.ticks(numTicks).map((value) => ({
        pixel: scale(value),
        text: text(value),
        value,
      })),
    );
    return (
      <g data-slot="chart-y-axis" data-axis="value">
        {ticks.map((tick) => (
          <text
            key={tick.value}
            x={-8}
            y={tick.pixel}
            dy="0.32em"
            textAnchor="end"
            fill={CHART_CHROME.label}
            className={className}
          >
            {tick.text}
          </text>
        ))}
      </g>
    );
  }

  const rows = fitYTicks(
    pickRows(data.length, maxLabels, showAllLabels).map((i) => ({
      i,
      pixel: categoryAt(i),
      text: format.x(xValues[i]),
    })),
  );
  return (
    <g data-slot="chart-y-axis" data-axis="category">
      {rows.map(({ i, pixel, text }) => (
        <text
          key={i}
          x={-8}
          y={pixel}
          dy="0.32em"
          textAnchor="end"
          fill={
            activeIndex === i ? CHART_CHROME.foreground : CHART_CHROME.label
          }
          className={className}
        >
          {text}
        </text>
      ))}
    </g>
  );
}

const BarYAxisMarked = withChartRole(BarYAxisImpl, { axis: "y" });
(
  BarYAxisMarked as typeof BarYAxisMarked & { barCategoryAxis?: boolean }
).barCategoryAxis = true;

/** The left axis: category labels on horizontal bars (the root makes room for them), value ticks on vertical bars. */
export const BarYAxis = BarYAxisMarked;
