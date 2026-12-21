"use client";

import {
  categoryPixelOf,
  FadeMask,
  xValueToNumber,
} from "./chart-annotation-shared";
import { CHART_CHROME, type ChartColor, chartColorVar } from "./chart-colors";
import { type ChartDatum, useChart, withChartRole } from "./chart-context";
import type { ChartXValue } from "./chart-format";
import {
  ChartPattern,
  type ChartPatternPreset,
  chartPatternFill,
  useChartId,
} from "./chart-patterns";
import { leastSquares } from "./chart-trend-line";

/** One point of a projection: a category (date or number) and its value. */
export interface ProjectionPoint {
  date: ChartXValue;
  value: number;
}

export interface BuildProjectionPathOptions {
  /** Slope for `auto`: a regression over the rows, or the last segment. Defaults to `linearRegression`. */
  autoMethod?: "linearRegression" | "lastSegment";
  /** Value at the horizon for `target`. */
  endValue?: number;
  /** Future intervals for `auto` and `target`. Defaults to 6. */
  horizonPoints?: number;
  /** `auto` extrapolates, `target` runs to `endValue`, `manual` uses `points`. */
  mode: "auto" | "target" | "manual";
  /** Every future step, or only the anchor and the end. Defaults to `endpoints`. */
  pathDensity?: "stepped" | "endpoints";
  /** Path after the anchor for `manual`. */
  points?: ProjectionPoint[];
  /** Key of the values. */
  seriesKey: string;
  /** Chart rows. */
  sourceData: ChartDatum[];
  /** Anchor row. Defaults to the last row with a value. */
  startIndex?: number;
  /** Key of the category. Defaults to `date`. */
  xDataKey?: string;
}

function num(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") {
    return null;
  }
  const n = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(n) ? n : null;
}

/**
 * The points of a projection: the anchor row followed by future points, one row interval apart. The interval is the
 * gap between the anchor and the row before it. Dates come back as dates.
 */
export function buildProjectionPath({
  sourceData,
  seriesKey,
  xDataKey = "date",
  mode,
  autoMethod = "linearRegression",
  pathDensity = "endpoints",
  horizonPoints = 6,
  endValue,
  points,
  startIndex,
}: BuildProjectionPathOptions): ProjectionPoint[] {
  let anchor = startIndex ?? -1;
  if (startIndex === undefined) {
    for (let i = sourceData.length - 1; i >= 0; i -= 1) {
      if (num(sourceData[i]?.[seriesKey]) !== null) {
        anchor = i;
        break;
      }
    }
  }
  const row = sourceData[anchor];
  const anchorValue = row ? num(row[seriesKey]) : null;
  if (!row || anchorValue === null) {
    return [];
  }
  const anchorX = row[xDataKey] as ChartXValue;
  const anchorPoint: ProjectionPoint = { date: anchorX, value: anchorValue };
  if (mode === "manual") {
    return [anchorPoint, ...(points ?? [])];
  }

  const isDate = anchorX instanceof Date;
  const x0 = xValueToNumber(anchorX);
  const prev = sourceData[anchor - 1];
  const step = prev ? x0 - xValueToNumber(prev[xDataKey] as ChartXValue) : 1;
  const steps = Math.max(1, Math.floor(horizonPoints));

  let perStep = 0;
  if (mode === "target") {
    perStep = ((endValue ?? anchorValue) - anchorValue) / steps;
  } else if (autoMethod === "lastSegment") {
    const prevValue = prev ? num(prev[seriesKey]) : null;
    perStep = prevValue === null ? 0 : anchorValue - prevValue;
  } else {
    const fit = leastSquares(
      sourceData
        .slice(0, anchor + 1)
        .map((r, i) => ({ x: i, y: num(r[seriesKey]) ?? Number.NaN })),
    );
    perStep = fit?.slope ?? 0;
  }

  const make = (k: number): ProjectionPoint => {
    const x = x0 + step * k;
    return { date: isDate ? new Date(x) : x, value: anchorValue + perStep * k };
  };
  if (pathDensity === "endpoints") {
    return [anchorPoint, make(steps)];
  }
  return [anchorPoint, ...Array.from({ length: steps }, (_, k) => make(k + 1))];
}

