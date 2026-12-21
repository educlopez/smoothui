"use client";

import {
  CHART_CHROME,
  type ChartColor,
  chartColorVar,
  useInView,
} from "@repo/smoothui/components/chart";
import {
  createRadialScale,
  DEG,
  type PolarDitherOptions,
  PolarDitherPattern,
  polarToCartesian,
  radialNumberAt,
  radialWedgePath,
  resolvePolarDither,
} from "@repo/smoothui/components/polar-chart";
import { areaRadial, type CurveFactory, lineRadial } from "d3-shape";
import { motion, useReducedMotion } from "motion/react";
import * as React from "react";
import { EASE_OUT } from "../../lib/animation";
import {
  type RadialSpringOptions,
  seriesOpacity,
  useRadialChart,
  withRadialPart,
} from "./radial-context";
import { RADIAL_DITHER_DEFAULTS } from "./radial-dither";
import { type RadialMarkerMotion, RadialRidingDot } from "./radial-marker";
import {
  everyBinHasValue,
  type RadialCurveName,
  radialCurve,
} from "./radial-path";

/** How long the now-marker pulse plays before it settles, in milliseconds. */
const PULSE_LIMIT_MS = 5000;

/** True once `active` has stayed on for `PULSE_LIMIT_MS`; resets when it turns off. */
function usePulseExpired(active: boolean): boolean {
  const [expired, setExpired] = React.useState(false);
  React.useEffect(() => {
    setExpired(false);
    if (!active) {
      return;
    }
    const id = window.setTimeout(() => setExpired(true), PULSE_LIMIT_MS);
    return () => window.clearTimeout(id);
  }, [active]);
  return expired;
}

/** Paint of the area under a line: the dither, a given paint, the gradient, or none. */
function lineAreaFill(
  dithered: boolean,
  fill: boolean | string,
  fillId: string,
): string | undefined {
  if (dithered) {
    return `url(#${fillId}-dither)`;
  }
  if (typeof fill === "string") {
    return fill;
  }
  return fill ? `url(#${fillId})` : undefined;
}

export interface RadialLineProps {
  className?: string;
  /** Join the last bin back to the first. Defaults to true when every bin of a full circle has a value. */
  closed?: boolean;
  /** Curve name or d3 curve. Defaults to `catmullRom` (closed when the loop closes). */
  curve?: RadialCurveName | CurveFactory;
  /** `true` for dashes with 3× gaps, or any `stroke-dasharray`. */
  dash?: boolean | string;
  /** Datum key plotted by this line. A chart series key inherits its colour and dims with the legend. */
  dataKey: string;
  /** Fill the area between the band base and the line with ordered-dither cells over a faint tint, sized from the
   * chart's band: dense at the line, thinning toward the centre. Wins over `fill`. */
  dither?: boolean | PolarDitherOptions;
  /** Delay before the clockwise draw starts, in seconds. Defaults to 0. */
  enterDelay?: number;
  /** Opacity while another series is hovered in the legend. Defaults to 0.2. */
  fadedOpacity?: number;
  /** Fill the area between the band base and the line. `true` draws a gradient in the line's role, rising from the
   * base; a string paints it instead, such as `url(#id)` of a `ChartDitherPattern` or `PatternPreset`. Defaults to
   * false. */
  fill?: boolean | string;
  /** Opacity of the `true` gradient at the line. Defaults to 0.28. */
  fillOpacity?: number;
  /** Marker locked to the crosshair, on its own spring, or snapped. Defaults to `crosshair`. */
  markerMotion?: RadialMarkerMotion;
  /** Marker radius in pixels. Defaults to a size that scales with the chart. */
  markerRadius?: number;
  /** Spring of `markerMotion="spring"`. Defaults to `{ stiffness: 240, damping: 24 }`. */
  markerSpring?: RadialSpringOptions;
  /** Value mapped to the band top. Defaults to the chart scale, else the largest value. */
  maxValue?: number;
  /** Soft pulse around the now marker. Defaults to false; never under reduced motion or off screen. */
  pulse?: boolean;
  /** Marker on the hovered bin, riding the line. Defaults to true. */
  showMarkers?: boolean;
  /** Marker at the line's last value. Defaults to true for open lines. */
  showNowMarker?: boolean;
  /** Role of the stroke. Defaults to the series colour, else `foreground`. */
  stroke?: ChartColor;
  /** Stroke opacity. Defaults to the series opacity, else 1. */
  strokeOpacity?: number;
  /** Stroke width in pixels. Defaults to 2. */
  strokeWidth?: number;
}

