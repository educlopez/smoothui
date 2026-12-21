import {
  normalizeAngleFrom,
  radialNumberAt,
} from "@repo/smoothui/components/polar-chart";
import {
  type CurveFactory,
  curveBasis,
  curveBasisClosed,
  curveCatmullRom,
  curveCatmullRomClosed,
  curveLinear,
  curveLinearClosed,
} from "d3-shape";
import type { RadialChartContextValue } from "./radial-context";

export type RadialCurveName = "catmullRom" | "basis" | "linear";

/** The open or closed d3 curve for a name; a factory passes through unchanged. */
export function radialCurve(
  curve: RadialCurveName | CurveFactory | undefined,
  closed: boolean,
): CurveFactory {
  if (typeof curve === "function") {
    return curve;
  }
  if (curve === "basis") {
    return closed ? curveBasisClosed : curveBasis;
  }
  if (curve === "linear") {
    return closed ? curveLinearClosed : curveLinear;
  }
  return closed ? curveCatmullRomClosed : curveCatmullRom;
}

/** True when every bin of a full circle has a value, so a line can close its loop. */
export function everyBinHasValue(
  chart: RadialChartContextValue,
  key: string,
): boolean {
  return (
    chart.fullCircle &&
    chart.data.length > 2 &&
    chart.data.every((row) => radialNumberAt(row, key) !== null)
  );
}

/**
 * Value of `key` at a fractional angle, linear between the two neighbouring bin centres; null over gaps or outside
 * the data.
 */
export function radialValueAtAngle(
  chart: RadialChartContextValue,
  key: string,
  angle: number,
): number | null {
  const n = chart.binCount;
  if (n === 0) {
    return null;
  }
  const step = (chart.endAngle - chart.startAngle) / n;
  if (step === 0) {
    return null;
  }
  const base = chart.fullCircle
    ? normalizeAngleFrom(angle, chart.startAngle)
    : angle;
  const f = (base - chart.startAngle) / step - 0.5;
  let i0 = Math.floor(f);
  let i1 = i0 + 1;
  const t = f - i0;
  if (chart.fullCircle) {
    i0 = ((i0 % n) + n) % n;
    i1 = ((i1 % n) + n) % n;
  } else {
    if (f < 0) {
      return radialNumberAt(chart.data[0], key);
    }
    if (f > n - 1) {
      return radialNumberAt(chart.data[n - 1], key);
    }
  }
  const v0 = radialNumberAt(chart.data[i0], key);
  const v1 = radialNumberAt(chart.data[i1], key);
  if (v0 === null && v1 === null) {
    return null;
  }
  if (v0 === null) {
    return t > 0.5 ? v1 : null;
  }
  if (v1 === null) {
    return t < 0.5 ? v0 : null;
  }
  return v0 + (v1 - v0) * t;
}