/** The x range a chart needs to show its rows and a projection: pass it as the root's `xDomain`. */
export function projectionXDomain(
  sourceData: ChartDatum[],
  projection: ProjectionPoint[],
  xDataKey = "date",
): [ChartXValue, ChartXValue] | undefined {
  const values = [
    ...sourceData.map((r) => r[xDataKey] as ChartXValue),
    ...projection.map((p) => p.date),
  ];
  const numbers = values.map(xValueToNumber).filter(Number.isFinite);
  if (numbers.length === 0) {
    return;
  }
  const lo = Math.min(...numbers);
  const hi = Math.max(...numbers);
  const isDate = values.some((v) => v instanceof Date);
  return isDate ? [new Date(lo), new Date(hi)] : [lo, hi];
}

/**
 * @description A dashed continuation of a series from its last value, by a linear fit or a target, with an optional band.
 * @whenToUse A forecast or a target path that must read as an estimate, not as data.
 */
export interface ChartProjectionLineProps {
  /** Role of the area. Defaults to the end role. */
  areaColor?: ChartColor;
  /** Fade the area out over its bottom N % (0–100). Defaults to 100 for gradient, else 0. */
  areaFadeBottom?: number;
  /** Fill under the projection, down to the baseline. Defaults to `none`. */
  areaFill?: "none" | "solid" | "gradient" | "pattern";
  /** Defaults to 0.12 (solid), 0.3 (gradient) or 0.5 (pattern). */
  areaOpacity?: number;
  /** Pattern for `areaFill="pattern"`. Defaults to `diagonal-up`. */
  areaPattern?: ChartPatternPreset;
  /** Defaults to 1.5. */
  areaPatternScale?: number;
  /** Pattern only: opacity of a gradient wash under the pattern. Defaults to 0. */
  areaPatternTint?: number;
  className?: string;
  /** Straight segments or horizontal-tangent S-curves. Defaults to `linear`. */
  curveKind?: "linear" | "bezier";
  /** Anchor and horizon points, usually from `buildProjectionPath`. */
  data: ProjectionPoint[];
  /** Role of the end label. Defaults to the end role. */
  endLabelColor?: ChartColor;
  /** Role of the horizon dot; `none` draws a ring on the plot surface. Defaults to the end role. */
  endMarkerFill?: ChartColor | "none";
  /** Horizon dot radius. Defaults to 5. */
  endpointRadius?: number;
  /** Formats the end label. Defaults to the chart's value format. */
  formatEndLabel?: (value: number) => string;
  /** End role of the gradient. Defaults to `chart-5`. */
  gradientEnd?: ChartColor;
  /** Start role of the gradient. Defaults to `stroke`. */
  gradientStart?: ChartColor;
  /** Role of the guides. Defaults to `comparison`. */
  guideStroke?: ChartColor;
  /** Defaults to 0.35. */
  guideStrokeOpacity?: number;
  /** Write the projected value above the horizon dot. Defaults to false. */
  showEndLabel?: boolean;
  /** Dot at the horizon. Defaults to true. */
  showEndMarker?: boolean;
  /** Dashed verticals at the hand-off and the goal crossing. Defaults to false. */
  showGuides?: boolean;
  /** Ring on the goal crossing. Defaults to true. */
  showTargetMarker?: boolean;
  /** Role of the line. Defaults to `chart-3`. */
  stroke?: ChartColor;
  /** Defaults to `"6 4"`; `"none"` draws a solid line. */
  strokeDasharray?: string;
  /** Defaults to 1. */
  strokeOpacity?: number;
  /** Defaults to `solid`. */
  strokeStyle?: "solid" | "gradient";
  /** Defaults to 2. */
  strokeWidth?: number;
  /** Goal value: a dashed line, and a ring where the projection crosses it. */
  target?: number;
  /** Defaults to `"4 4"`. */
  targetDasharray?: string;
  /** Role of the goal line. Defaults to `comparison`. */
  targetStroke?: ChartColor;
  /** Defaults to 0.6. */
  targetStrokeOpacity?: number;
  /** Value axis. Defaults to `left`. */
  yAxisId?: string;
}

const AREA_OPACITY = {
  gradient: 0.3,
  none: 0,
  pattern: 0.5,
  solid: 0.12,
} as const;

