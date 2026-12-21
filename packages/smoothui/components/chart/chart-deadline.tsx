"use client";

import {
  categoryPixelOf,
  categoryStep,
  FadeMask,
  isContinuous,
  rowDates,
  xValueToNumber,
} from "./chart-annotation-shared";
import {
  type ChartColor,
  chartColorAlpha,
  chartColorVar,
} from "./chart-colors";
import {
  type CartesianChartContextValue,
  useChart,
  withChartRole,
} from "./chart-context";
import type { ChartXValue } from "./chart-format";
import {
  ChartPattern,
  type ChartPatternPreset,
  chartPatternFill,
  useChartId,
} from "./chart-patterns";

/**
 * @description A vertical marker at a date with a label, such as a launch, a deadline or a change of method.
 * @whenToUse A moment that explains the data around it.
 */
export interface ChartDeadlineProps {
  className?: string;
  /** Role of the line and the region. Defaults to `negative`. */
  color?: ChartColor;
  /** Marker date: the left edge of the region. */
  date: ChartXValue;
  /** Band scales only: the field that holds each row's date. Found automatically when unset. */
  dateKey?: string;
  /** End of the region. Defaults to the right edge of the plot. */
  endDate?: ChartXValue;
  /** Fade the region out towards its right edge. Defaults to true. */
  fade?: boolean;
  /** Fraction (0–1) of the region, from the right, that fades. Defaults to 0.5. */
  fadeLength?: number;
  /** Region opacity. Defaults to 0.3 (pattern), 0.12 (gradient) or 0.06 (solid). */
  fillOpacity?: number;
  /** Region fill; `none` draws only the line. Defaults to `pattern`. */
  fillType?: "pattern" | "gradient" | "solid" | "none";
  /** `gradient` only: opacity at the right edge of the region. Defaults to 0. */
  gradientToOpacity?: number;
  /** Text beside the line; it moves to the left of the line near the right edge. */
  label?: string;
  /** Role of the label. Defaults to `color`. */
  labelColor?: ChartColor;
  /** Defaults to `top`. */
  labelPosition?: "top" | "bottom";
  /** Pattern for `fillType="pattern"`. Defaults to `diagonal-up`. */
  pattern?: ChartPatternPreset;
  /** Pattern tile scale. Defaults to 1.5. */
  patternScale?: number;
  /** Stripe width. Defaults to 1. */
  patternStrokeWidth?: number;
  /** Draw the vertical marker line. Defaults to true. */
  showLine?: boolean;
  /** Role of the line. Defaults to `color`. */
  stroke?: ChartColor;
  strokeDasharray?: string;
  /** Line opacity. Defaults to 0.5. */
  strokeOpacity?: number;
  /** Line width. Defaults to 1. */
  strokeWidth?: number;
}

const DEFAULT_OPACITY = {
  gradient: 0.12,
  none: 0,
  pattern: 0.3,
  solid: 0.06,
} as const;
const LABEL_GAP = 6;
const LABEL_FLIP_ROOM = 96;

/** Pixel of a date along the category axis; on band scales the left edge of the first column on or after it. */
function datePixel(
  chart: CartesianChartContextValue,
  value: ChartXValue,
  dateKey?: string,
): number {
  if (isContinuous(chart)) {
    return categoryPixelOf(chart, value);
  }
  const target = xValueToNumber(value);
  const dates = rowDates(chart, dateKey);
  const i = dates.findIndex((d) => d !== null && d.getTime() >= target);
  if (i === -1) {
    return Number.POSITIVE_INFINITY;
  }
  return chart.categoryAt(i) - categoryStep(chart) / 2;
}

