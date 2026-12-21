"use client";

import {
  type ChartColor,
  chartColorVar,
  useOptionalChart,
} from "@repo/smoothui/components/chart";
import { useMemo } from "react";

/**
 * Ordered (Bayer) dithering: a fill made of square cells, each on or off. A cell is lit when the density at its
 * centre is above the cell's threshold in the Bayer matrix, so dense regions read as solid colour and sparse ones
 * break into pixels, like a 1-bit gradient. Everything here is plain SVG: one path of squares per pattern.
 */

export type DitherMatrixSize = 4 | 8;

const matrixCache = new Map<DitherMatrixSize, number[]>();

/** Thresholds of a Bayer matrix, row by row, each in (0, 1). */
export function bayerThresholds(size: DitherMatrixSize = 8): number[] {
  const cached = matrixCache.get(size);
  if (cached) {
    return cached;
  }
  let m: number[][] = [
    [0, 2],
    [3, 1],
  ];
  while (m.length < size) {
    const n = m.length;
    const next: number[][] = Array.from({ length: n * 2 }, () =>
      new Array<number>(n * 2).fill(0),
    );
    for (let y = 0; y < n; y += 1) {
      for (let x = 0; x < n; x += 1) {
        const v = m[y][x] * 4;
        next[y][x] = v;
        next[y][x + n] = v + 2;
        next[y + n][x] = v + 3;
        next[y + n][x + n] = v + 1;
      }
    }
    m = next;
  }
  const cells = size * size;
  const flat = m.flat().map((v) => (v + 0.5) / cells);
  matrixCache.set(size, flat);
  return flat;
}

/** Look of the cells, shared by every dither. */
export interface DitherCellOptions {
  /** Cell pitch in pixels. Defaults to 3. */
  cell?: number;
  /** Exponent on density: above 1 thins the dither, below 1 thickens it. Defaults to 1. */
  gamma?: number;
  /** Gap between cells in pixels. Defaults to 0. */
  gap?: number;
  /** Bayer matrix size: 8 gives smoother ramps, 4 a chunkier grid. Defaults to 8. */
  matrix?: DitherMatrixSize;
}

export interface DitherPathOptions extends DitherCellOptions {
  /** Density from 0 (no cell) to 1 (every cell) at a point of the frame. */
  density: (x: number, y: number) => number;
  height: number;
  width: number;
  /** Left edge of the frame, in pixels. Defaults to 0. */
  x?: number;
  /** Top edge of the frame, in pixels. Defaults to 0. */
  y?: number;
}

/** The lit cells of a frame as one SVG path, and how many there are. */
export function ditherPath({
  x = 0,
  y = 0,
  width,
  height,
  density,
  cell = 3,
  gap = 0,
  gamma = 1,
  matrix = 8,
}: DitherPathOptions): { d: string; cells: number } {
  const pitch = Math.max(1, cell);
  const size = Math.max(0.5, pitch - Math.max(0, gap));
  const thresholds = bayerThresholds(matrix);
  const cols = Math.ceil(Math.max(0, width) / pitch);
  const rows = Math.ceil(Math.max(0, height) / pitch);
  const parts: string[] = [];
  for (let j = 0; j < rows; j += 1) {
    for (let i = 0; i < cols; i += 1) {
      const cx = x + i * pitch + pitch / 2;
      const cy = y + j * pitch + pitch / 2;
      const raw = density(cx, cy);
      const d =
        Math.min(1, Math.max(0, Number.isFinite(raw) ? raw : 0)) **
        Math.max(0.01, gamma);
      if (d > thresholds[(j % matrix) * matrix + (i % matrix)]) {
        const px = +(x + i * pitch).toFixed(2);
        const py = +(y + j * pitch).toFixed(2);
        parts.push(`M${px} ${py}h${size}v${size}h-${size}z`);
      }
    }
  }
  return { cells: parts.length, d: parts.join("") };
}

