"use client";

import {
  type ChartColor,
  chartColorAlpha,
  chartColorVar,
} from "@repo/smoothui/components/chart";
import {
  bayerThresholds,
  type DitherCellOptions,
  ditherPath,
} from "@repo/smoothui/components/chart-dither-pattern";
import { useMemo } from "react";
import { arcBoundingBox, DEG } from "./radial-geometry";

const TAU = Math.PI * 2;

/**
 * Ordered-dither settings of a polar mark, after bklit's dither utilities. The ramp follows the mark's own geometry
 * (centre, inner and outer radius, arc), read from the chart, so it stays right when the chart resizes.
 */
export interface PolarDitherOptions extends DitherCellOptions {
  /** Role of the cells. Defaults to the mark's role. */
  color?: ChartColor;
  /** Density at the start of the ramp, 0–1: the inner radius for `radial`, the start of the arc for `angular`. */
  from?: number;
  /** `radial` ramps from the inner to the outer radius, `angular` along the arc. Defaults per mark. */
  kind?: "radial" | "angular";
  /** Opacity of the flat fill under the cells, so the shape keeps its outline. Defaults to 0.1. */
  tint?: number;
  /** Density at the end of the ramp, 0–1: the outer radius for `radial`, the end of the arc for `angular`. */
  to?: number;
}

/** `PolarDitherOptions` with every value set. */
export interface ResolvedPolarDither {
  cell: number;
  color?: ChartColor;
  from: number;
  gamma: number;
  gap: number;
  kind: "radial" | "angular";
  matrix: 4 | 8;
  tint: number;
  to: number;
}

/** Defaults a mark gives its dither: the ramp that reads best on that shape. */
export type PolarDitherDefaults = Partial<
  Pick<ResolvedPolarDither, "kind" | "from" | "to" | "cell" | "tint">
>;

/** Resolves a `dither` prop into settings, or null when the mark has none. */
export function resolvePolarDither(
  dither: boolean | PolarDitherOptions | undefined,
  defaults: PolarDitherDefaults = {},
): ResolvedPolarDither | null {
  if (!dither) {
    return null;
  }
  const options = dither === true ? {} : dither;
  const kind = options.kind ?? defaults.kind ?? "radial";
  const fallbackFrom = kind === "angular" ? 0.15 : 1;
  const fallbackTo = kind === "angular" ? 1 : 0.15;
  return {
    cell: options.cell ?? defaults.cell ?? 3,
    color: options.color,
    from: options.from ?? defaults.from ?? fallbackFrom,
    gamma: options.gamma ?? 1,
    gap: options.gap ?? 0,
    kind,
    matrix: options.matrix ?? 8,
    tint: options.tint ?? defaults.tint ?? 0.1,
    to: options.to ?? defaults.to ?? fallbackTo,
  };
}

/**
 * Whether one cell of a grid of marks is lit: the ramp at `t` (0 at the start, 1 at the end) against the Bayer
 * threshold of the cell at column `col` and row `row`. For marks that are themselves the cells, such as dots.
 */
export function polarDitherLit(
  options: ResolvedPolarDither,
  t: number,
  col: number,
  row: number,
): boolean {
  const m = options.matrix;
  const density =
    ramp(options.from, options.to, t) ** Math.max(0.01, options.gamma);
  const i = ((col % m) + m) % m;
  const j = ((row % m) + m) % m;
  return density > bayerThresholds(m)[j * m + i];
}

/** Where a polar dither ramps: radii in pixels around the centre, angles in radians, 0 at 12 o'clock, clockwise. */
export interface PolarDitherArc {
  endAngle: number;
  innerRadius: number;
  outerRadius: number;
  startAngle: number;
}

interface DitherTile {
  cells: number;
  d: string;
  height: number;
  width: number;
  x: number;
  y: number;
}

const tileCache = new Map<string, DitherTile>();
const TILE_CACHE_LIMIT = 48;

function ramp(from: number, to: number, t: number) {
  return from + (to - from) * Math.min(1, Math.max(0, t));
}

/**
 * Lit cells of a polar dither over the bounding box of its arc, snapped to whole matrix tiles so marks that share a
 * centre share one grid. Cells outside the shape are cut by the mark itself, so the ramp clamps instead of stopping.
 */