function ChartDeadlineImpl({
  date,
  endDate,
  color = "negative",
  fillType = "pattern",
  fillOpacity,
  gradientToOpacity = 0,
  pattern = "diagonal-up",
  patternScale = 1.5,
  patternStrokeWidth = 1,
  fade = true,
  fadeLength = 0.5,
  showLine = true,
  stroke,
  strokeWidth = 1,
  strokeDasharray,
  strokeOpacity = 0.5,
  label,
  labelPosition = "top",
  labelColor,
  dateKey,
  className,
}: ChartDeadlineProps) {
  const chart = useChart();
  const id = useChartId("deadline");
  if (chart.orientation !== "vertical") {
    return null;
  }
  const w = chart.innerWidth;
  const h = chart.innerHeight;
  const x0 = datePixel(chart, date, dateKey);
  // A deadline past the visible range is clipped away entirely.
  if (!Number.isFinite(x0) || x0 > w) {
    return null;
  }
  const rawEnd = endDate === undefined ? w : datePixel(chart, endDate, dateKey);
  const left = Math.max(0, x0);
  const right = Math.min(w, Number.isFinite(rawEnd) ? rawEnd : w);
  const regionWidth = Math.max(0, right - left);
  const opacity = fillOpacity ?? DEFAULT_OPACITY[fillType];
  const fadeStart = Math.min(1, Math.max(0, fadeLength));
  const lineVisible = showLine && x0 >= 0;
  const flip = x0 > w - LABEL_FLIP_ROOM;
  const paint = chartColorVar(color);

  let regionFill: string | undefined;
  if (fillType === "solid") {
    regionFill = chartColorAlpha(color, opacity);
  } else if (fillType === "gradient") {
    regionFill = `url(#${id}-gradient)`;
  } else if (fillType === "pattern") {
    regionFill = chartPatternFill(`${id}-pattern`);
  }

  return (
    <g data-slot="chart-deadline" className={className} pointerEvents="none">
      <defs>
        {fillType === "pattern" && (
          <ChartPattern
            id={`${id}-pattern`}
            preset={pattern}
            color={color}
            scale={patternScale}
            strokeWidth={patternStrokeWidth}
            opacity={opacity}
          />
        )}
        {fillType === "gradient" && (
          <linearGradient
            id={`${id}-gradient`}
            gradientUnits="userSpaceOnUse"
            x1={left}
            x2={right}
            y1={0}
            y2={0}
          >
            <stop offset="0" stopColor={paint} stopOpacity={opacity} />
            <stop
              offset="1"
              stopColor={paint}
              stopOpacity={gradientToOpacity}
            />
          </linearGradient>
        )}
        {fade && regionWidth > 0 && (
          <FadeMask
            id={`${id}-fade`}
            x={left}
            y={0}
            width={regionWidth}
            height={h}
            direction="horizontal"
            fade={{ end: fadeStart, start: 0 }}
          />
        )}
      </defs>
      {regionFill && regionWidth > 0 && (
        <rect
          data-mark="deadline-region"
          x={left}
          y={0}
          width={regionWidth}
          height={h}
          fill={regionFill}
          mask={fade ? `url(#${id}-fade)` : undefined}
        />
      )}
      {lineVisible ? (
        <line
          data-mark="deadline-line"
          x1={x0}
          x2={x0}
          y1={0}
          y2={h}
          stroke={chartColorVar(stroke ?? color)}
          strokeWidth={strokeWidth}
          strokeOpacity={strokeOpacity}
          strokeDasharray={strokeDasharray}
          shapeRendering="crispEdges"
        />
      ) : null}
      {label && x0 >= 0 && (
        <text
          data-mark="deadline-label"
          x={flip ? x0 - LABEL_GAP : x0 + LABEL_GAP}
          y={labelPosition === "top" ? 12 : h - LABEL_GAP}
          textAnchor={flip ? "end" : "start"}
          fill={chartColorVar(labelColor ?? color)}
          className="font-medium font-sans text-xs tabular-nums"
        >
          {label}
        </text>
      )}
    </g>
  );
}

/**
 * A due date on a date axis: a vertical line plus a striped, gradient or solid region to its right that fades out.
 * Sits behind the series; a date past the visible range draws nothing.
 */
export const ChartDeadline = withChartRole(ChartDeadlineImpl, {});
