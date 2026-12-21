"use client";

import {
  CHART_CHROME,
  type ChartColor,
  chartColorVar,
  fitXTicks,
  fitYTicks,
  type ValueAxisTick,
} from "@repo/smoothui/components/chart";
import { curveMonotoneX, area as d3Area, line as d3Line } from "d3-shape";
import * as React from "react";
import { createPortal } from "react-dom";
import {
  type LiveChartPartRole,
  type LiveLinePoint,
  useLiveLineChart,
} from "./live-line-context";

type WithLiveRole<P> = React.FC<P> & { liveRole: LiveChartPartRole };

function withLiveRole<P>(
  component: React.FC<P>,
  role: LiveChartPartRole,
): WithLiveRole<P> {
  const marked = component as WithLiveRole<P>;
  marked.liveRole = role;
  return marked;
}

/** Roles of a live line by short-term direction. `true` uses `positive`, `negative` and `comparison`. */
export type LiveMomentumColors =
  | true
  | { up?: ChartColor; down?: ChartColor; flat?: ChartColor };

export interface LiveLineProps {
  /** Value badge next to the tip. Defaults to true. */
  badge?: boolean;
  className?: string;
  /** Key of the values in each reading. Defaults to the chart's `dataKey`. */
  dataKey?: string;
  /** Radius of the tip dot in pixels. Defaults to 4. */
  dotSize?: number;
  /** Fill under the line: `true` for the gradient, `false` for none, or any paint such as `url(#id)` of a
   * `ChartDitherPattern` or `PatternPreset`. Defaults to true. */
  fill?: boolean | string;
  /** Formats the badge; defaults to the chart's value format. */
  formatValue?: (value: number) => string;
  /** Colour the line by its short-term direction (up, down, flat). */
  momentumColors?: LiveMomentumColors;
  /** Pulse ring around the tip while the chart runs. Defaults to true. */
  pulse?: boolean;
  /** Role of the line, fill and dot. Ignored when `momentumColors` is set. Defaults to `chart-1`. */
  stroke?: ChartColor;
  /** Line width in pixels. Defaults to 2. */
  strokeWidth?: number;
}

/** Space between the tip dot and its badge, in pixels. */
const BADGE_GAP = 6;

function LiveLineImpl({
  dataKey: dataKeyProp,
  stroke = "chart-1",
  strokeWidth = 2,
  fill = true,
  pulse = true,
  dotSize = 4,
  badge = true,
  formatValue,
  momentumColors,
  className,
}: LiveLineProps) {
  const chart = useLiveLineChart();
  const key = dataKeyProp ?? chart.dataKey;
  const {
    now,
    window: span,
    tickUnit,
    xScale,
    yScale,
    displayValue,
    innerHeight,
    margin,
  } = chart;

  const role: ChartColor = momentumColors
    ? ((momentumColors === true ? {} : momentumColors)[chart.momentum] ??
      ({ down: "negative", flat: "comparison", up: "positive" } as const)[
        chart.momentum
      ])
    : stroke;
  const paint = chartColorVar(role);

  const points = React.useMemo(() => {
    const from = now - span - tickUnit;
    const out: { time: number; value: number }[] = [];
    for (const point of chart.data as LiveLinePoint[]) {
      const v = point[key];
      if (
        point.time < from ||
        point.time > now ||
        typeof v !== "number" ||
        !Number.isFinite(v)
      ) {
        continue;
      }
      out.push({ time: point.time, value: v });
    }
    const last = out.at(-1);
    if (!last || now > last.time) {
      out.push({ time: now, value: displayValue });
    } else {
      out[out.length - 1] = { time: last.time, value: displayValue };
    }
    return out;
  }, [chart.data, key, now, span, tickUnit, displayValue]);

  const line =
    d3Line<{ time: number; value: number }>()
      .x((p) => xScale(p.time))
      .y((p) => yScale(p.value))
      .curve(curveMonotoneX)(points) ?? "";
  const areaD = fill
    ? (d3Area<{ time: number; value: number }>()
        .x((p) => xScale(p.time))
        .y0(innerHeight)
        .y1((p) => yScale(p.value))
        .curve(curveMonotoneX)(points) ?? "")
    : "";
  const tip = points.at(-1);
  const tipX = tip ? xScale(tip.time) : 0;
  const tipY = tip ? yScale(tip.value) : 0;
  const gradientId = `${chart.chartId}-live-fill`;
  const phase = pulse ? chart.pulsePhase : null;
  const badgeLeft = margin.left + tipX + dotSize + BADGE_GAP;
  const text = formatValue
    ? formatValue(displayValue)
    : chart.format.value(displayValue);

  return (
    <g
      data-slot="live-line"
      data-momentum={chart.momentum}
      className={className}
    >
      {fill === true ? (
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={paint} stopOpacity={0.24} />
            <stop offset="1" stopColor={paint} stopOpacity={0} />
          </linearGradient>
        </defs>
      ) : null}
      <g clipPath={`url(#${chart.chartId}-plot)`}>
        {fill ? (
          <path
            d={areaD}
            data-mark="live-area"
            fill={fill === true ? `url(#${gradientId})` : fill}
          />
        ) : null}
        <path
          data-mark="live-line"
          d={line}
          fill="none"
          stroke={paint}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      {tip ? (
        <g data-part="tip" transform={`translate(${tipX},${tipY})`}>
          {phase === null ? null : (
            <circle
              data-part="pulse"
              r={dotSize + phase * dotSize * 2.5}
              fill={paint}
              opacity={(1 - phase) * 0.35}
            />
          )}
          <circle
            r={dotSize}
            fill={paint}
            stroke={CHART_CHROME.surface}
            strokeWidth={1.5}
          />
        </g>
      ) : null}
      {tip && badge && chart.overlay
        ? createPortal(
            <span
              data-part="badge"
              className="overlay-surface absolute inline-flex -translate-y-1/2 items-center gap-1 rounded-md bg-popover px-1.5 py-0.5 text-popover-foreground text-xs tabular-nums"
              style={{ left: badgeLeft, top: margin.top + tipY }}
            >
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full"
                style={{ backgroundColor: paint }}
              />
              {text}
            </span>,
            chart.overlay,
          )
        : null}
    </g>
  );
}

