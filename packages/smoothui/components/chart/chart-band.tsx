"use client";

import { area as d3Area, line as d3Line } from "d3-shape";
import * as React from "react";
import { FadeMask, hasFade } from "./chart-annotation-shared";
import { type ChartColor, chartColorVar } from "./chart-colors";
import { type ChartDatum, useChart, withChartRole } from "./chart-context";
import { type ChartCurve, resolveCurve } from "./chart-curves";
import { useTweenedNumbers } from "./chart-motion";
import {
  ChartPattern,
  type ChartPatternPreset,
  chartPatternFill,
  useChartId,
} from "./chart-patterns";

export interface BollingerOptions {
  /** Numeric key to compute the bands for. */
  dataKey: string;
  /** Key written for the lower band. Defaults to `${dataKey}Lower`. */
  lowerKey?: string;
  /** Key written for the moving average. Defaults to `${dataKey}Sma`. */
  middleKey?: string;
  /** Valid rows the window needs before a value is written. Defaults to `period`. */
  minPeriods?: number;
  /** Standard deviations above and below the moving average. Defaults to 2. */
  multiplier?: number;
  /** Rolling window length, in rows. Defaults to 20. */
  period?: number;
  /** Key written for the upper band. Defaults to `${dataKey}Upper`. */
  upperKey?: string;
}

/** A raw cell as a number: blank cells become NaN. */
function rawToNumber(raw: unknown): number {
  if (typeof raw === "number") {
    return raw;
  }
  if (raw === null || raw === undefined || raw === "") {
    return Number.NaN;
  }
  return Number(raw);
}

/**
 * New rows with a rolling simple moving average and the bands `multiplier` population standard deviations around it.
 * Rows whose window holds fewer than `minPeriods` numeric values get `null` for all three keys. The input is left
 * untouched.
 */
export function withBollingerBands<T extends ChartDatum>(
  data: T[],
  options: BollingerOptions,
): (T & ChartDatum)[] {
  const {
    dataKey,
    period = 20,
    multiplier = 2,
    minPeriods = period,
    upperKey = `${dataKey}Upper`,
    lowerKey = `${dataKey}Lower`,
    middleKey = `${dataKey}Sma`,
  } = options;
  const size = Math.max(1, Math.floor(period));
  return data.map((row, i) => {
    const window: number[] = [];
    for (let j = Math.max(0, i - size + 1); j <= i; j += 1) {
      const raw = data[j][dataKey];
      const n = rawToNumber(raw);
      if (Number.isFinite(n)) {
        window.push(n);
      }
    }
    if (window.length < Math.max(1, minPeriods)) {
      return { ...row, [upperKey]: null, [lowerKey]: null, [middleKey]: null };
    }
    const mean = window.reduce((s, v) => s + v, 0) / window.length;
    const variance =
      window.reduce((s, v) => s + (v - mean) ** 2, 0) / window.length;
    const sd = Math.sqrt(variance);
    return {
      ...row,
      [upperKey]: mean + multiplier * sd,
      [lowerKey]: mean - multiplier * sd,
      [middleKey]: mean,
    };
  });
}

/** Look of one edge of the band; every field falls back to the band's shared stroke props. */
export interface BandStrokeProps {
  stroke?: ChartColor;
  strokeDasharray?: string;
  strokeOpacity?: number;
  strokeWidth?: number;
}

/** Sides of the band that fade to transparent. */
export type BandFadeEdges =
  | boolean
  | "left"
  | "right"
  | { top?: boolean; right?: boolean; bottom?: boolean; left?: boolean };

/**
 * @description A shaded range between two values for each category, such as a confidence interval or a normal range, drawn behind or in front of the series.
 * @whenToUse Showing uncertainty or an expected range around a line.
 */
