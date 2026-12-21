/**
 * Axis label layout without measuring the DOM: an estimate of each label's width from its text, and a thinning pass
 * that drops ticks (keeping an even stride) until no two labels touch. Every axis of the chart family runs its ticks
 * through it, so a long locale ("250 mil US$") or a narrow chart never prints labels on top of each other.
 */

/** Font size in pixels of `text-xs`, the axis label size. */
export const AXIS_LABEL_FONT_SIZE = 12;

/** Minimum space in pixels between two labels on the same axis. */
const DEFAULT_GAP = 8;

const NARROW = new Set([".", ",", ":", ";", "'", "|", "!", "i", "j", "l", "/"]);
const SPACE = new Set([" ", "\u00a0", "\u202f", "\u2009"]);
const WIDE = new Set(["m", "w", "M", "W", "%", "@"]);
const UPPER = /[A-Z]/;
const LOWER = /[a-z]/;
const DIGIT = /\d/;

/** Estimated width of a label in pixels. Errs a little wide, so estimates keep labels apart rather than touching. */
export function estimateLabelWidth(
  text: string,
  fontSize = AXIS_LABEL_FONT_SIZE,
): number {
  let em = 0;
  for (const ch of text) {
    if (SPACE.has(ch)) {
      em += 0.3;
    } else if (NARROW.has(ch)) {
      em += 0.32;
    } else if (WIDE.has(ch)) {
      em += 0.86;
    } else if (DIGIT.test(ch)) {
      em += 0.62;
    } else if (UPPER.test(ch)) {
      em += 0.68;
    } else if (LOWER.test(ch)) {
      em += 0.56;
    } else {
      em += 0.64;
    }
  }
  return em * fontSize;
}

export type AxisLabelAnchor = "start" | "middle" | "end";

export interface AxisTickInput {
  /** Position along the axis in pixels. */
  pixel: number;
  /** Label as it will be printed. */
  text: string;
}

/** A value-axis tick: its pixel, printed label and the data value it stands for. */
export interface ValueAxisTick extends AxisTickInput {
  value: number;
}

export interface FitXTicksOptions<T extends AxisTickInput = AxisTickInput> {
  /** `clamp` (default) anchors labels at the edges so they stay inside `[0, extent]`; `middle` always centres them. */
  anchor?: "clamp" | "middle";
  /** Label font size in pixels. Defaults to 12. */
  fontSize?: number;
  /** Minimum space between labels in pixels. Defaults to 8. */
  gap?: number;
  /** Keep the last tick when the stride skips it and it fits. Defaults to true. */
  keepLast?: boolean;
  /** A stable integer per tick for the stride, so ticks that scroll keep the same labels. Defaults to the position. */
  strideKey?: (tick: T, index: number) => number;
}

type Span<T> = T & { anchor: AxisLabelAnchor; left: number; right: number };

function place<T extends AxisTickInput>(
  tick: T,
  extent: number,
  fontSize: number,
  mode: "clamp" | "middle",
): Span<T> {
  const w = estimateLabelWidth(tick.text, fontSize);
  if (mode === "clamp" && tick.pixel - w / 2 < 0) {
    return {
      ...tick,
      anchor: "start",
      left: tick.pixel,
      right: tick.pixel + w,
    };
  }
  if (mode === "clamp" && tick.pixel + w / 2 > extent) {
    return { ...tick, anchor: "end", left: tick.pixel - w, right: tick.pixel };
  }
  return {
    ...tick,
    anchor: "middle",
    left: tick.pixel - w / 2,
    right: tick.pixel + w / 2,
  };
}

function fitsX<T>(spans: Span<T>[], gap: number): boolean {
  for (let i = 1; i < spans.length; i += 1) {
    const a = spans[i - 1];
    const b = spans[i];
    if (a && b && a.right + gap > b.left) {
      return false;
    }
  }
  return true;
}

