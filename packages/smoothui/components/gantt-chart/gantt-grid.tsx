"use client";

import {
  CHART_CHROME,
  type ChartColor,
  ChartPattern,
  type ChartPatternPreset,
  chartColorVar,
  chartPatternFill,
  useChartId,
} from "@repo/smoothui/components/chart";
import { ganttPart, useGantt, useGanttLayer } from "./gantt-context";
import {
  type GanttDateInput,
  type GanttTier,
  ganttDayOffset,
  ganttTierOpacity,
  ganttTierTicks,
  ganttWeekendRuns,
  parseGanttDate,
} from "./gantt-scale";

export interface GanttGridProps {
  /** Fade the lines toward the top, the bottom, or both edges. */
  fadeVertical?: boolean | "top" | "bottom";
  /** Row dividers. */
  horizontal?: boolean;
  /** Line role. Defaults to the border role. */
  stroke?: ChartColor;
  /** Dash pattern. Defaults to `"4 4"`; pass `"none"` for solid lines. */
  strokeDasharray?: string;
  /** Tiers that draw lines; week and day lines fade in by density. Defaults to month, week and day. */
  tiers?: GanttTier[];
}

function GanttGridImpl({
  tiers = ["month", "week", "day"],
  fadeVertical,
  strokeDasharray = "4 4",
  stroke,
  horizontal,
}: GanttGridProps) {
  const layer = useGanttLayer();
  const chart = useGantt();
  const id = useChartId("gantt-grid");
  if (layer !== "background") {
    return null;
  }
  const {
    horizon,
    x,
    today,
    weekStartsOn,
    targetDayWidth,
    rowsHeight,
    rowHeight,
    rowWindow,
    plotWidth,
  } = chart;
  const paint = stroke ? chartColorVar(stroke) : CHART_CHROME.grid;
  const dash = strokeDasharray === "none" ? undefined : strokeDasharray;
  const seen = new Set<number>();
  const lines: { day: number; opacity: number; tier: GanttTier }[] = [];
  for (const tier of [...tiers].sort(
    (a, b) =>
      ["quarter", "month", "week", "day"].indexOf(a) -
      ["quarter", "month", "week", "day"].indexOf(b),
  )) {
    const opacity =
      tier === "month" || tier === "quarter"
        ? 1
        : ganttTierOpacity(tier, targetDayWidth) * 0.7;
    if (opacity <= 0) {
      continue;
    }
    for (const tick of ganttTierTicks(
      tier,
      horizon.start,
      horizon.end,
      today,
      weekStartsOn,
    )) {
      if (seen.has(tick.day)) {
        continue;
      }
      seen.add(tick.day);
      lines.push({ day: tick.day, opacity, tier });
    }
  }
  const top = fadeVertical === true || fadeVertical === "top";
  const bottom = fadeVertical === true || fadeVertical === "bottom";
  return (
    <g
      data-slot="gantt-grid"
      mask={fadeVertical ? `url(#${id}-mask)` : undefined}
    >
      {fadeVertical ? (
        <defs>
          <linearGradient id={`${id}-fade`} x1="0" x2="0" y1="0" y2="1">
            <stop
              offset="0"
              stopColor={CHART_CHROME.foreground}
              stopOpacity={top ? 0 : 1}
            />
            <stop
              offset="0.15"
              stopColor={CHART_CHROME.foreground}
              stopOpacity={1}
            />
            <stop
              offset="0.85"
              stopColor={CHART_CHROME.foreground}
              stopOpacity={1}
            />
            <stop
              offset="1"
              stopColor={CHART_CHROME.foreground}
              stopOpacity={bottom ? 0 : 1}
            />
          </linearGradient>
          <mask
            style={{ maskType: "alpha" }}
            id={`${id}-mask`}
            maskUnits="userSpaceOnUse"
            x={0}
            y={0}
            width={plotWidth}
            height={rowsHeight}
          >
            <rect
              x={0}
              y={0}
              width={plotWidth}
              height={rowsHeight}
              fill={`url(#${id}-fade)`}
            />
          </mask>
        </defs>
      ) : null}
      {lines.map((line) => (
        <line
          key={line.day}
          data-tier={line.tier}
          x1={x(line.day)}
          x2={x(line.day)}
          y1={0}
          y2={rowsHeight}
          stroke={paint}
          strokeDasharray={dash}
          opacity={line.opacity}
        />
      ))}
      {horizontal
        ? Array.from(
            { length: Math.max(0, rowWindow.end - rowWindow.start - 1) },
            (_, i) => {
              const y = (rowWindow.start + i + 1) * rowHeight;
              return (
                <line
                  key={y}
                  x1={0}
                  x2={plotWidth}
                  y1={y}
                  y2={y}
                  stroke={paint}
                />
              );
            },
          )
        : null}
    </g>
  );
}

