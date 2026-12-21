"use client";

import {
  type ChartColor,
  ChartPattern,
  chartColorAlpha,
  chartColorVar,
  chartPatternFill,
} from "@repo/smoothui/components/chart";
import {
  DEG,
  type PolarDitherOptions,
  radialNumberAt,
} from "@repo/smoothui/components/polar-chart";
import { arc as d3Arc } from "d3-shape";
import {
  seriesOpacity,
  useRadialChart,
  withRadialPart,
} from "./radial-context";
import { useRadialDither } from "./radial-dither";

export interface RadialRingBarProps {
  className?: string;
  /** Corner radius in pixels, or `round` for fully rounded ends. Defaults to 0. */
  cornerRadius?: number | "round";
  /** Fill the segments with ordered-dither cells over a faint tint, one pattern per series sized from the rings:
   * `angular` (default) ramps along the arc, sparse at the start and solid at the end; `radial` across the rings.
   * Wins over `fill` and the series `pattern`. */
  dither?: boolean | PolarDitherOptions;
  /** Opacity of the other rings while a ring is hovered. Defaults to 0.35. */
  fadedOpacity?: number;
  /** Paint of the segments instead of their roles, such as `url(#id)` of a `ChartDitherPattern` or
   * `PatternPreset`: one value for every series, or one per series `dataKey`. Replaces the series `pattern`. */
  fill?: string | Record<string, string>;
  /** Value mapped to the arc end. Defaults to the chart's value domain. */
  maxValue?: number;
  /** Gap in pixels between stacked segments, constant across the ring's width. Defaults to 0. */
  segmentGap?: number;
  /** Opacity of the other series while a legend item is hovered. Defaults to 0.2. */
  seriesFadedOpacity?: number;
  /** Faint full-arc track behind every ring. Defaults to true. */
  track?: boolean;
  /** Role of the track. Defaults to `foreground`. */
  trackColor?: ChartColor;
  /** Track opacity. Defaults to 0.06. */
  trackOpacity?: number;
}

function customFill(
  dataKey: string,
  fill: RadialRingBarProps["fill"],
): string | undefined {
  return typeof fill === "string" ? fill : fill?.[dataKey];
}

function segmentPaint(
  s: { color: ChartColor; dataKey: string; index: number; pattern?: unknown },
  fill: RadialRingBarProps["fill"],
): string {
  const custom = customFill(s.dataKey, fill);
  if (custom) {
    return custom;
  }
  return s.pattern
    ? chartColorAlpha(s.color, 0.3, s.index)
    : chartColorVar(s.color, s.index);
}

function RadialRingBarImpl({
  maxValue,
  cornerRadius = 0,
  segmentGap = 0,
  track = true,
  trackColor = "foreground",
  trackOpacity = 0.06,
  fadedOpacity = 0.35,
  seriesFadedOpacity = 0.2,
  dither,
  fill: fillProp,
  className,
}: RadialRingBarProps) {
  const chart = useRadialChart();
  const {
    data,
    series,
    startAngle,
    endAngle,
    hoveredIndex,
    binCount,
    revealProgress,
  } = chart;
  let bandInner = Number.POSITIVE_INFINITY;
  let bandOuter = 0;
  for (let ring = 0; ring < data.length; ring += 1) {
    const [inner, outer] = chart.ringBand(ring);
    bandInner = Math.min(bandInner, inner);
    bandOuter = Math.max(bandOuter, outer);
  }
  const dithered = useRadialDither(
    dither,
    "ring",
    { from: 0.15, kind: "angular", to: 1 },
    data.length > 0 ? [bandInner, bandOuter] : undefined,
  );
  const fill: RadialRingBarProps["fill"] = dither
    ? Object.fromEntries(
        series.map((s) => [s.dataKey, dithered.fillFor(s.dataKey) ?? ""]),
      )
    : fillProp;
  const stagger = binCount > 1 ? Math.min(0.15, 0.5 / binCount) : 0;
  const ringProgress = (i: number) => {
    const window = 1 - stagger * Math.max(0, binCount - 1);
    return Math.min(
      1,
      Math.max(0, (revealProgress - i * stagger) / Math.max(window, 1e-6)),
    );
  };
  const path = d3Arc<{
    inner: number;
    outer: number;
    start: number;
    end: number;
    corner: number;
    pad: number;
    padRadius: number;
  }>()
    .innerRadius((d) => d.inner)
    .outerRadius((d) => d.outer)
    .startAngle((d) => d.start)
    .endAngle((d) => d.end)
    .cornerRadius((d) => d.corner)
    .padAngle((d) => d.pad)
    .padRadius((d) => d.padRadius);

  return (
    <g data-slot="radial-ring-bar" className={className}>
      <defs>
        {dithered.defs}
        {series.map((s) =>
          s.pattern ? (
            <ChartPattern
              key={s.dataKey}
              id={`${chart.chartId}-ring-pattern-${s.index}`}
              preset={s.pattern}
              color={s.color}
            />
          ) : null,
        )}
      </defs>
      {data.map((row, ring) => {
        const [inner, outer] = chart.ringBand(ring);
        const thickness = outer - inner;
        const corner =
          cornerRadius === "round"
            ? thickness / 2
            : Math.min(cornerRadius, thickness / 2);
        const mid = (inner + outer) / 2;
        const progress = ringProgress(ring);
        const ringOpacity =
          hoveredIndex === null || hoveredIndex === ring ? 1 : fadedOpacity;
        let below = 0;
        return (
          <g
            // biome-ignore lint/suspicious/noArrayIndexKey: bins, notches and dots are positional slots; the index is their identity.
            key={ring}
            data-slot="radial-ring"
            data-ring={ring}
            opacity={ringOpacity}
          >
            {track ? (
              <path
                data-mark="ring-track"
                d={
                  path({
                    corner,
                    end: endAngle * DEG,
                    inner,
                    outer,
                    pad: 0,
                    padRadius: mid,
                    start: startAngle * DEG,
                  }) ?? ""
                }
                fill={chartColorVar(trackColor)}
                fillOpacity={trackOpacity}
              />
            ) : null}
            {series.map((s) => {
              const v = Math.max(0, radialNumberAt(row, s.dataKey) ?? 0);
              const a0 = chart.valueToAngle(below, maxValue);
              below += v;
              const a1 = chart.valueToAngle(below, maxValue);
              if (v <= 0) {
                return null;
              }
              const end = a0 + (a1 - a0) * progress;
              const d =
                path({
                  corner,
                  end: end * DEG,
                  inner,
                  outer,
                  pad: segmentGap > 0 ? segmentGap / mid : 0,
                  padRadius: mid,
                  start: a0 * DEG,
                }) ?? "";
              return (
                <g
                  key={s.dataKey}
                  data-series={s.dataKey}
                  opacity={seriesOpacity(
                    chart,
                    s.dataKey,
                    s.opacity,
                    seriesFadedOpacity,
                  )}
                >
                  <path
                    data-mark="ring-segment"
                    data-end-angle={a1}
                    d={d}
                    fill={segmentPaint(s, fill)}
                  />
                  {s.pattern && !customFill(s.dataKey, fill) ? (
                    <path
                      d={d}
                      fill={chartPatternFill(
                        `${chart.chartId}-ring-pattern-${s.index}`,
                      )}
                    />
                  ) : null}
                </g>
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

/** The layer of angular charts: one ring per bin, its series stacked end to end along the arc over a faint track. */
export const RadialRingBar = withRadialPart(RadialRingBarImpl, "svg");
