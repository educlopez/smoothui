"use client";

import { polarToCartesian } from "@repo/smoothui/components/polar-chart";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import * as React from "react";
import { type RadialSpringOptions, useRadialChart } from "./radial-context";
import { radialValueAtAngle } from "./radial-path";

export type RadialMarkerMotion = "crosshair" | "spring" | "none";

/**
 * A dot on the hovered bin that rides a line or an area edge: locked to the crosshair angle, on its own spring, or
 * snapped to the bin. Hidden at rest and over gaps.
 */
export function RadialRidingDot({
  dataKey,
  scale,
  markerMotion = "crosshair",
  spring = { damping: 24, stiffness: 240 },
  radius,
  fill,
  stroke,
}: {
  dataKey: string;
  scale: (value: number) => number;
  markerMotion?: RadialMarkerMotion;
  spring?: RadialSpringOptions;
  radius: number;
  fill: string;
  stroke: string;
}) {
  const chart = useRadialChart();
  const hovered = chart.hoveredIndex;
  const binAngle = hovered === null ? null : chart.binAngle(hovered);
  const reducedMotion = useReducedMotion() === true;
  const snap = markerMotion === "none" || chart.motion.reduced || reducedMotion;
  const own = useMotionValue(binAngle ?? chart.startAngle);
  React.useEffect(() => {
    if (binAngle === null) {
      return;
    }
    if (snap || markerMotion !== "spring") {
      own.set(binAngle);
      return;
    }
    const current = own.get();
    const target = chart.fullCircle
      ? binAngle + 360 * Math.round((current - binAngle) / 360)
      : binAngle;
    const controls = animate(own, target, { type: "spring", ...spring });
    return () => controls.stop();
  }, [binAngle, snap, markerMotion, own, chart.fullCircle, spring]);
  const source =
    markerMotion === "crosshair" && !snap ? chart.crosshairAngle : own;
  const point = (angle: number) => {
    const v = radialValueAtAngle(chart, dataKey, angle);
    return v === null ? null : polarToCartesian(angle, scale(v));
  };
  const cx = useTransform(source, (a) => point(a)?.x ?? 0);
  const cy = useTransform(source, (a) => point(a)?.y ?? 0);
  const visible = useTransform(source, (a) => (point(a) ? 1 : 0));
  if (hovered === null) {
    return null;
  }
  return (
    <motion.circle
      data-mark="active-dot"
      cx={cx}
      cy={cy}
      r={radius}
      fill={fill}
      stroke={stroke}
      strokeWidth={2}
      style={{ opacity: visible }}
    />
  );
}