/** Month, week and day lines behind the bars, and optional row dividers. */
export const GanttGrid = ganttPart(GanttGridImpl);

export interface GanttWeekendsProps {
  /** Stripe or band role. Defaults to `comparison`. */
  fill?: ChartColor;
  /** Defaults to 0.22 for a pattern, 0.04 for a solid band. */
  fillOpacity?: number;
  /** Diagonal stripes or a solid band. Defaults to `pattern`. */
  fillType?: "pattern" | "solid";
  /** Bands fade out once a day is narrower than this, in pixels. Defaults to 2. */
  minDayWidth?: number;
  /** Pattern preset. Defaults to `diagonal-up`. */
  pattern?: ChartPatternPreset;
  /** Defaults to 1.5. */
  patternScale?: number;
  /** Defaults to 1. */
  patternStrokeWidth?: number;
  /** Days that count as weekend (`Date#getDay()` numbers). Defaults to Saturday and Sunday. */
  weekendDays?: number[];
}

function GanttWeekendsImpl({
  weekendDays = [6, 0],
  fillType = "pattern",
  fill = "comparison",
  fillOpacity,
  pattern = "diagonal-up",
  patternScale = 1.5,
  patternStrokeWidth = 1,
  minDayWidth = 2,
}: GanttWeekendsProps) {
  const layer = useGanttLayer();
  const chart = useGantt();
  const id = useChartId("gantt-weekends");
  if (layer !== "background") {
    return null;
  }
  const { horizon, x, today, dayWidth, rowsHeight } = chart;
  const fade = Math.min(
    1,
    Math.max(0, (dayWidth - minDayWidth) / Math.max(1, minDayWidth)),
  );
  if (fade <= 0) {
    return null;
  }
  const opacity =
    (fillOpacity ?? (fillType === "pattern" ? 0.22 : 0.04)) * fade;
  const runs = ganttWeekendRuns(horizon.start, horizon.end, today, weekendDays);
  const paint =
    fillType === "pattern" ? chartPatternFill(id) : chartColorVar(fill);
  return (
    <g data-slot="gantt-weekends" opacity={opacity}>
      {fillType === "pattern" ? (
        <defs>
          <ChartPattern
            id={id}
            preset={pattern}
            color={fill}
            scale={patternScale}
            strokeWidth={patternStrokeWidth}
          />
        </defs>
      ) : null}
      {runs.map((run) => (
        <rect
          key={run.start}
          data-mark="gantt-weekend"
          x={x(run.start)}
          y={0}
          width={x(run.end) - x(run.start)}
          height={rowsHeight}
          fill={paint}
        />
      ))}
    </g>
  );
}

/** Weekend bands in the Gantt's day space; they slide with the view and fade out when days get narrow. */
export const GanttWeekends = ganttPart(GanttWeekendsImpl);

export interface GanttDeadlineProps {
  /** Line and fill role. Defaults to `negative`. */
  color?: ChartColor;
  /** Left edge of the region and place of the line. */
  date: GanttDateInput;
  /** End of the region. Defaults to the plot's right edge. */
  endDate?: GanttDateInput;
  /** Fade the region out toward its right edge. Defaults to true. */
  fade?: boolean;
  /** Share of the region, from the right, that fades. Defaults to 0.5. */
  fadeLength?: number;
  /** Defaults to 0.3 (pattern), 0.12 (gradient), 0.06 (solid). */
  fillOpacity?: number;
  /** Region fill; `none` draws only the line. Defaults to `pattern`. */
  fillType?: "pattern" | "gradient" | "solid" | "none";
  /** `gradient` only: opacity at the region's right edge. Defaults to 0. */
  gradientToOpacity?: number;
  /** Text beside the line. */
  label?: string;
  /** Label role. Defaults to `color`. */
  labelColor?: ChartColor;
  /** Defaults to `top`. */
  labelPosition?: "top" | "bottom";
  pattern?: ChartPatternPreset;
  patternScale?: number;
  patternStrokeWidth?: number;
  /** Draw the vertical line. Defaults to true. */
  showLine?: boolean;
  /** Line role. Defaults to `color`. */
  stroke?: ChartColor;
  strokeDasharray?: string;
  /** Defaults to 0.5. */
  strokeOpacity?: number;
  strokeWidth?: number;
}

