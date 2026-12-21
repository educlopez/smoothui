"use client";

import {
  CHART_CHROME,
  type ChartColor,
  chartColorAlpha,
  chartColorVar,
  useChartId,
} from "@repo/smoothui/components/chart";
import {
  hoverTransition,
  type PolarDitherOptions,
  PolarDitherPattern,
  resolvePolarDither,
} from "@repo/smoothui/components/polar-chart";
import { motion as m, useReducedMotion } from "motion/react";
import { useRadar } from "./radar-context";

export interface RadarAreaProps {
  className?: string;
  /** Role of the series. Defaults to the datum's `color`, else the palette position. */
  color?: ChartColor;
  /** Fill the polygon with ordered-dither cells over a faint tint. The ramp runs from the centre to the outer level
   * (`radial`, default: sparse at the centre, dense at high scores) or around the chart (`angular`). Wins over
   * `fill`; the outline keeps the role. */
  dither?: boolean | PolarDitherOptions;
  /** Paint of the polygon instead of its translucent role, such as `url(#id)` of a `ChartDitherPattern` or
   * `PatternPreset`. The outline keeps the role. */
  fill?: string;
  /** Position of the series in the chart's data. */
  index: number;
  /** A soft blurred copy under the polygon while it is active. Defaults to false. */
  showGlow?: boolean;
  /** A dot on every vertex. Defaults to true. */
  showPoints?: boolean;
}

/** One series of a RadarChart: a filled polygon with a vertex per metric. */
export function RadarArea({
  index,
  color,
  dither,
  fill,
  showPoints = true,
  showGlow = false,
  className,
}: RadarAreaProps) {
  const radar = useRadar();
  const reducedMotion = useReducedMotion() === true;
  const id = useChartId("radar-area");
  const datum = radar.data[index];
  if (!datum) {
    return null;
  }
  const role = color ?? radar.colorFor(index);
  const paint = chartColorVar(role, index);
  const points = radar.metrics.map((metric) => ({
    key: metric.key,
    ...radar.getPointPosition(index, metric.key),
  }));
  const polygon = points.map((p) => `${p.x},${p.y}`).join(" ");
  const isActive = radar.hoveredIndex === index;
  const dimmed = radar.hoveredIndex !== null && !isActive;
  const ditherOptions = resolvePolarDither(dither, {
    from: 0.1,
    kind: "radial",
    to: 0.9,
  });
  let areaFill = fill ?? chartColorAlpha(role, isActive ? 0.32 : 0.18, index);
  if (ditherOptions) {
    areaFill = `url(#${id}-dither)`;
  }
  return (
    <m.g
      data-slot="chart-radar-area"
      data-series={datum.label}
      className={className}
      initial={false}
      animate={{ opacity: dimmed ? 0.3 : 1 }}
      transition={hoverTransition(radar.motion, reducedMotion)}
    >
      {showGlow || ditherOptions ? (
        <defs>
          {ditherOptions ? (
            <PolarDitherPattern
              arc={{
                endAngle: Math.PI * 2,
                innerRadius: 0,
                outerRadius: radar.radius,
                startAngle: 0,
              }}
              color={role}
              id={`${id}-dither`}
              index={index}
              options={ditherOptions}
            />
          ) : null}
          {showGlow ? (
            <filter
              id={`${id}-glow`}
              x="-50%"
              y="-50%"
              width="200%"
              height="200%"
            >
              <feGaussianBlur stdDeviation={6} />
            </filter>
          ) : null}
        </defs>
      ) : null}
      {showGlow && isActive ? (
        <polygon
          points={polygon}
          fill={paint}
          opacity={0.4}
          filter={`url(#${id}-glow)`}
        />
      ) : null}
      <polygon
        data-mark="radar-area"
        points={polygon}
        fill={areaFill}
        stroke={paint}
        strokeWidth={2}
        strokeLinejoin="round"
        onPointerEnter={
          radar.interactive ? () => radar.setHoveredIndex(index) : undefined
        }
      />
      {showPoints
        ? points.map((p, i) => (
            <circle
              key={p.key}
              data-mark="radar-point"
              data-metric={p.key}
              cx={p.x}
              cy={p.y}
              r={
                radar.activeMetric === i &&
                (isActive || radar.hoveredIndex === null)
                  ? 5
                  : 3.5
              }
              fill={CHART_CHROME.surface}
              stroke={paint}
              strokeWidth={2}
              style={{
                ...(radar.interactive ? { cursor: "pointer" } : undefined),
              }}
              onPointerEnter={
                radar.interactive
                  ? () => radar.setHoveredIndex(index)
                  : undefined
              }
              onClick={
                radar.interactive
                  ? () => radar.clickPoint(index, p.key)
                  : undefined
              }
            />
          ))
        : null}
    </m.g>
  );
}
