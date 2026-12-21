"use client";

import {
  type ChartColor,
  chartColorAlpha,
  chartColorVar,
  isChartColor,
  useChart,
  useSeriesPoints,
  withChartRole,
} from "@repo/smoothui/components/chart";
import * as React from "react";

/** Layout every `SeriesBar` of one ComposedChart shares. */
export interface ComposedBarLayout {
  /** Gap between the bars of one row, in pixels. */
  barGap: number;
  /** Fixed bar width in pixels. */
  barSize?: number;
  /** Largest bar width in pixels. */
  maxBarSize?: number;
  /** Gap between stacked segments, in pixels. */
  stackGap: number;
}

const DEFAULT_LAYOUT: ComposedBarLayout = { barGap: 4, stackGap: 0 };

export const ComposedBarLayoutContext =
  React.createContext<ComposedBarLayout>(DEFAULT_LAYOUT);

/** Share of each row's slot the bars may fill; the rest is space between rows. */
const SLOT_FILL = 0.8;

/** A bar from `y` to `y0` with the corners away from the baseline rounded. */
function barPath(
  x: number,
  width: number,
  y: number,
  y0: number,
  radius: number,
): string {
  const top = Math.min(y, y0);
  const height = Math.abs(y0 - y);
  const r = Math.max(0, Math.min(radius, width / 2, height));
  if (r === 0) {
    return `M${x},${top}h${width}v${height}h${-width}Z`;
  }
  if (y <= y0) {
    return `M${x},${top + height}V${top + r}Q${x},${top} ${x + r},${top}H${x + width - r}Q${x + width},${top} ${x + width},${top + r}V${top + height}Z`;
  }
  return `M${x},${top}V${top + height - r}Q${x},${top + height} ${x + r},${top + height}H${x + width - r}Q${x + width},${top + height} ${x + width},${top + height - r}V${top}Z`;
}

export interface SeriesBarProps {
  /** Grow from the baseline with the chart's reveal. Defaults to true. */
  animate?: boolean;
  className?: string;
  /** Role of the series. Defaults to the palette position of the series. */
  color?: ChartColor;
  /** Key of the values in each row. */
  dataKey: string;
  /** Opacity of the other columns while one is active. Defaults to 0.5. */
  fadedOpacity?: number;
  /** Role of the bar fill when it differs from `color`, or any paint such as `url(#id)` of a `ChartDitherPattern`
   * or `PatternPreset`. */
  fill?: ChartColor | (string & {});
  /** Strength of the fill, 0–1, for quiet context bars under a line. Defaults to 1. */
  fillOpacity?: number;
  /** Leave the series out of the tooltip and announcements. */
  hideFromTooltip?: boolean;
  /** Name in the tooltip, legend and announcements. Defaults to `dataKey`. */
  name?: string;
  /** Corner radius away from the baseline, in pixels, never more than half the bar. Defaults to 6. */
  radius?: number;
  /** Value axis. An id without a `ChartYAxis` is a hidden scale (handy for volume). Defaults to `left`. */
  yAxisId?: string;
}

function SeriesBarImpl({
  dataKey,
  yAxisId = "left",
  color,
  fill,
  fillOpacity = 1,
  radius = 6,
  fadedOpacity = 0.5,
  animate = true,
  className,
}: SeriesBarProps) {
  const chart = useChart();
  const layout = React.useContext(ComposedBarLayoutContext);
  const series = chart.seriesFor(dataKey);
  const index = series?.index ?? 0;
  const customPaint = fill !== undefined && !isChartColor(fill) ? fill : null;
  const role =
    (isChartColor(fill) ? fill : undefined) ?? color ?? series?.color;
  let paint = chartColorVar(role, index);
  if (customPaint) {
    paint = customPaint;
  } else if (fillOpacity < 1) {
    paint = chartColorAlpha(role, fillOpacity, index);
  }
  const points = useSeriesPoints(dataKey, { yAxisId });

  const barKeys = chart.series
    .filter((s) => s.kind === "bar")
    .map((s) => s.key);
  const slotted = chart.stacked ? 1 : Math.max(1, barKeys.length);
  const position = chart.stacked ? 0 : Math.max(0, barKeys.indexOf(dataKey));
  // The slot is the smallest gap between rows as drawn (the inset axis included), else the chart's band width.
  const slot = React.useMemo(() => {
    const xs = [
      ...new Set(
        chart.data.map((_, i) => chart.categoryAt(i)).filter(Number.isFinite),
      ),
    ].sort((a, b) => a - b);
    let gap = Number.POSITIVE_INFINITY;
    for (let i = 1; i < xs.length; i += 1) {
      if (xs[i] - xs[i - 1] > 0) {
        gap = Math.min(gap, xs[i] - xs[i - 1]);
      }
    }
    return chart.xKind === "band" || !Number.isFinite(gap)
      ? chart.bandWidth
      : gap;
  }, [chart]);
  const available = slot * SLOT_FILL - layout.barGap * (slotted - 1);
  const width = Math.max(
    1,
    layout.barSize ??
      Math.min(
        layout.maxBarSize ?? Number.POSITIVE_INFINITY,
        available / slotted,
      ),
  );
  const groupWidth = width * slotted + layout.barGap * (slotted - 1);
  const grow = animate ? chart.revealProgress : 1;
  const active = chart.activeIndex;
  const { hover } = chart.motion;
  const transition = chart.motion.reduced
    ? undefined
    : `opacity ${hover.duration}s cubic-bezier(${hover.ease.join(",")})`;
  const inset = chart.stacked ? layout.stackGap / 2 : 0;

  return (
    <g data-slot="chart-series-bar" data-series={dataKey} className={className}>
      {points.map((point, i) => {
        if (
          !(
            point.defined &&
            Number.isFinite(point.x) &&
            Number.isFinite(point.y) &&
            Number.isFinite(point.y0)
          )
        ) {
          return null;
        }
        const x = point.x - groupWidth / 2 + position * (width + layout.barGap);
        let y = point.y0 + (point.y - point.y0) * grow;
        let { y0 } = point;
        if (inset && Math.abs(y - y0) > inset * 2) {
          const dir = y < y0 ? 1 : -1;
          y += dir * inset;
          y0 -= dir * inset;
        }
        return (
          <path
            // biome-ignore lint/suspicious/noArrayIndexKey: one column per row, keyed by row position
            key={i}
            data-mark="bar"
            d={barPath(x, width, y, y0, radius)}
            fill={paint}
            fillOpacity={
              customPaint && fillOpacity < 1 ? fillOpacity : undefined
            }
            opacity={active !== null && active !== i ? fadedOpacity : 1}
            style={{ transition }}
          />
        );
      })}
    </g>
  );
}

/**
 * Columns aligned to the rows of a ComposedChart, grouped side by side or stacked with the chart's `stacked`. Unlike
 * the categorical `Bar` of BarChart, it shares the time or number axis of the lines and points around it.
 */
export const SeriesBar = withChartRole(SeriesBarImpl, {
  series: "bar",
  stackable: true,
});