/** Keep every `k`-th item by key, and the last one when asked and it fits. */
function byStride<T>(
  items: T[],
  k: number,
  key: (item: T, index: number) => number,
  keepLast: boolean,
  fits: (picked: T[]) => boolean,
): T[] {
  const picked = items.filter((item, i) => {
    const n = key(item, i);
    return ((n % k) + k) % k === 0;
  });
  const last = items.at(-1);
  if (!keepLast || last === undefined || picked.at(-1) === last) {
    return picked;
  }
  const withLast = [...picked, last];
  if (fits(withLast)) {
    return withLast;
  }
  // Swap the last kept tick for the real last one, so the axis still reads to its end.
  const swapped = [...picked.slice(0, -1), last];
  return picked.length > 1 && fits(swapped) ? swapped : picked;
}

/**
 * Ticks along a horizontal axis of `extent` pixels whose labels do not touch: each label is anchored to stay inside
 * the plot, then ticks are dropped at an even stride until the rest fit. Returns the kept ticks with their anchor.
 */
export function fitXTicks<T extends AxisTickInput>(
  ticks: readonly T[],
  extent: number,
  options: FitXTicksOptions<T> = {},
): (T & { anchor: AxisLabelAnchor })[] {
  const {
    anchor = "clamp",
    fontSize = AXIS_LABEL_FONT_SIZE,
    gap = DEFAULT_GAP,
    keepLast = true,
    strideKey,
  } = options;
  const spans = [...ticks]
    .sort((a, b) => a.pixel - b.pixel)
    .map((tick) => place(tick, extent, fontSize, anchor));
  if (spans.length < 2) {
    return spans;
  }
  const key = strideKey ?? ((_: T, i: number) => i);
  const check = (picked: Span<T>[]) => fitsX(picked, gap);
  for (let k = 1; k <= spans.length; k += 1) {
    const picked = byStride(spans, k, key, keepLast && !strideKey, check);
    if (picked.length && check(picked)) {
      return picked;
    }
  }
  return spans.slice(0, 1);
}

export interface FitYTicksOptions {
  /** Label font size in pixels. Defaults to 12. */
  fontSize?: number;
  /** Minimum space between labels in pixels. Defaults to 4. */
  gap?: number;
}

/**
 * Ticks along a vertical axis whose labels do not overlap: drops ticks at an even stride, starting from the first,
 * until consecutive labels sit at least one line apart.
 */
export function fitYTicks<T extends AxisTickInput>(
  ticks: readonly T[],
  options: FitYTicksOptions = {},
): T[] {
  const { fontSize = AXIS_LABEL_FONT_SIZE, gap = 4 } = options;
  const list = [...ticks];
  if (list.length < 2) {
    return list;
  }
  const minStep = fontSize + gap;
  const fits = (picked: T[]) => {
    for (let i = 1; i < picked.length; i += 1) {
      const a = picked[i - 1];
      const b = picked[i];
      if (a && b && Math.abs(a.pixel - b.pixel) < minStep) {
        return false;
      }
    }
    return true;
  };
  for (let k = 1; k <= list.length; k += 1) {
    const picked = list.filter((_, i) => i % k === 0);
    if (fits(picked)) {
      return picked;
    }
  }
  return list.slice(0, 1);
}

/**
 * A label broken at the space that best balances two lines, for a category axis that runs out of width. A label
 * without a space stays on one line.
 */
export function balanceLabelLines(
  text: string,
  fontSize = AXIS_LABEL_FONT_SIZE,
): string[] {
  const words = text.split(" ");
  if (words.length < 2) {
    return [text];
  }
  let best: string[] = [text];
  let bestWidth = Number.POSITIVE_INFINITY;
  for (let i = 1; i < words.length; i += 1) {
    const lines = [words.slice(0, i).join(" "), words.slice(i).join(" ")];
    const width = Math.max(
      ...lines.map((line) => estimateLabelWidth(line, fontSize)),
    );
    if (width < bestWidth) {
      best = lines;
      bestWidth = width;
    }
  }
  return best;
}
