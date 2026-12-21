import { type CurveFactory, area as d3Area, line as d3Line } from "d3-shape";

/** Fade of a series at the plot's left and right edges, as a percentage of the plot width. */
export type ChartFadeEdges =
  | boolean
  | "left"
  | "right"
  | { left?: number; right?: number };

const DEFAULT_FADE = 15;

/** Left and right fade sizes (0–50 % of the plot width) for a `fadeEdges` value. */
export function resolveFadeEdges(fade: ChartFadeEdges | undefined): {
  left: number;
  right: number;
} {
  if (!fade) {
    return { left: 0, right: 0 };
  }
  if (fade === true) {
    return { left: DEFAULT_FADE, right: DEFAULT_FADE };
  }
  if (fade === "left") {
    return { left: DEFAULT_FADE, right: 0 };
  }
  if (fade === "right") {
    return { left: 0, right: DEFAULT_FADE };
  }
  const clamp = (n: number | undefined) => Math.min(50, Math.max(0, n ?? 0));
  return { left: clamp(fade.left), right: clamp(fade.right) };
}

export interface SeriesPoint {
  /** False where the row has no value. */
  defined: boolean;
  x: number;
  y: number;
  /** Lower edge, for areas and stacks. */
  y0: number;
}

/** A line path over points; gaps where a point is undefined unless `connectNulls`. */
export function linePath(
  points: SeriesPoint[],
  curve: CurveFactory,
  connectNulls: boolean,
): string {
  const usable = connectNulls ? points.filter((p) => p.defined) : points;
  return (
    d3Line<SeriesPoint>()
      .defined((p) => p.defined && Number.isFinite(p.x) && Number.isFinite(p.y))
      .x((p) => p.x)
      .y((p) => p.y)
      .curve(curve)(usable) ?? ""
  );
}

/** An area path between each point's `y0` and `y`. */
export function areaPath(
  points: SeriesPoint[],
  curve: CurveFactory,
  connectNulls: boolean,
): string {
  const usable = connectNulls ? points.filter((p) => p.defined) : points;
  return (
    d3Area<SeriesPoint>()
      .defined((p) => p.defined && Number.isFinite(p.x) && Number.isFinite(p.y))
      .x((p) => p.x)
      .y0((p) => p.y0)
      .y1((p) => p.y)
      .curve(curve)(usable) ?? ""
  );
}

/**
 * The span along x around the active point, from its left neighbour to its right one, or null when there is nothing
 * to highlight. Roots clip a thicker copy of their own path to it, so the highlight sits exactly on the line instead of
 * re-fitting the curve through three points.
 */
export function highlightWindow(
  points: SeriesPoint[],
  active: number | null,
): { x: number; width: number } | null {
  if (active === null || points.length < 2 || !points[active]?.defined) {
    return null;
  }
  const from = points[Math.max(0, active - 1)];
  const to = points[Math.min(points.length - 1, active + 1)];
  if (!(from && to && Number.isFinite(from.x) && Number.isFinite(to.x))) {
    return null;
  }
  const x = Math.min(from.x, to.x);
  return { width: Math.abs(to.x - from.x), x };
}
