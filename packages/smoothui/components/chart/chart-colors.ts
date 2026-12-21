/**
 * Colour for charts is a closed set of roles: the six palette positions, a comparison grey, the two trend roles and
 * two chrome roles. A chart prop never takes a CSS colour; it takes one of these names, and the SmoothUI tokens
 * (`--color-chart-1` … `--color-chart-6`, `muted-foreground`, `success`, `destructive`) decide the value in light and
 * dark.
 */
export const CHART_PALETTE = [
  "chart-1",
  "chart-2",
  "chart-3",
  "chart-4",
  "chart-5",
  "chart-6",
] as const;

export type ChartPaletteColor = (typeof CHART_PALETTE)[number];

/** Every colour a chart prop accepts. */
export type ChartColor =
  | ChartPaletteColor
  | "comparison"
  | "positive"
  | "negative"
  | "foreground"
  | "muted";

const ROLE_VARS: Record<ChartColor, string> = {
  "chart-1": "var(--color-chart-1)",
  "chart-2": "var(--color-chart-2)",
  "chart-3": "var(--color-chart-3)",
  "chart-4": "var(--color-chart-4)",
  "chart-5": "var(--color-chart-5)",
  "chart-6": "var(--color-chart-6)",
  comparison: "var(--color-muted-foreground)",
  foreground: "var(--color-foreground)",
  muted: "var(--color-muted)",
  negative: "var(--color-destructive)",
  positive: "var(--color-success)",
};

/** True for the names `ChartColor` accepts; used to reject anything else in development. */
export function isChartColor(value: unknown): value is ChartColor {
  return typeof value === "string" && value in ROLE_VARS;
}

/** The palette role of the series at `index` (0-based), wrapping after the sixth. */
export function paletteColor(index: number): ChartPaletteColor {
  const size = CHART_PALETTE.length;
  return CHART_PALETTE[((index % size) + size) % size];
}

/** The CSS value of a role. Unset falls back to the palette position `index`. */
export function chartColorVar(
  color: ChartColor | undefined,
  index = 0,
): string {
  if (color && isChartColor(color)) {
    return ROLE_VARS[color];
  }
  return ROLE_VARS[paletteColor(index)];
}

/** A role at a given opacity, through color-mix so it keeps following the theme. */
export function chartColorAlpha(
  color: ChartColor | undefined,
  alpha: number,
  index = 0,
): string {
  const percent = Math.round(Math.min(1, Math.max(0, alpha)) * 100);
  return `color-mix(in oklab, ${chartColorVar(color, index)} ${percent}%, transparent)`;
}

/**
 * A step of a sequential scale, `t` from 0 (lowest) to 1 (highest): the base role mixed into the muted surface. Used
 * by heatmaps, choropleths and ramps instead of a hand-picked colour ramp.
 */
export function sequentialColor(
  t: number,
  base: ChartColor = "chart-1",
): string {
  const clamped = Math.min(1, Math.max(0, Number.isFinite(t) ? t : 0));
  const percent = Math.round(12 + clamped * 88);
  return `color-mix(in oklab, ${chartColorVar(base)} ${percent}%, var(--color-muted))`;
}

/** Diverging scale for values around zero: `negative` below, `positive` above, the muted surface at zero. */
export function divergingColor(t: number): string {
  const clamped = Math.min(1, Math.max(-1, Number.isFinite(t) ? t : 0));
  const role: ChartColor = clamped < 0 ? "negative" : "positive";
  const percent = Math.round(Math.abs(clamped) * 100);
  return `color-mix(in oklab, ${chartColorVar(role)} ${percent}%, var(--color-muted))`;
}

/** Chrome every chart shares, from the interface roles (no chart-only tokens). */
export const CHART_CHROME = {
  crosshair: "color-mix(in oklab, var(--color-foreground) 40%, transparent)",
  foreground: "var(--color-foreground)",
  grid: "var(--color-border)",
  label: "var(--color-muted-foreground)",
  surface: "var(--color-card)",
  track: "var(--color-muted)",
} as const;
