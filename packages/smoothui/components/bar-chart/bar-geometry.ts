/**
 * Pure geometry of the bar family: rounded bar outlines, grouped slots, label fit and the ordered-dither ramp.
 * Nothing here reads React or the chart context, so every piece is testable on its own.
 */

import {
  type DitherMatrixSize,
  ditherPath,
} from "@repo/smoothui/components/chart-dither-pattern";

/** Which end of a bar carries the value (and the rounded corners). */
export type BarValueEnd = "top" | "bottom" | "left" | "right";

/** How the value end of a bar is drawn: fully round, square, or a radius in pixels. */
export type BarLineCap = "round" | "butt" | number;

/** Radius in pixels for a cap on a bar `thickness` wide and `length` long. */
export function capRadius(
  cap: BarLineCap,
  thickness: number,
  length: number,
): number {
  let raw = Math.max(0, typeof cap === "number" ? cap : 0);
  if (cap === "round") {
    raw = thickness / 2;
  }
  return Math.max(0, Math.min(raw, thickness / 2, length));
}

/**
 * Outline of a bar as an SVG path, with the two corners at `end` rounded by `r` (and the base end by `baseR`).
 * Degenerate sizes give an empty path.
 */
export function barPath(
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  end: BarValueEnd,
  baseR = 0,
): string {
  if (!(w > 0 && h > 0 && [x, y, w, h].every(Number.isFinite))) {
    return "";
  }
  const max = Math.min(w, h) / 2;
  const a = Math.min(r, max);
  const b = Math.min(baseR, max);
  // Corner radii, clockwise from the top left.
  let [tl, tr, br, bl] = [0, 0, 0, 0];
  if (end === "top") {
    [tl, tr, br, bl] = [a, a, b, b];
  }
  if (end === "bottom") {
    [tl, tr, br, bl] = [b, b, a, a];
  }
  if (end === "right") {
    [tl, tr, br, bl] = [b, a, a, b];
  }
  if (end === "left") {
    [tl, tr, br, bl] = [a, b, b, a];
  }
  const arc = (radius: number, tx: number, ty: number) =>
    radius > 0 ? `A${radius},${radius} 0 0 1 ${tx},${ty}` : `L${tx},${ty}`;
  return [
    `M${x + tl},${y}`,
    `L${x + w - tr},${y}`,
    arc(tr, x + w, y + tr),
    `L${x + w},${y + h - br}`,
    arc(br, x + w - br, y + h),
    `L${x + bl},${y + h}`,
    arc(bl, x, y + h - bl),
    `L${x},${y + tl}`,
    arc(tl, x + tl, y),
    "Z",
  ].join(" ");
}

/**
 * Where a series sits inside its band when several series share it. Returns the offset of the series' leading edge
 * from the band centre and its thickness, in pixels.
 */
export function groupSlot(options: {
  bandWidth: number;
  count: number;
  slot: number;
  gap: number;
  fixedWidth?: number;
}): { offset: number; thickness: number } {
  const count = Math.max(1, options.count);
  const gap = count > 1 ? Math.max(0, options.gap) : 0;
  const auto = Math.max(1, (options.bandWidth - gap * (count - 1)) / count);
  const thickness =
    options.fixedWidth !== undefined && options.fixedWidth > 0
      ? options.fixedWidth
      : auto;
  const total = thickness * count + gap * (count - 1);
  const slot = Math.min(count - 1, Math.max(0, options.slot));
  return { offset: -total / 2 + slot * (thickness + gap), thickness };
}

/** Delay between bars, in seconds, so every bar lands within the reveal. */
export function autoStagger(count: number, durationSeconds: number): number {
  if (count <= 1 || durationSeconds <= 0) {
    return 0;
  }
  return Math.min(0.06, (durationSeconds * 0.5) / (count - 1));
}

/**
 * Progress 0–1 of bar `index` while the shared reveal runs: each bar starts `stagger` seconds after the previous one
 * and every bar finishes when the reveal does.
 */