function GanttDeadlineImpl({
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
}: GanttDeadlineProps) {
  const layer = useGanttLayer();
  const chart = useGantt();
  const id = useChartId("gantt-deadline");
  if (layer !== "background" && layer !== "foreground") {
    return null;
  }
  const { x, today, plotWidth, rowsHeight } = chart;
  const start = parseGanttDate(date);
  if (!start) {
    return null;
  }
  const end = parseGanttDate(endDate ?? null);
  const x0 = x(ganttDayOffset(start, today));
  const x1 = end ? x(ganttDayOffset(end, today)) : plotWidth;
  if (layer === "foreground") {
    if (!label) {
      return null;
    }
    const flip = x0 > plotWidth - 96;
    return (
      <text
        data-slot="gantt-deadline-label"
        x={flip ? x0 - 6 : x0 + 6}
        y={labelPosition === "top" ? 12 : rowsHeight - 6}
        textAnchor={flip ? "end" : "start"}
        fill={chartColorVar(labelColor ?? color)}
        className="font-medium text-xs"
      >
        {label}
      </text>
    );
  }
  let opacity = 0.06;
  let paint = chartColorVar(color);
  if (fillType === "pattern") {
    opacity = 0.3;
    paint = chartPatternFill(`${id}-p`);
  } else if (fillType === "gradient") {
    opacity = 0.12;
    paint = `url(#${id}-g)`;
  }
  opacity = fillOpacity ?? opacity;
  const width = Math.max(0, x1 - x0);
  return (
    <g data-slot="gantt-deadline">
      <defs>
        {fillType === "pattern" ? (
          <ChartPattern
            id={`${id}-p`}
            preset={pattern}
            color={color}
            scale={patternScale}
            strokeWidth={patternStrokeWidth}
          />
        ) : null}
        {fillType === "gradient" ? (
          <linearGradient id={`${id}-g`} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor={chartColorVar(color)} stopOpacity={1} />
            <stop
              offset="1"
              stopColor={chartColorVar(color)}
              stopOpacity={gradientToOpacity / Math.max(opacity, 1e-6)}
            />
          </linearGradient>
        ) : null}
        {fade ? (
          <linearGradient id={`${id}-fade`} x1="0" x2="1" y1="0" y2="0">
            <stop
              offset="0"
              stopColor={CHART_CHROME.foreground}
              stopOpacity={1}
            />
            <stop
              offset={1 - Math.min(1, Math.max(0, fadeLength))}
              stopColor={CHART_CHROME.foreground}
              stopOpacity={1}
            />
            <stop
              offset="1"
              stopColor={CHART_CHROME.foreground}
              stopOpacity={0}
            />
          </linearGradient>
        ) : null}
        {fade ? (
          <mask
            style={{ maskType: "alpha" }}
            id={`${id}-mask`}
            maskUnits="userSpaceOnUse"
            x={x0}
            y={0}
            width={width}
            height={rowsHeight}
          >
            <rect
              x={x0}
              y={0}
              width={width}
              height={rowsHeight}
              fill={`url(#${id}-fade)`}
            />
          </mask>
        ) : null}
      </defs>
      {fillType !== "none" && width > 0 ? (
        <rect
          data-mark="gantt-deadline-region"
          x={x0}
          y={0}
          width={width}
          height={rowsHeight}
          fill={paint}
          opacity={opacity}
          mask={fade ? `url(#${id}-mask)` : undefined}
        />
      ) : null}
      {showLine ? (
        <line
          x1={x0}
          x2={x0}
          y1={0}
          y2={rowsHeight}
          stroke={chartColorVar(stroke ?? color)}
          strokeWidth={strokeWidth}
          strokeDasharray={strokeDasharray}
          strokeOpacity={strokeOpacity}
        />
      ) : null}
    </g>
  );
}

/** A dated line with a region after it (a freeze, a launch), in the Gantt's day space. */
export const GanttDeadline = ganttPart(GanttDeadlineImpl);
