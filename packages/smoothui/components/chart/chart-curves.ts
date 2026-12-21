import {
  type CurveFactory,
  curveBasis,
  curveCardinal,
  curveCatmullRom,
  curveLinear,
  curveMonotoneX,
  curveMonotoneY,
  curveNatural,
  curveStep,
  curveStepAfter,
  curveStepBefore,
} from "d3-shape";

/** Curve names a series accepts; a d3 `CurveFactory` is accepted too. */
export type ChartCurveName =
  | "linear"
  | "monotone"
  | "monotoneY"
  | "natural"
  | "basis"
  | "cardinal"
  | "catmullRom"
  | "step"
  | "stepBefore"
  | "stepAfter";

export type ChartCurve = ChartCurveName | CurveFactory;

const CURVES: Record<ChartCurveName, CurveFactory> = {
  basis: curveBasis,
  cardinal: curveCardinal,
  catmullRom: curveCatmullRom,
  linear: curveLinear,
  monotone: curveMonotoneX,
  monotoneY: curveMonotoneY,
  natural: curveNatural,
  step: curveStep,
  stepAfter: curveStepAfter,
  stepBefore: curveStepBefore,
};

/** The d3 curve for a name or factory; `monotone` by default. */
export function resolveCurve(curve: ChartCurve | undefined): CurveFactory {
  if (!curve) {
    return curveMonotoneX;
  }
  if (typeof curve === "function") {
    return curve;
  }
  return CURVES[curve] ?? curveMonotoneX;
}