export interface ChartBandProps {
  /** Draw with the chart's reveal. Defaults to true. */
  animate?: boolean;
  className?: string;
  /** Curve name or d3 curve; match the `Line`. Defaults to `monotone`. */
  curve?: ChartCurve;
  /** Fade fill and edges at these sides. Defaults to false. */
  fadeEdges?: BandFadeEdges;
  /** Fraction (0–0.5) of the width or height each fade covers. Defaults to 0.15. */
  fadeSize?: number;
  /** Role of the band. Defaults to `chart-1`. */
  fill?: ChartColor;
  /** Solid opacity, or gradient opacity at the upper edge. Defaults to 0.15. */
  fillOpacity?: number;
  /** Defaults to `solid`. */
  fillType?: "solid" | "gradient" | "pattern";
  /** Gradient opacity at the lower edge. Defaults to 0. */
  gradientToOpacity?: number;
  /** Name in the tooltip row. Defaults to `"lowerKey – upperKey"`, or the key when both edges share it. */
  label?: string;
  /** Key of the lower edge. */
  lowerKey: string;
  /** Override the lower edge, or `false` to hide it. */
  lowerStroke?: BandStrokeProps | false;
  /** Role where `upperKey` drops below `lowerKey` (the series cross). */
  negativeFill?: ChartColor;
  /** Pattern for `fillType="pattern"`. Defaults to `diagonal-up`. */
  pattern?: ChartPatternPreset;
  /** Role of the pattern. Defaults to `fill`. */
  patternColor?: ChartColor;
  /** Opacity of the pattern. Defaults to 1. */
  patternOpacity?: number;
  patternScale?: number;
  patternStrokeWidth?: number;
  /** Add a `low – high` row to the tooltip. Defaults to true. */
  showInTooltip?: boolean;
  /** Role of both edges. Defaults to `fill`. */
  stroke?: ChartColor;
  strokeDasharray?: string;
  /** Defaults to 1. */
  strokeOpacity?: number;
  /** Width of both edges; 0 hides them. Defaults to 1. */
  strokeWidth?: number;
  /** Key of the upper edge. */
  upperKey: string;
  /** Override the upper edge, or `false` to hide it. */
  upperStroke?: BandStrokeProps | false;
  /** Value axis. Defaults to `left`. */
  yAxisId?: string;
}

interface BandPoint {
  defined: boolean;
  lower: number;
  upper: number;
  x: number;
}

function resolveSides(fade: BandFadeEdges | undefined) {
  if (!fade) {
    return { bottom: false, left: false, right: false, top: false };
  }
  if (fade === true) {
    return { bottom: true, left: true, right: true, top: true };
  }
  if (fade === "left") {
    return { bottom: false, left: true, right: false, top: false };
  }
  if (fade === "right") {
    return { bottom: false, left: false, right: true, top: false };
  }
  return {
    bottom: !!fade.bottom,
    left: !!fade.left,
    right: !!fade.right,
    top: !!fade.top,
  };
}

function toNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") {
    return null;
  }
  const n = typeof raw === "number" ? raw : Number(raw);
  return Number.isFinite(n) ? n : null;
}