/** The streamed line of a LiveLineChart, with its gradient fill, tip dot, pulse and value badge. */
export const LiveLine = withLiveRole(LiveLineImpl, "line");

export interface LiveXAxisProps {
  className?: string;
  /** Formats each time tick (Unix seconds); defaults to the chart's time format. */
  formatTime?: (time: number) => string;
}

function LiveXAxisImpl({ formatTime, className }: LiveXAxisProps) {
  const chart = useLiveLineChart();
  const [from, to] = chart.xScale.domain();
  const unit = chart.tickUnit > 0 ? chart.tickUnit : 1;
  const ticks: number[] = [];
  for (
    let t = Math.ceil(from / unit) * unit;
    t <= to && ticks.length < 50;
    t += unit
  ) {
    ticks.push(t);
  }
  // The stride counts whole units from the epoch, so the same labels stay put while the window scrolls.
  const fitted = fitXTicks(
    ticks.map((t) => ({
      pixel: chart.xScale(t),
      t,
      text: formatTime ? formatTime(t) : chart.format.x(new Date(t * 1000)),
    })),
    chart.innerWidth,
    { anchor: "middle", strideKey: (tick) => Math.round(tick.t / unit) },
  );
  return (
    <g data-slot="live-x-axis" className={className}>
      {fitted.map((tick) => (
        <text
          key={tick.t}
          x={tick.pixel}
          y={chart.innerHeight + 16}
          textAnchor="middle"
          fill={CHART_CHROME.label}
          className="text-xs tabular-nums"
        >
          {tick.text}
        </text>
      ))}
    </g>
  );
}

/** Time labels under a LiveLineChart; they scroll with the window. */
export const LiveXAxis = withLiveRole(LiveXAxisImpl, "x-axis");

export interface LiveYAxisProps {
  className?: string;
  /** Formats each value tick; defaults to the chart's compact value format. */
  formatValue?: (value: number) => string;
  /** Approximate number of ticks. Defaults to 5. */
  numTicks?: number;
  /** Side of the labels. Defaults to `left`. */
  position?: "left" | "right";
}

function LiveYAxisImpl({
  position = "left",
  formatValue,
  numTicks = 5,
  className,
}: LiveYAxisProps) {
  const chart = useLiveLineChart();
  const ticks = fitYTicks<ValueAxisTick>(
    chart.yScale.ticks(numTicks).map((value) => ({
      pixel: chart.yScale(value),
      text: formatValue ? formatValue(value) : chart.format.tick(value),
      value,
    })),
  );
  const left = position === "left";
  return (
    <g data-slot="live-y-axis" className={className}>
      {ticks.map((tick) => (
        <text
          key={tick.value}
          x={left ? -10 : chart.innerWidth + 10}
          y={tick.pixel}
          dy="0.32em"
          textAnchor={left ? "end" : "start"}
          fill={CHART_CHROME.label}
          className="text-xs tabular-nums"
        >
          {tick.text}
        </text>
      ))}
    </g>
  );
}

/** Value labels of a LiveLineChart; they follow the gliding value range. */
export const LiveYAxis = withLiveRole(LiveYAxisImpl, "y-axis");

export interface LiveGridProps {
  className?: string;
  /** Approximate number of rows; use the same as `LiveYAxis numTicks`. Defaults to 5. */
  numTicks?: number;
}

function LiveGridImpl({ numTicks = 5, className }: LiveGridProps) {
  const chart = useLiveLineChart();
  return (
    <g data-slot="live-grid" className={className}>
      {chart.yScale.ticks(numTicks).map((t) => (
        <line
          key={t}
          x1={0}
          x2={chart.innerWidth}
          y1={chart.yScale(t)}
          y2={chart.yScale(t)}
          stroke={CHART_CHROME.grid}
          strokeDasharray="4 4"
        />
      ))}
    </g>
  );
}

/** Horizontal grid rows of a LiveLineChart, at the same values as `LiveYAxis`. */
export const LiveGrid = withLiveRole(LiveGridImpl, "grid");