export function polarDitherTile(
  options: ResolvedPolarDither,
  arc: PolarDitherArc,
): DitherTile {
  const pitch = Math.max(1, options.cell);
  const tile = pitch * options.matrix;
  const outer = Math.max(1, arc.outerRadius);
  const inner = Math.min(outer - 0.5, Math.max(0, arc.innerRadius));
  const lo = Math.min(arc.startAngle, arc.endAngle);
  const hi = Math.max(arc.startAngle, arc.endAngle);
  const span = Math.max(1e-6, Math.min(TAU, hi - lo));
  const key = [
    options.kind,
    options.from,
    options.to,
    pitch,
    options.gap,
    options.gamma,
    options.matrix,
    inner.toFixed(1),
    outer.toFixed(1),
    lo.toFixed(4),
    span.toFixed(4),
  ].join("|");
  const cached = tileCache.get(key);
  if (cached) {
    return cached;
  }
  const box = arcBoundingBox(lo / DEG, hi / DEG);
  // One spare tile on every side: hover growth and rounded corners stay inside the painted frame.
  const x0 = (Math.floor((box.minX * outer) / tile) - 1) * tile;
  const y0 = (Math.floor((box.minY * outer) / tile) - 1) * tile;
  const x1 = (Math.ceil((box.maxX * outer) / tile) + 1) * tile;
  const y1 = (Math.ceil((box.maxY * outer) / tile) + 1) * tile;
  const density =
    options.kind === "radial"
      ? (px: number, py: number) =>
          ramp(
            options.from,
            options.to,
            (Math.hypot(px, py) - inner) / Math.max(1e-6, outer - inner),
          )
      : (px: number, py: number) => {
          const angle = (Math.atan2(px, -py) + TAU) % TAU;
          const rel = (((angle - lo) % TAU) + TAU) % TAU;
          // Past the end of a partial arc, clamp to whichever end is nearer.
          if (rel <= span) {
            return ramp(options.from, options.to, rel / span);
          }
          return rel - span < TAU - rel ? options.to : options.from;
        };
  const { d, cells } = ditherPath({
    cell: pitch,
    density,
    gamma: options.gamma,
    gap: options.gap,
    height: y1 - y0,
    matrix: options.matrix,
    width: x1 - x0,
    x: x0,
    y: y0,
  });
  const result = { cells, d, height: y1 - y0, width: x1 - x0, x: x0, y: y0 };
  if (tileCache.size >= TILE_CACHE_LIMIT) {
    const oldest = tileCache.keys().next().value;
    if (oldest !== undefined) {
      tileCache.delete(oldest);
    }
  }
  tileCache.set(key, result);
  return result;
}

/** A straight frame for a dither that ramps left to right, such as a linear gauge track. */
export interface PolarDitherRect {
  height: number;
  width: number;
  x: number;
  y: number;
}

/** Lit cells of a dither that ramps from `from` on the left of `rect` to `to` on its right. */
export function linearDitherTile(
  options: ResolvedPolarDither,
  rect: PolarDitherRect,
): DitherTile {
  const pitch = Math.max(1, options.cell);
  const width = Math.max(1, rect.width);
  const { d, cells } = ditherPath({
    cell: pitch,
    density: (px) => ramp(options.from, options.to, (px - rect.x) / width),
    gamma: options.gamma,
    gap: options.gap,
    height: Math.max(1, rect.height),
    matrix: options.matrix,
    width,
    x: rect.x,
    y: rect.y,
  });
  return {
    cells,
    d,
    height: Math.max(1, rect.height),
    width,
    x: rect.x,
    y: rect.y,
  };
}

export interface PolarDitherPatternProps {
  /** The ramp's geometry, from the chart. Ignored when `rect` is set. */
  arc?: PolarDitherArc;
  /** Role of the mark; `options.color` wins. */
  color?: ChartColor;
  /** Pattern id; point a fill or stroke at it with `url(#id)`. */
  id: string;
  /** Palette position used when no role is set. Defaults to 0. */
  index?: number;
  options: ResolvedPolarDither;
  /** A straight frame instead of an arc: the ramp runs left to right across it. */
  rect?: PolarDitherRect;
}

const EMPTY_ARC: PolarDitherArc = {
  endAngle: TAU,
  innerRadius: 0,
  outerRadius: 1,
  startAngle: 0,
};

/**
 * An SVG `<pattern>` (user space, centred on the chart) with a polar ordered dither over a faint tint. Every mark of
 * a series can point at the same id: the browser paints one pattern, however many marks use it.
 */
export function PolarDitherPattern({
  id,
  arc,
  color,
  index = 0,
  options,
  rect,
}: PolarDitherPatternProps) {
  const role = options.color ?? color;
  const { endAngle, innerRadius, outerRadius, startAngle } = arc ?? EMPTY_ARC;
  const rx = rect?.x;
  const ry = rect?.y;
  const rw = rect?.width;
  const rh = rect?.height;
  const tile = useMemo(() => {
    if (
      rx !== undefined &&
      ry !== undefined &&
      rw !== undefined &&
      rh !== undefined
    ) {
      return linearDitherTile(options, { height: rh, width: rw, x: rx, y: ry });
    }
    return polarDitherTile(options, {
      endAngle,
      innerRadius,
      outerRadius,
      startAngle,
    });
  }, [options, endAngle, innerRadius, outerRadius, startAngle, rx, ry, rw, rh]);
  return (
    <pattern
      data-cells={tile.cells}
      data-slot="polar-dither-pattern"
      height={tile.height}
      id={id}
      patternUnits="userSpaceOnUse"
      width={tile.width}
      x={tile.x}
      y={tile.y}
    >
      <g transform={`translate(${-tile.x},${-tile.y})`}>
        {options.tint > 0 ? (
          <rect
            fill={chartColorAlpha(role, options.tint, index)}
            height={tile.height}
            width={tile.width}
            x={tile.x}
            y={tile.y}
          />
        ) : null}
        <path d={tile.d} fill={chartColorVar(role, index)} />
      </g>
    </pattern>
  );
}