export function staggeredProgress(
  reveal: number,
  index: number,
  count: number,
  durationSeconds: number,
  stagger: number,
): number {
  if (reveal >= 1 || durationSeconds <= 0) {
    return 1;
  }
  const own = Math.max(
    durationSeconds * 0.4,
    durationSeconds - stagger * Math.max(0, count - 1),
  );
  const elapsed = reveal * durationSeconds - index * stagger;
  return Math.min(1, Math.max(0, elapsed / own));
}

const CHAR_WIDTH = 6.6;
const LABEL_PADDING = 8;
const LABEL_HEIGHT = 16;

/**
 * The orientation a value label can take inside a bar `thickness` across and `length` along the value axis, or null
 * when it does not fit. `vertical` bars run up the screen; for horizontal bars the roles swap.
 */
export function fitValueLabel(
  text: string,
  thickness: number,
  length: number,
  wanted: "auto" | "horizontal" | "vertical",
  barOrientation: "vertical" | "horizontal",
): "horizontal" | "vertical" | null {
  const textLength = text.length * CHAR_WIDTH + LABEL_PADDING;
  const width = barOrientation === "vertical" ? thickness : length;
  const height = barOrientation === "vertical" ? length : thickness;
  const fitsFlat = textLength <= width && LABEL_HEIGHT <= height;
  const fitsTurned = textLength <= height && LABEL_HEIGHT <= width;
  if (wanted === "horizontal") {
    return fitsFlat ? "horizontal" : null;
  }
  if (wanted === "vertical") {
    return fitsTurned ? "vertical" : null;
  }
  if (fitsFlat) {
    return "horizontal";
  }
  return fitsTurned ? "vertical" : null;
}

/** Ordered-dither ramp of one bar, resolved from `BarDitherOptions`. */
export interface BarDitherRamp {
  cell: number;
  /** Density at the base, 0–1. */
  from: number;
  gamma: number;
  gap: number;
  matrix: DitherMatrixSize;
  /** 0 ramps along the whole plot, 1 from the bar's own base to its tip. */
  relative: number;
  /** Density at the tip, 0–1. */
  to: number;
}

/** Pixel rectangle of a bar and which side its value end faces. */
export interface BarDitherFrame {
  height: number;
  valueEnd: BarValueEnd;
  width: number;
  x: number;
  y: number;
}

/**
 * Dither cells of one bar as a single path, ramping from `from` at the base to `to` at the tip along the value
 * axis, whichever side the tip faces. The grid is anchored to the plot, not to the bar, so cells stay put while
 * the bar grows. `extent` is the plot's length along the value axis, used by the non-relative part of the ramp.
 */
export function barDitherPath(
  frame: BarDitherFrame,
  ramp: BarDitherRamp,
  extent: number,
): string {
  const { x, y, width, height, valueEnd } = frame;
  if (width <= 0 || height <= 0) {
    return "";
  }
  const pitch = Math.max(1, ramp.cell);
  const block = pitch * ramp.matrix;
  const left = Math.floor(x / block) * block;
  const top = Math.floor(y / block) * block;
  const vertical = valueEnd === "top" || valueEnd === "bottom";
  const length = vertical ? height : width;
  const relative = Math.min(1, Math.max(0, ramp.relative));
  const span = Math.max(1, extent);
  // Distance from the base, in pixels, of a point along the value axis.
  const fromBase = (px: number, py: number): number => {
    switch (valueEnd) {
      case "top":
        return y + height - py;
      case "bottom":
        return py - y;
      case "right":
        return px - x;
      default:
        return x + width - px;
    }
  };
  return ditherPath({
    cell: pitch,
    density: (px, py) => {
      if (px < x || px > x + width || py < y || py > y + height) {
        return 0;
      }
      const along = Math.max(0, fromBase(px, py));
      const absolute = along / span;
      const own = along / Math.max(1, length);
      const t = Math.min(
        1,
        Math.max(0, absolute + (own - absolute) * relative),
      );
      return ramp.from + (ramp.to - ramp.from) * t;
    },
    gamma: ramp.gamma,
    gap: ramp.gap,
    height: y + height - top,
    matrix: ramp.matrix,
    width: x + width - left,
    x: left,
    y: top,
  }).d;
}

/** A number from a row value, or null. */
export function toFiniteNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}