export interface DitherFillOptions extends DitherPathOptions {
  /** Role of the cells. Unset takes the palette position `index`. */
  color?: ChartColor;
  /** Palette position used when `color` is unset. Defaults to 0. */
  index?: number;
}

/**
 * Props for an SVG `<path>` that paints a dither over a frame: `<path {...ditherFill(options)} />`. Marks that draw
 * their own geometry pass a density function built from their shape, then clip the path to the shape.
 */
export function ditherFill({
  color,
  index = 0,
  ...options
}: DitherFillOptions): {
  d: string;
  fill: string;
  "data-cells": number;
} {
  const { d, cells } = ditherPath(options);
  return { d, "data-cells": cells, fill: chartColorVar(color, index) };
}

export type DitherPatternKind = "flat" | "linear" | "radial" | "angular";

/**
 * An ordered (Bayer) dither as an SVG pattern whose density follows a value: flat, linear, radial or angular, in a
 * chart role. Texture that encodes a value or tells series apart without colour, and survives print and greyscale.
 */
export interface ChartDitherPatternProps extends DitherCellOptions {
  /** `radial` and `angular`: centre of the circle in the user space of the shape. Defaults to `[0, 0]`, the centre
   * of a polar chart whose marks are drawn around the origin. */
  center?: [number, number];
  /** Role of the cells. Defaults to `chart-1`. */
  color?: ChartColor;
  /** One pattern per role, sharing the same dither. Ids become `${id}-0`, `${id}-1`, ... */
  colors?: ChartColor[];
  /** `linear` only: the way the ramp runs; `down` is dense at the top. Defaults to `down`. */
  direction?: "down" | "up" | "right" | "left";
  /** Density at the start of the ramp (top for linear `down`, centre for radial, `startAngle` for angular), or the
   * tone of `flat`. Defaults to 1 linear, 0 radial and angular, 0.5 flat. */
  from?: number;
  /** `linear` only: frame height in pixels. Defaults to the plot height inside a chart, else 150. */
  height?: number;
  /** Pattern id; reference it as `fill="url(#id)"`. */
  id: string;
  /** `radial` only: where the ramp starts, in pixels. Defaults to 0. */
  innerRadius?: number;
  /** How density changes across the shape. Defaults to `linear`. */
  kind?: DitherPatternKind;
  /** `radial` and `angular`: outer radius in pixels. Defaults to half the shorter side of the frame. */
  radius?: number;
  /** `angular` only: ramp length in radians; past it the pattern is empty. Defaults to 2 pi. */
  span?: number;
  /** `angular` only: ramp start in radians, 0 at 12 o'clock, clockwise. Defaults to 0. */
  startAngle?: number;
  /** Density at the end of the ramp. Defaults to 0 linear, 1 radial and angular. */
  to?: number;
  /** `linear` only: frame width in pixels. Defaults to the plot width inside a chart, else 300. */
  width?: number;
}

const TAU = Math.PI * 2;

interface PatternGeometry {
  density: (x: number, y: number) => number;
  height: number;
  width: number;
  x: number;
  y: number;
}

function defaultFrom(kind: DitherPatternKind) {
  if (kind === "flat") {
    return 0.5;
  }
  return kind === "linear" ? 1 : 0;
}

function linearDensity(
  direction: NonNullable<ChartDitherPatternProps["direction"]>,
  width: number,
  height: number,
  ramp: (t: number) => number,
) {
  return (px: number, py: number) => {
    if (direction === "down") {
      return ramp(py / height);
    }
    if (direction === "up") {
      return ramp(1 - py / height);
    }
    if (direction === "right") {
      return ramp(px / width);
    }
    return ramp(1 - px / width);
  };
}