function ChartProjectionLineImpl({
  data,
  yAxisId = "left",
  stroke = "chart-3",
  strokeStyle = "solid",
  gradientStart,
  gradientEnd = "chart-5",
  strokeWidth = 2,
  curveKind = "linear",
  strokeDasharray = "6 4",
  strokeOpacity = 1,
  showEndMarker = true,
  endpointRadius = 5,
  endMarkerFill,
  showEndLabel = false,
  formatEndLabel,
  endLabelColor,
  areaFill = "none",
  areaColor,
  areaOpacity,
  areaFadeBottom,
  areaPattern = "diagonal-up",
  areaPatternScale = 1.5,
  areaPatternTint = 0,
  target,
  targetStroke = "comparison",
  targetDasharray = "4 4",
  targetStrokeOpacity = 0.6,
  showTargetMarker = true,
  showGuides = false,
  guideStroke = "comparison",
  guideStrokeOpacity = 0.35,
  className,
}: ChartProjectionLineProps) {
  const chart = useChart();
  const id = useChartId("projection");
  if (chart.orientation !== "vertical") {
    return null;
  }
  const scale = chart.valueScale(yAxisId);
  const pts = data
    .map((p) => ({
      value: p.value,
      x: categoryPixelOf(chart, p.date),
      y: scale(p.value),
    }))
    .filter((p) => Number.isFinite(p.x) && Number.isFinite(p.y));
  if (pts.length < 2) {
    return null;
  }

  const endRole: ChartColor = strokeStyle === "gradient" ? gradientEnd : stroke;
  const segments = pts.slice(1).map((p, i) => {
    const a = pts[i];
    if (curveKind === "bezier") {
      const mid = (p.x - a.x) / 2;
      return `C${a.x + mid},${a.y} ${p.x - mid},${p.y} ${p.x},${p.y}`;
    }
    return `L${p.x},${p.y}`;
  });
  const d = `M${pts[0].x},${pts[0].y} ${segments.join(" ")}`;
  const [first] = pts;
  const last = pts.at(-1) ?? first;
  const [lo, hi] = scale.domain();
  const baseline = scale(Math.max(lo, Math.min(0, hi)));
  const areaD = `${d} L${last.x},${baseline} L${first.x},${baseline} Z`;
  const resolvedAreaOpacity = areaOpacity ?? AREA_OPACITY[areaFill];
  const fadeBottom =
    Math.min(
      100,
      Math.max(0, areaFadeBottom ?? (areaFill === "gradient" ? 100 : 0)),
    ) / 100;
  const areaRole = areaColor ?? endRole;
  const top = Math.min(...pts.map((p) => p.y));
  const linePaint =
    strokeStyle === "gradient" ? `url(#${id}-stroke)` : chartColorVar(stroke);

  // Goal crossing: the first segment whose values straddle the target (linear between points).
  let crossing: { x: number; y: number } | null = null;
  if (target !== undefined) {
    for (let i = 1; i < pts.length && !crossing; i += 1) {
      const a = pts[i - 1];
      const b = pts[i];
      if ((a.value - target) * (b.value - target) <= 0 && a.value !== b.value) {
        const t = (target - a.value) / (b.value - a.value);
        crossing = { x: a.x + (b.x - a.x) * t, y: scale(target) };
      }
    }
  }
  const targetY = target === undefined ? Number.NaN : scale(target);
  const label = formatEndLabel
    ? formatEndLabel(last.value)
    : chart.format.value(last.value);
  const markerFill =
    endMarkerFill === "none"
      ? CHART_CHROME.surface
      : chartColorVar(endMarkerFill ?? endRole);

  return (
    <g
      data-slot="chart-projection-line"
      className={className}
      pointerEvents="none"
      clipPath={`url(#${chart.plotClipId})`}
    >
      <defs>
        {strokeStyle === "gradient" && (
          <linearGradient
            id={`${id}-stroke`}
            gradientUnits="userSpaceOnUse"
            x1={first.x}
            x2={last.x}
            y1={0}
            y2={0}
          >
            <stop
              offset="0"
              stopColor={chartColorVar(gradientStart ?? stroke)}
            />
            <stop offset="1" stopColor={chartColorVar(gradientEnd)} />
          </linearGradient>
        )}
        {(areaFill === "gradient" ||
          (areaFill === "pattern" && areaPatternTint > 0)) && (
          <linearGradient
            id={`${id}-area`}
            gradientUnits="userSpaceOnUse"
            x1={0}
            x2={0}
            y1={top}
            y2={baseline}
          >
            <stop
              offset="0"
              stopColor={chartColorVar(areaRole)}
              stopOpacity={
                areaFill === "gradient" ? resolvedAreaOpacity : areaPatternTint
              }
            />
            <stop
              offset="1"
              stopColor={chartColorVar(areaRole)}
              stopOpacity={0}
            />
          </linearGradient>
        )}
        {areaFill === "pattern" && (
          <ChartPattern
            id={`${id}-pattern`}
            preset={areaPattern}
            color={areaRole}
            scale={areaPatternScale}
            opacity={resolvedAreaOpacity}
          />
        )}
        {areaFill !== "none" && fadeBottom > 0 && (
          <FadeMask
            id={`${id}-fade`}
            x={first.x - 1}
            y={top}
            width={last.x - first.x + 2}
            height={Math.max(1, baseline - top)}
            direction="vertical"
            fade={{ end: fadeBottom, start: 0 }}
          />
        )}
      </defs>
      {areaFill !== "none" && (
        <g mask={fadeBottom > 0 ? `url(#${id}-fade)` : undefined}>
          {areaFill === "solid" && (
            <path
              data-mark="projection-area"
              d={areaD}
              fill={chartColorVar(areaRole)}
              fillOpacity={resolvedAreaOpacity}
            />
          )}
          {areaFill === "gradient" && (
            <path
              data-mark="projection-area"
              d={areaD}
              fill={`url(#${id}-area)`}
            />
          )}
          {areaFill === "pattern" && (
            <>
              {areaPatternTint > 0 && (
                <path d={areaD} fill={`url(#${id}-area)`} />
              )}
              <path
                data-mark="projection-area"
                d={areaD}
                fill={chartPatternFill(`${id}-pattern`)}
              />
            </>
          )}
        </g>
      )}
      {target !== undefined && Number.isFinite(targetY) && (
        <line
          data-mark="projection-target"
          x1={0}
          x2={chart.innerWidth}
          y1={targetY}
          y2={targetY}
          stroke={chartColorVar(targetStroke)}
          strokeOpacity={targetStrokeOpacity}
          strokeDasharray={targetDasharray}
        />
      )}
      {showGuides
        ? [first, crossing]
            .filter((p): p is { x: number; y: number } => p !== null)
            .map((p, i) => (
              <line
                // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no identity of their own.
                key={i}
                data-mark="projection-guide"
                x1={p.x}
                x2={p.x}
                y1={p.y}
                y2={chart.innerHeight}
                stroke={chartColorVar(guideStroke)}
                strokeOpacity={guideStrokeOpacity}
                strokeDasharray="4 4"
              />
            ))
        : null}
      <path
        data-mark="projection-line"
        d={d}
        fill="none"
        stroke={linePaint}
        strokeWidth={strokeWidth}
        strokeOpacity={strokeOpacity}
        strokeDasharray={
          strokeDasharray === "none" ? undefined : strokeDasharray
        }
        strokeLinecap="round"
      />
      {crossing && showTargetMarker ? (
        <g data-mark="projection-target-marker">
          <circle
            cx={crossing.x}
            cy={crossing.y}
            r={endpointRadius * 2}
            fill={chartColorVar(endRole)}
            opacity={0.16}
          />
          <circle
            cx={crossing.x}
            cy={crossing.y}
            r={endpointRadius}
            fill={CHART_CHROME.surface}
            stroke={chartColorVar(endRole)}
            strokeWidth={2}
          />
        </g>
      ) : null}
      {showEndMarker ? (
        <circle
          data-mark="projection-end"
          cx={last.x}
          cy={last.y}
          r={endpointRadius}
          fill={markerFill}
          stroke={chartColorVar(endRole)}
          strokeWidth={endMarkerFill === "none" ? 2 : 0}
        />
      ) : null}
      {showEndLabel ? (
        <text
          data-mark="projection-end-label"
          x={last.x}
          y={last.y - endpointRadius - 6}
          textAnchor="end"
          fill={chartColorVar(endLabelColor ?? endRole)}
          className="font-medium font-sans text-xs tabular-nums"
        >
          {label}
        </text>
      ) : null}
    </g>
  );
}

/**
 * A forecast segment from the last row into the future: dashed or gradient stroke, an optional area, a goal line and
 * a horizon dot. Build its points with `buildProjectionPath` and give the root an `xDomain` that reaches the horizon
 * (`projectionXDomain`).
 */
export const ChartProjectionLine = withChartRole(ChartProjectionLineImpl, {});
