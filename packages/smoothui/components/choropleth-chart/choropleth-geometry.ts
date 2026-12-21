import {
  type ChartColor,
  chartColorVar,
  isChartColor,
} from "@repo/smoothui/components/chart";
import type {
  ExtendedFeature,
  GeoGeometryObjects,
  GeoPath,
  GeoPermissibleObjects,
} from "d3-geo";

/** Properties of a map feature. `name` and `id` are read by default; anything else is yours. */
export type ChoroplethProperties = Record<string, unknown> | null;

/** One region of the map: a GeoJSON Feature (Polygon, MultiPolygon, ...). */
export type ChoroplethFeatureData = ExtendedFeature<
  GeoGeometryObjects | null,
  ChoroplethProperties
>;

/** The map data: a GeoJSON FeatureCollection, as `topojson.feature()` returns it. */
export interface ChoroplethFeatureCollection {
  features: ChoroplethFeatureData[];
  type: "FeatureCollection";
}

/**
 * The colour of a region: a chart role, or a step of a scale built with `sequentialColor(t, base)` or
 * `divergingColor(t)` from the chart colours. Any other CSS colour is refused and falls back to the series role.
 */
export type ChoroplethColor = ChartColor | string;

/** The camera: uniform scale `k` and translation, applied to the projected map. */
export interface ChoroplethCameraTransform {
  k: number;
  x: number;
  y: number;
}

/** Initial camera, in the matrix form zoom libraries use. Only the uniform scale (`scaleX`) and the translation apply. */
export interface ChoroplethTransformMatrix {
  scaleX?: number;
  scaleY?: number;
  skewX?: number;
  skewY?: number;
  translateX?: number;
  translateY?: number;
}

export const IDENTITY_CAMERA: ChoroplethCameraTransform = { k: 1, x: 0, y: 0 };

const SCALE_PREFIX = "color-mix(in oklab, var(--";

/** Resolves a region colour to its CSS value; anything that is not a role or a chart scale step falls back. */
export function resolveChoroplethColor(
  color: ChoroplethColor | null | undefined,
  fallback: ChartColor = "chart-1",
): string {
  if (isChartColor(color)) {
    return chartColorVar(color);
  }
  if (typeof color === "string" && color.startsWith(SCALE_PREFIX)) {
    return color;
  }
  return chartColorVar(fallback);
}

/** Stable key of a feature: `properties.id`, else `feature.id`, else its position. */
export function featureKey(
  feature: ChoroplethFeatureData,
  index: number,
): string {
  const id = feature.properties?.id ?? feature.id;
  return id === undefined || id === null || id === ""
    ? `feature-${index}`
    : String(id);
}

/** Default name of a feature: `properties.name`, else its id. */
export function defaultFeatureName(
  feature: ChoroplethFeatureData,
  index: number,
): string {
  const name = feature.properties?.name;
  if (typeof name === "string" && name) {
    return name;
  }
  return String(feature.properties?.id ?? feature.id ?? index + 1);
}

/** Default value of a feature: a finite `properties.value`, else null. */
export function defaultFeatureValue(
  feature: ChoroplethFeatureData,
): number | null {
  const raw = feature.properties?.value;
  let n = Number.NaN;
  if (typeof raw === "number") {
    n = raw;
  } else if (typeof raw === "string" && raw.trim()) {
    n = Number(raw);
  }
  return Number.isFinite(n) ? n : null;
}

/**
 * Keyboard order of the features: by centroid, left to right, then top to bottom for equal columns. Features without
 * a drawable centroid go last, in data order.
 */
export function keyboardOrder(centroids: [number, number][]): number[] {
  return centroids
    .map((c, i) => ({ i, x: c[0], y: c[1] }))
    .sort((a, b) => {
      const fa = Number.isFinite(a.x) && Number.isFinite(a.y);
      const fb = Number.isFinite(b.x) && Number.isFinite(b.y);
      if (fa !== fb) {
        return fa ? -1 : 1;
      }
      if (!fa) {
        return a.i - b.i;
      }
      if (Math.abs(a.x - b.x) > 0.5) {
        return a.x - b.x;
      }
      if (Math.abs(a.y - b.y) > 0.5) {
        return a.y - b.y;
      }
      return a.i - b.i;
    })
    .map((d) => d.i);
}

