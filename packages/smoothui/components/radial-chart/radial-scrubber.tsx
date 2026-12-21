"use client";

import {
  type ChartColor,
  chartColorVar,
} from "@repo/smoothui/components/chart";
import { polarToCartesian } from "@repo/smoothui/components/polar-chart";
import { motion, useReducedMotion, useTransform } from "motion/react";
import * as React from "react";
import {
  type RadialSpringOptions,
  useRadialChart,
  withRadialPart,
} from "./radial-context";

export interface RadialScrubberProps {
  className?: string;
  /** Role of the line and dot. Defaults to `foreground`. */
  color?: ChartColor;
  /** `dashed` only: the dash pattern. Defaults to `"4 4"`. */
  dashArray?: string;
  /** End dot radius in pixels. Defaults to a size that scales with the chart. */
  dotRadius?: number;
  /** Line opacity. Defaults to 0.7. */
  lineOpacity?: number;
  /** Resting position. Defaults to `now` when the chart tracks now, else `hidden`. */
  rest?: "now" | "hidden";
  /** End dot. Defaults to true for solid and dashed, false for gradient. */
  showDot?: boolean;
  /** Spring toward the hovered bin; dots locked to the crosshair follow it. Defaults to `{ stiffness: 420, damping: 42 }`. */
  spring?: RadialSpringOptions;
  /** Line width in pixels. Defaults to 1.5. */
  strokeWidth?: number;
  /** `solid` or `dashed` with an end dot, or `gradient`: transparent at the centre, full at the rim. Defaults to `solid`. */
  variant?: "solid" | "dashed" | "gradient";
}

function RadialScrubberImpl({
  variant = "solid",
  dashArray = "4 4",
  showDot,
  color = "foreground",
  lineOpacity = 0.7,
  strokeWidth = 1.5,
  dotRadius,
  rest,
  spring,
  className,
}: RadialScrubberProps) {
  const chart = useRadialChart();
  const { setCrosshairSpring } = chart;
  const stiffness = spring?.stiffness;
  const damping = spring?.damping;
  const mass = spring?.mass;
  // Under reduced motion the crosshair snaps, so a custom spring has nothing to shape.
  const reducedMotion = useReducedMotion() === true;
  React.useEffect(() => {
    if (reducedMotion) {
      return;
    }
    if (
      stiffness !== undefined ||
      damping !== undefined ||
      mass !== undefined
    ) {
      setCrosshairSpring({
        damping: damping ?? 42,
        mass,
        stiffness: stiffness ?? 420,
      });
    }
  }, [setCrosshairSpring, stiffness, damping, mass, reducedMotion]);

  const from = chart.centerRadius;
  // The needle stops at the ring's outer edge, never past it.
  const to =
    Math.min(chart.layout.scrubberOuter, chart.layout.bandOuter) * chart.radius;
  const angle = chart.crosshairAngle;
  const x1 = useTransform(angle, (a) => polarToCartesian(a, from).x);
  const y1 = useTransform(angle, (a) => polarToCartesian(a, from).y);
  const x2 = useTransform(angle, (a) => polarToCartesian(a, to).x);
  const y2 = useTransform(angle, (a) => polarToCartesian(a, to).y);

  const resting = rest ?? (chart.trackNow ? "now" : "hidden");
  const visible =
    chart.hoveredIndex !== null ||
    (resting === "now" && chart.nowIndex !== null);
  if (chart.orientation === "angular" || chart.binCount === 0 || !visible) {
    return null;
  }

  const paint = chartColorVar(color);
  const dot = showDot ?? variant !== "gradient";
  const r = dotRadius ?? Math.min(4.5, Math.max(2.5, chart.radius * 0.012));
  const gradientId = `${chart.chartId}-scrubber`;

  return (
    <g
      data-slot="radial-scrubber"
      data-mark="scrubber"
      className={className}
      pointerEvents="none"
    >
      {variant === "gradient" && (
        <defs>
          <motion.linearGradient
            id={gradientId}
            gradientUnits="userSpaceOnUse"
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
          >
            <stop offset="0" stopColor={paint} stopOpacity={0} />
            <stop offset="1" stopColor={paint} stopOpacity={1} />
          </motion.linearGradient>
        </defs>
      )}
      <motion.line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={variant === "gradient" ? `url(#${gradientId})` : paint}
        strokeOpacity={lineOpacity}
        strokeWidth={strokeWidth}
        strokeDasharray={variant === "dashed" ? dashArray : undefined}
        strokeLinecap={variant === "dashed" ? "butt" : "round"}
      />
      {dot ? <motion.circle cx={x2} cy={y2} r={r} fill={paint} /> : null}
    </g>
  );
}

/** The crosshair of a RadialChart: a line from the centre springing to the hovered bin, resting on now. */
export const RadialScrubber = withRadialPart(RadialScrubberImpl, "svg");