function ChartBandImpl({
  upperKey,
  lowerKey,
  yAxisId = "left",
  curve,
  fill = "chart-1",
  negativeFill,
  fillType = "solid",
  fillOpacity = 0.15,
  gradientToOpacity = 0,
  pattern = "diagonal-up",
  patternColor,
  patternScale,
  patternStrokeWidth,
  patternOpacity = 1,
  stroke,
  strokeWidth = 1,
  strokeDasharray,
  strokeOpacity = 1,
  upperStroke,
  lowerStroke,
  fadeEdges = false,
  fadeSize = 0.15,
  animate = true,
  className,
}: ChartBandProps) {
  const chart = useChart();
  const id = useChartId("band");
  const curveFn = resolveCurve(curve);
  const scale = chart.valueScale(yAxisId);

  const target = React.useMemo(() => {
    const upper: number[] = [];
    const lower: number[] = [];
    const defined: boolean[] = [];
    for (const row of chart.data) {
      const u = toNumber(row[upperKey]);
      const l = toNumber(row[lowerKey]);
      defined.push(u !== null && l !== null);
      upper.push(u ?? 0);
      lower.push(l ?? 0);
    }
    return { defined, lower, upper };
  }, [chart.data, upperKey, lowerKey]);
  const tweened = useTweenedNumbers(
    [...target.upper, ...target.lower],
    chart.motion.replace,
  );
  const n = target.upper.length;
  const vertical = chart.orientation === "vertical";

  const points: BandPoint[] = target.upper.map((_, i) => {
    const u = tweened[i] ?? target.upper[i];
    const l = tweened[n + i] ?? target.lower[i];
    return {
      defined: target.defined[i],
      lower: scale(l),
      upper: scale(u),
      x: chart.categoryAt(i),
    };
  });
  const ok = (p: BandPoint) =>
    p.defined &&
    Number.isFinite(p.x) &&
    Number.isFinite(p.upper) &&
    Number.isFinite(p.lower);

  // Vertical charts: category along x, values along y. Horizontal charts swap the axes.
  const bandArea = vertical
    ? d3Area<BandPoint>()
        .defined(ok)
        .x((p) => p.x)
        .y0((p) => p.lower)
        .y1((p) => p.upper)
        .curve(curveFn)
    : d3Area<BandPoint>()
        .defined(ok)
        .y((p) => p.x)
        .x0((p) => p.lower)
        .x1((p) => p.upper)
        .curve(curveFn);
  const edgeLine = (edge: "upper" | "lower") =>
    (vertical
      ? d3Line<BandPoint>()
          .defined(ok)
          .x((p) => p.x)
          .y((p) => p[edge])
          .curve(curveFn)
      : d3Line<BandPoint>()
          .defined(ok)
          .y((p) => p.x)
          .x((p) => p[edge])
          .curve(curveFn))(points) ?? "";
  const d = bandArea(points) ?? "";

  // Clip regions on either side of the lower edge, for the negative fill.
  const outerLow = vertical ? -chart.margin.top - 4 : -chart.margin.left - 4;
  const outerHigh = vertical ? chart.height + 4 : chart.width + 4;
  const sideOfLower = (towards: number) =>
    (vertical
      ? d3Area<BandPoint>()
          .defined(ok)
          .x((p) => p.x)
          .y0(() => towards)
          .y1((p) => p.lower)
          .curve(curveFn)
      : d3Area<BandPoint>()
          .defined(ok)
          .y((p) => p.x)
          .x0(() => towards)
          .x1((p) => p.lower)
          .curve(curveFn))(points) ?? "";
  // "Above" the lower edge means higher values: smaller y on a vertical chart, larger x on a horizontal one.
  const positiveSide = vertical ? outerLow : outerHigh;
  const negativeSide = vertical ? outerHigh : outerLow;

  const usable = points.filter(ok);
  const minV = usable.length
    ? Math.min(...usable.map((p) => Math.min(p.upper, p.lower)))
    : 0;
  const maxV = usable.length
    ? Math.max(...usable.map((p) => Math.max(p.upper, p.lower)))
    : 0;
  const sides = resolveSides(fadeEdges);
  const size = Math.min(0.5, Math.max(0, fadeSize));
  const catFade = { end: sides.right ? size : 0, start: sides.left ? size : 0 };
  const valFade = vertical
    ? { end: sides.bottom ? size : 0, start: sides.top ? size : 0 }
    : { end: sides.top ? size : 0, start: sides.bottom ? size : 0 };
  const catLen = vertical ? chart.innerWidth : chart.innerHeight;
  const pad = Math.max(strokeWidth, 1) * 2;

  const paintFor = (role: ChartColor, key: string) => {
    if (fillType === "gradient") {
      return `url(#${id}-${key}-gradient)`;
    }
    if (fillType === "pattern") {
      return chartPatternFill(`${id}-${key}-pattern`);
    }
    return chartColorVar(role);
  };
  const fillDefs = (role: ChartColor, key: string) => {
    if (fillType === "pattern") {
      return (
        <ChartPattern
          key={key}
          id={`${id}-${key}-pattern`}
          preset={pattern}
          color={patternColor ?? role}
          scale={patternScale}
          strokeWidth={patternStrokeWidth}
          opacity={patternOpacity}
        />
      );
    }
    return fillType === "gradient" ? (
      <linearGradient
        key={key}
        id={`${id}-${key}-gradient`}
        {...(vertical
          ? { x1: 0, x2: 0, y1: 0, y2: 1 }
          : { x1: 1, x2: 0, y1: 0, y2: 0 })}
      >
        <stop
          offset="0"
          stopColor={chartColorVar(role)}
          stopOpacity={fillOpacity}
        />
        <stop
          offset="1"
          stopColor={chartColorVar(role)}
          stopOpacity={gradientToOpacity}
        />
      </linearGradient>
    ) : null;
  };
  const areaOpacity = fillType === "solid" ? fillOpacity : 1;

  const edgeStyle = (override: BandStrokeProps | false | undefined) => {
    if (override === false) {
      return null;
    }
    const width = override?.strokeWidth ?? strokeWidth;
    if (width <= 0) {
      return null;
    }
    return {
      stroke: chartColorVar(override?.stroke ?? stroke ?? fill),
      strokeDasharray: override?.strokeDasharray ?? strokeDasharray,
      strokeOpacity: override?.strokeOpacity ?? strokeOpacity,
      strokeWidth: width,
    };
  };
  const upperStyle = edgeStyle(upperStroke);
  const lowerStyle = edgeStyle(lowerStroke);
  const catMask = hasFade(catFade);
  const valMask = hasFade(valFade) && maxV > minV;

  return (
    <g
      data-slot="chart-band"
      data-series={`${lowerKey}:${upperKey}`}
      className={className}
      pointerEvents="none"
      clipPath={animate ? `url(#${chart.revealClipId})` : undefined}
    >
      <defs>
        {fillDefs(fill, "pos")}
        {negativeFill ? fillDefs(negativeFill, "neg") : null}
        {negativeFill ? (
          <>
            <clipPath id={`${id}-pos-clip`}>
              <path d={sideOfLower(positiveSide)} />
            </clipPath>
            <clipPath id={`${id}-neg-clip`}>
              <path d={sideOfLower(negativeSide)} />
            </clipPath>
          </>
        ) : null}
        {catMask && (
          <FadeMask
            id={`${id}-cat`}
            x={vertical ? 0 : outerLow}
            y={vertical ? outerLow : 0}
            width={vertical ? catLen : outerHigh - outerLow}
            height={vertical ? outerHigh - outerLow : catLen}
            direction={vertical ? "horizontal" : "vertical"}
            fade={catFade}
          />
        )}
        {valMask ? (
          <FadeMask
            id={`${id}-val`}
            x={vertical ? -pad : minV - pad}
            y={vertical ? minV - pad : -pad}
            width={
              vertical ? chart.innerWidth + pad * 2 : maxV - minV + pad * 2
            }
            height={
              vertical ? maxV - minV + pad * 2 : chart.innerHeight + pad * 2
            }
            direction={vertical ? "vertical" : "horizontal"}
            fade={valFade}
          />
        ) : null}
      </defs>
      <g mask={catMask ? `url(#${id}-cat)` : undefined}>
        <g mask={valMask ? `url(#${id}-val)` : undefined}>
          <path
            data-mark="band"
            d={d}
            fill={paintFor(fill, "pos")}
            fillOpacity={areaOpacity}
            clipPath={negativeFill ? `url(#${id}-pos-clip)` : undefined}
          />
          {negativeFill ? (
            <path
              data-mark="band-negative"
              d={d}
              fill={paintFor(negativeFill, "neg")}
              fillOpacity={areaOpacity}
              clipPath={`url(#${id}-neg-clip)`}
            />
          ) : null}
          {upperStyle && (
            <path
              data-mark="band-upper"
              d={edgeLine("upper")}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              {...upperStyle}
            />
          )}
          {lowerStyle && (
            <path
              data-mark="band-lower"
              d={edgeLine("lower")}
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              {...lowerStyle}
            />
          )}
        </g>
      </g>
    </g>
  );
}

/**
 * The shaded range between two keys on every row: a min/max range, a forecast interval, Bollinger bands or the gap
 * between two lines. Place it before the `Line`s so they draw on top. Both edges widen the value domain.
 */
export const ChartBand = withChartRole(ChartBandImpl, {
  extentProps: ["upperKey", "lowerKey"],
  series: "band",
  stackable: false,
});