/** The tile and density function of one pattern, in its own user space. */
export function ditherPatternGeometry(
  props: Omit<ChartDitherPatternProps, "id" | "color" | "colors">,
  frame: { width: number; height: number },
): PatternGeometry {
  const {
    kind = "linear",
    cell = 3,
    matrix = 8,
    direction = "down",
    startAngle = 0,
    span = TAU,
    center = [0, 0],
  } = props;
  const tile = Math.max(1, cell) * matrix;
  const radial = kind === "radial" || kind === "angular";
  const from = props.from ?? defaultFrom(kind);
  const to = props.to ?? (radial ? 1 : 0);
  const ramp = (t: number) => from + (to - from) * Math.min(1, Math.max(0, t));

  if (kind === "flat") {
    return { density: () => from, height: tile, width: tile, x: 0, y: 0 };
  }

  if (kind === "linear") {
    const vertical = direction === "down" || direction === "up";
    const width = vertical ? tile : Math.max(1, frame.width);
    const height = vertical ? Math.max(1, frame.height) : tile;
    return {
      density: linearDensity(direction, width, height, ramp),
      height,
      width,
      x: 0,
      y: 0,
    };
  }

  const r = Math.max(
    1,
    props.radius ?? Math.min(frame.width, frame.height) / 2,
  );
  const inner = Math.min(r - 0.5, Math.max(0, props.innerRadius ?? 0));
  const [cx, cy] = center;
  return {
    density: (px, py) => {
      const dx = px - cx;
      const dy = py - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > r) {
        return 0;
      }
      if (kind === "radial") {
        return dist < inner ? 0 : ramp((dist - inner) / (r - inner));
      }
      const angle = (Math.atan2(dx, -dy) + TAU) % TAU;
      const rel = (((angle - startAngle) % TAU) + TAU) % TAU;
      if (rel > span) {
        return 0;
      }
      return ramp(rel / Math.max(1e-6, span));
    },
    height: r * 2,
    width: r * 2,
    x: cx - r,
    y: cy - r,
  };
}

/**
 * SVG `<pattern>` definitions that paint an ordered dither in a chart role. Put it among a chart's children (or in
 * any `<defs>`), give it an `id` and point a fill at it: `fill="url(#id)"`. Pattern ids are global to the document,
 * so build them with `useId()` when a chart can appear twice on a page. Decorative: keep labels, a legend or a
 * tooltip for the values.
 */
export function ChartDitherPattern({
  id,
  color = "chart-1",
  colors,
  cell = 3,
  gap = 0,
  gamma = 1,
  matrix = 8,
  ...geometryProps
}: ChartDitherPatternProps) {
  const chart = useOptionalChart();
  const frameWidth = geometryProps.width ?? chart?.innerWidth ?? 300;
  const frameHeight = geometryProps.height ?? chart?.innerHeight ?? 150;
  const geometryKey = JSON.stringify({
    ...geometryProps,
    cell,
    frameHeight,
    frameWidth,
    gamma,
    gap,
    matrix,
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: `geometryKey` stands for every input.
  const { geometry, path } = useMemo(() => {
    const g = ditherPatternGeometry(
      { ...geometryProps, cell, matrix },
      { height: frameHeight, width: frameWidth },
    );
    return {
      geometry: g,
      path: ditherPath({
        cell,
        density: g.density,
        gamma,
        gap,
        height: g.height,
        matrix,
        width: g.width,
        x: g.x,
        y: g.y,
      }),
    };
  }, [geometryKey]);
  const many = colors !== undefined && colors.length > 0;
  const roles = many ? colors : [color];
  return (
    <>
      {roles.map((role, i) => (
        <pattern
          data-cells={path.cells}
          data-slot="chart-dither-pattern"
          height={geometry.height}
          id={many ? `${id}-${i}` : id}
          key={many ? `${id}-${i}` : id}
          patternUnits="userSpaceOnUse"
          width={geometry.width}
          x={geometry.x}
          y={geometry.y}
        >
          <path
            d={path.d}
            fill={chartColorVar(role)}
            transform={`translate(${-geometry.x},${-geometry.y})`}
          />
        </pattern>
      ))}
    </>
  );
}

export default ChartDitherPattern;