/** The polygon of a feature with the largest projected area: France frames France, not French Guiana. */
export function largestPart(
  feature: ChoroplethFeatureData,
  path: GeoPath,
): GeoPermissibleObjects {
  const { geometry } = feature;
  if (geometry?.type !== "MultiPolygon") {
    return feature as GeoPermissibleObjects;
  }
  let best: GeoPermissibleObjects = feature as GeoPermissibleObjects;
  let bestArea = -1;
  for (const coordinates of geometry.coordinates) {
    const part = { coordinates, type: "Polygon" } as GeoPermissibleObjects;
    const area = path.area(part);
    if (area > bestArea) {
      bestArea = area;
      best = part;
    }
  }
  return best;
}

/** Camera that frames `bounds` inside a `width` × `height` plot, at most `maxZoom`. */
export function cameraForBounds(
  bounds: [[number, number], [number, number]],
  width: number,
  height: number,
  maxZoom: number,
  padding = 0.85,
): ChoroplethCameraTransform {
  const [[x0, y0], [x1, y1]] = bounds;
  const dx = Math.max(1e-6, x1 - x0);
  const dy = Math.max(1e-6, y1 - y0);
  const k = Math.max(
    1,
    Math.min(maxZoom, padding / Math.max(dx / width, dy / height)),
  );
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  return { k, x: width / 2 - k * cx, y: height / 2 - k * cy };
}

/** Camera that centres the point `[px, py]` at scale `k`. */
export function cameraForPoint(
  point: [number, number],
  width: number,
  height: number,
  k: number,
): ChoroplethCameraTransform {
  return { k, x: width / 2 - k * point[0], y: height / 2 - k * point[1] };
}

/** Camera scaled by `factor` around the screen point `[cx, cy]`, with `k` kept inside `[min, max]`. */
export function zoomCameraAround(
  camera: ChoroplethCameraTransform,
  factor: number,
  center: [number, number],
  min: number,
  max: number,
): ChoroplethCameraTransform {
  const k = Math.min(max, Math.max(min, camera.k * factor));
  const ratio = k / camera.k;
  return {
    k,
    x: center[0] - (center[0] - camera.x) * ratio,
    y: center[1] - (center[1] - camera.y) * ratio,
  };
}

export function cameraFromMatrix(
  matrix: ChoroplethTransformMatrix | undefined,
): ChoroplethCameraTransform {
  if (!matrix) {
    return IDENTITY_CAMERA;
  }
  return {
    k: matrix.scaleX ?? matrix.scaleY ?? 1,
    x: matrix.translateX ?? 0,
    y: matrix.translateY ?? 0,
  };
}

export function sameCamera(
  a: ChoroplethCameraTransform,
  b: ChoroplethCameraTransform,
): boolean {
  return (
    Math.abs(a.k - b.k) < 1e-3 &&
    Math.abs(a.x - b.x) < 0.5 &&
    Math.abs(a.y - b.y) < 0.5
  );
}

export function lerpCamera(
  a: ChoroplethCameraTransform,
  b: ChoroplethCameraTransform,
  t: number,
): ChoroplethCameraTransform {
  // Interpolate the scale geometrically so a long flight does not rush the zoom.
  const k = a.k * (b.k / a.k) ** t;
  const s = a.k === b.k ? t : (k - a.k) / (b.k - a.k);
  return { k, x: a.x + (b.x - a.x) * s, y: a.y + (b.y - a.y) * s };
}

/** An SVG path of circles (one subpath per dot), so one element paints a whole region's dots. */
export function circlesPath(dots: [number, number][], r: number): string {
  if (r <= 0) {
    return "";
  }
  const d = 2 * r;
  let out = "";
  for (const [x, y] of dots) {
    out += `M${x - r},${y}a${r},${r} 0 1,0 ${d},0a${r},${r} 0 1,0 ${-d},0`;
  }
  return out;
}

/** Fade factor (0–1) of a point near the plot edges, `fade` being the fade zone as a fraction per side. */
export function edgeFadeFactor(
  x: number,
  y: number,
  width: number,
  height: number,
  fade: number,
): number {
  if (fade <= 0) {
    return 1;
  }
  const fx = Math.min(x, width - x) / (width * fade);
  const fy = Math.min(y, height - y) / (height * fade);
  return Math.max(0, Math.min(1, fx, fy));
}
