"use client";

import {
  CHART_CHROME,
  type ChartColor,
  type ChartDatum,
  chartColorAlpha,
  chartColorVar,
  useChart,
  withChartRole,
} from "@repo/smoothui/components/chart";
import { motion, useReducedMotion } from "motion/react";
import { useRowColor } from "./bar";
import { useBarRects, useHoverTransition } from "./bar-context";

export interface BarLollipopProps {
  /** Extra radius of the active dot. Defaults to 1.5. */
  activeRadiusOffset?: number;
  /** Grow the stems out of the baseline on entry. Defaults to true. */
  animate?: boolean;
  className?: string;
  /** Role of the dots. Defaults to the palette position of the series. */
  color?: ChartColor;
  /** Key whose value in each row is a `ChartColor` for that dot (a sign, a tier). */
  colorKey?: string;
  /** Key of the values in each row. */
  dataKey: string;
  /** Fade the rows it returns true for (rows outside a hovered legend tier, for example). */
  dimRow?: (datum: ChartDatum, index: number) => boolean;
  /** Opacity of the other columns while one is active. Defaults to 1. */
  fadedOpacity?: number;
  /** Paint of the dots instead of their role, such as `url(#id)` of a `PatternPreset`. */
  fill?: string;
  /** Gap between grouped series in pixels. Defaults to 4. */
  groupGap?: number;
  /** Leave the series out of the tooltip and announcements. */
  hideFromTooltip?: boolean;
  /** Opacity of the pill. Defaults to 0.06. */
  highlightOpacity?: number;
  /** Width of the pill. Defaults to `radius * 4`. */
  highlightWidth?: number;
  /** Name in the tooltip, legend and announcements. Defaults to `dataKey`. */
  name?: string;
  /** Dot radius in pixels. Defaults to 6. */
  radius?: number;
  /** Solid zero line across the plot. Defaults to true. */
  showBaseline?: boolean;
  /** Soft halo behind the active dot. Defaults to true. */
  showHalo?: boolean;
  /** Rounded full-height pill behind the active column. Defaults to true. */
  showHighlight?: boolean;
  /** Seconds between one column's entry and the next. */
  staggerDelay?: number;
  /** Stem dash pattern; `""` draws a solid stem. Defaults to `"4,4"`. */
  stemDasharray?: string;
  /** Space between the stem end and the dot edge. Defaults to 3. */
  stemGap?: number;
  /** Stem opacity at rest; the active stem goes to 0.9. Defaults to 0.45. */
  stemOpacity?: number;
  /** Role of the stems. Defaults to `comparison`. */
  stemStroke?: ChartColor;
  /** Stem width in pixels. Defaults to 1.5. */
  stemWidth?: number;
  /** Value axis. Defaults to `left`. */
  yAxisId?: string;
}

const DIMMED = 0.25;

function BarLollipopImpl({
  dataKey,
  yAxisId,
  color,
  colorKey,
  fill,
  radius = 6,
  activeRadiusOffset = 1.5,
  showHalo = true,
  stemStroke = "comparison",
  stemWidth = 1.5,
  stemDasharray = "4,4",
  stemOpacity = 0.45,
  stemGap = 3,
  showBaseline = true,
  showHighlight = true,
  highlightWidth,
  highlightOpacity = 0.06,
  fadedOpacity = 1,
  dimRow,
  groupGap = 4,
  animate = true,
  staggerDelay,
  className,
}: BarLollipopProps) {
  const chart = useChart();
  const series = chart.seriesFor(dataKey);
  const role: ChartColor = color ?? series?.color ?? "chart-1";
  const rowColor = useRowColor(colorKey, role);
  const reduced = useReducedMotion() === true;
  const hover = useHoverTransition(reduced);
  const rects = useBarRects(dataKey, {
    animate,
    groupGap,
    staggerDelay,
    yAxisId,
  });
  const vertical = chart.orientation === "vertical";
  const scale = chart.valueScale(yAxisId ?? series?.yAxisId);
  const [lo, hi] = scale.domain();
  const zero = scale(Math.max(lo, Math.min(0, hi)));
  const pill = highlightWidth ?? radius * 4;
  const active = chart.activeIndex;

  return (
    <g
      data-slot="chart-bar-lollipop"
      data-series={dataKey}
      className={className}
    >
      {showBaseline ? (
        <line
          x1={vertical ? 0 : zero}
          x2={vertical ? chart.innerWidth : zero}
          y1={vertical ? zero : 0}
          y2={vertical ? zero : chart.innerHeight}
          stroke={CHART_CHROME.label}
          strokeOpacity={0.5}
          strokeWidth={1}
        />
      ) : null}
      {showHighlight && active !== null && rects[active]?.defined && (
        <rect
          data-slot="chart-bar-lollipop-highlight"
          x={vertical ? rects[active].centre - pill / 2 : 0}
          y={vertical ? 0 : rects[active].centre - pill / 2}
          width={vertical ? pill : chart.innerWidth}
          height={vertical ? chart.innerHeight : pill}
          rx={pill / 2}
          fill={chartColorAlpha("foreground", highlightOpacity)}
        />
      )}
      {rects.map((rect) => {
        if (!rect.defined) {
          return null;
        }
        const isActive = active === rect.index;
        const faded = active !== null && !isActive ? fadedOpacity : 1;
        const dimmed = dimRow?.(chart.data[rect.index], rect.index)
          ? DIMMED
          : 1;
        const toward = rect.endPixel >= rect.basePixel ? 1 : -1;
        const stemEnd = rect.endPixel - toward * (radius + stemGap);
        const stemVisible =
          Math.abs(stemEnd - rect.basePixel) > 0 &&
          (stemEnd - rect.basePixel) * toward > 0;
        const dot = vertical
          ? { x: rect.centre, y: rect.endPixel }
          : { x: rect.endPixel, y: rect.centre };
        const paint = chartColorVar(rowColor(rect.index));
        const r = isActive ? radius + activeRadiusOffset : radius;
        return (
          <motion.g
            key={rect.index}
            initial={false}
            animate={{ opacity: faded * dimmed }}
            transition={hover}
          >
            {stemVisible ? (
              <line
                x1={vertical ? rect.centre : rect.basePixel}
                x2={vertical ? rect.centre : stemEnd}
                y1={vertical ? rect.basePixel : rect.centre}
                y2={vertical ? stemEnd : rect.centre}
                stroke={chartColorVar(stemStroke)}
                strokeOpacity={isActive ? 0.9 : stemOpacity}
                strokeWidth={stemWidth}
                strokeDasharray={stemDasharray || undefined}
                strokeLinecap="round"
              />
            ) : null}
            {isActive && showHalo ? (
              <circle
                cx={dot.x}
                cy={dot.y}
                r={r * 2}
                fill={paint}
                opacity={0.16}
              />
            ) : null}
            <circle
              data-mark="lollipop"
              data-index={rect.index}
              data-end={rect.end}
              cx={dot.x}
              cy={dot.y}
              r={r * rect.progress}
              fill={fill ?? paint}
              stroke={CHART_CHROME.surface}
              strokeWidth={1.5}
            />
          </motion.g>
        );
      })}
    </g>
  );
}

/** A lollipop series: a thin stem from zero to a dot at each value. Negative values hang below the zero line. */
export const BarLollipop = withChartRole(BarLollipopImpl, {
  series: "bar",
  stackable: false,
});