function RadialLineImpl({
  dataKey,
  stroke,
  strokeWidth = 2,
  strokeOpacity,
  dash,
  curve,
  closed: closedProp,
  maxValue,
  showMarkers = true,
  markerMotion = "crosshair",
  markerSpring,
  showNowMarker,
  pulse = false,
  markerRadius,
  fadedOpacity = 0.2,
  enterDelay = 0,
  fill = false,
  fillOpacity = 0.28,
  dither,
  className,
}: RadialLineProps) {
  const chart = useRadialChart();
  const groupRef = React.useRef<SVGGElement>(null);
  const series = chart.series.find((s) => s.dataKey === dataKey);
  let paint: string = CHART_CHROME.foreground;
  if (stroke) {
    paint = chartColorVar(stroke);
  } else if (series) {
    paint = chartColorVar(series.color, series.index);
  }
  const opacity = strokeOpacity ?? series?.opacity ?? 1;
  const fallbackMax = Math.max(chart.valueMax([dataKey]), 1e-9);
  const scale = React.useMemo(() => {
    if (maxValue !== undefined) {
      return createRadialScale({
        innerRadius: chart.innerRadius,
        maxValue,
        minValue: chart.minValue,
        outerRadius: chart.outerRadius,
      });
    }
    return (v: number) => chart.valueScale(v, fallbackMax);
  }, [maxValue, chart, fallbackMax]);
  const closed = closedProp ?? everyBinHasValue(chart, dataKey);
  const values = chart.data.map((row) => radialNumberAt(row, dataKey));
  const generator = lineRadial<number | null>()
    .defined((v) => v !== null)
    .angle((_, i) => chart.binAngle(i) * DEG)
    .radius((v) => scale(v ?? 0))
    .curve(radialCurve(curve, closed));
  const d = generator(values) ?? "";
  const role: ChartColor = stroke ?? series?.color ?? "foreground";
  const roleIndex = series?.index ?? 0;
  const ditherOptions = resolvePolarDither(dither, RADIAL_DITHER_DEFAULTS);
  const keyId = dataKey.replace(/[^a-zA-Z0-9_-]/g, "");
  const fillId = `${chart.chartId}-line-fill-${keyId}`;
  const areaFill = lineAreaFill(Boolean(ditherOptions), fill, fillId);
  const areaD = areaFill
    ? (areaRadial<number | null>()
        .defined((v) => v !== null)
        .angle((_, i) => chart.binAngle(i) * DEG)
        .innerRadius(chart.innerRadius)
        .outerRadius((v) => scale(v ?? 0))
        .curve(radialCurve(curve, closed))(values) ?? "")
    : "";
  const lastIndex = values.reduce<number>(
    (last, v, i) => (v === null ? last : i),
    -1,
  );
  const nowOn = (showNowMarker ?? !closed) && lastIndex >= 0;
  const r = markerRadius ?? Math.min(5, Math.max(2.5, chart.radius * 0.014));
  const nowPoint = nowOn
    ? polarToCartesian(chart.binAngle(lastIndex), scale(values[lastIndex] ?? 0))
    : null;
  let dashArray: string | undefined;
  if (dash === true) {
    dashArray = `${strokeWidth * 2} ${strokeWidth * 6}`;
  } else if (typeof dash === "string") {
    dashArray = dash;
  }

  // Pulse: opt-in, stops under reduced motion, off screen and after the auto-play limit.
  const inView = useInView(groupRef);
  const reduced = useReducedMotion() === true;
  const pulseWanted =
    pulse && nowOn && !chart.motion.reduced && !reduced && inView;
  const pulseExpired = usePulseExpired(pulseWanted);
  const pulsing = pulseWanted && !pulseExpired;

  // Optional delayed draw: remap the chart's reveal progress. A finished reveal stays at 1: the remap can land a hair
  // below it in floating point (0.06 - 0.02 = 0.0399…), which would hide the now marker for good.
  const total = chart.motion.reveal.duration;
  const local =
    enterDelay > 0 && total > 0 && chart.revealProgress < 1
      ? Math.min(
          1,
          Math.max(
            0,
            (chart.revealProgress * (total + enterDelay) - enterDelay) / total,
          ),
        )
      : chart.revealProgress;
  const clipId = `${chart.chartId}-line-${keyId}`;
  const span = chart.endAngle - chart.startAngle;

  return (
    <g
      ref={groupRef}
      data-slot="radial-line"
      data-series={series ? dataKey : undefined}
      data-comparison={series ? undefined : dataKey}
      className={className}
      opacity={seriesOpacity(
        chart,
        series ? dataKey : "",
        1,
        series ? fadedOpacity : 1,
      )}
    >
      {enterDelay > 0 || areaFill ? (
        <defs>
          {enterDelay > 0 ? (
            <clipPath id={clipId}>
              <path
                d={radialWedgePath(
                  chart.radius * 2,
                  chart.startAngle,
                  chart.startAngle +
                    span * (local >= 1 && chart.fullCircle ? 1 : local),
                )}
              />
            </clipPath>
          ) : null}
          {ditherOptions ? (
            <PolarDitherPattern
              arc={{
                endAngle: chart.endAngle * DEG,
                innerRadius: chart.innerRadius,
                outerRadius: chart.outerRadius,
                startAngle: chart.startAngle * DEG,
              }}
              color={role}
              id={`${fillId}-dither`}
              index={roleIndex}
              options={ditherOptions}
            />
          ) : null}
          {fill === true && !ditherOptions ? (
            <radialGradient
              cx={0}
              cy={0}
              gradientUnits="userSpaceOnUse"
              id={fillId}
              r={chart.outerRadius}
            >
              <stop
                offset={chart.innerRadius / Math.max(chart.outerRadius, 1)}
                stopColor={chartColorVar(role, roleIndex)}
                stopOpacity={fillOpacity * 0.2}
              />
              <stop
                offset={1}
                stopColor={chartColorVar(role, roleIndex)}
                stopOpacity={fillOpacity}
              />
            </radialGradient>
          ) : null}
        </defs>
      ) : null}
      {areaFill && areaD ? (
        <path
          clipPath={`url(#${enterDelay > 0 ? clipId : chart.revealClipId})`}
          d={areaD}
          data-mark="line-area"
          fill={areaFill}
        />
      ) : null}
      <path
        data-mark="line"
        d={d}
        fill="none"
        stroke={paint}
        strokeWidth={strokeWidth}
        strokeOpacity={opacity}
        strokeDasharray={dashArray}
        strokeLinecap="round"
        strokeLinejoin="round"
        clipPath={`url(#${enterDelay > 0 ? clipId : chart.revealClipId})`}
      />
      {nowPoint && local >= 1 && (
        <g data-mark="now-marker">
          {pulsing ? (
            <motion.circle
              cx={nowPoint.x}
              cy={nowPoint.y}
              r={r}
              fill={paint}
              initial={{ opacity: 0.4, scale: 1 }}
              animate={{ opacity: 0, scale: 3 }}
              transition={{
                duration: 1,
                ease: EASE_OUT,
                repeat: Number.POSITIVE_INFINITY,
              }}
              style={{ transformBox: "fill-box", transformOrigin: "center" }}
            />
          ) : null}
          <circle
            cx={nowPoint.x}
            cy={nowPoint.y}
            r={r}
            fill={paint}
            stroke={CHART_CHROME.surface}
            strokeWidth={1.5}
          />
        </g>
      )}
      {showMarkers ? (
        <RadialRidingDot
          dataKey={dataKey}
          scale={scale}
          markerMotion={markerMotion}
          spring={markerSpring}
          radius={r}
          fill={paint}
          stroke={CHART_CHROME.surface}
        />
      ) : null}
    </g>
  );
}

/** A smooth line through the bin centres, drawn clockwise on enter. */
export const RadialLine = withRadialPart(RadialLineImpl, "svg");
