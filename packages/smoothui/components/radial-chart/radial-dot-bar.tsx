"use client";

import {
  type ChartColor,
  ChartPattern,
  type ChartPatternPreset,
  chartColorAlpha,
  chartColorVar,
  chartPatternFill,
} from "@repo/smoothui/components/chart";
import {
  createRadialScale,
  DEG,
  type PolarDitherOptions,
  polarDitherLit,
  polarTextAnchor,
  polarToCartesian,
  radialNumberAt,
  resolvePolarDither,
} from "@repo/smoothui/components/polar-chart";
import * as React from "react";
import {
  seriesOpacity,
  useRadialChart,
  withRadialPart,
} from "./radial-context";
import { RADIAL_DITHER_DEFAULTS } from "./radial-dither";

/** A pattern fill for the dots of one series (or `ghost`). */
export interface RadialDotPattern {
  /** Role behind the stripes. Defaults to transparent. */
  background?: ChartColor;
  /** Role of the stripes or dots. Defaults to the series colour. */
  color?: ChartColor;
  /** Pattern preset. Defaults to `diagonal-up`. */
  preset?: ChartPatternPreset;
  /** Ring width in pixels. Defaults to 1. */
  ringWidth?: number;
  /** Tile scale. Defaults to 1. */
  scale?: number;
  /** Ring around each dot so patterned dots read as circles; `none` hides it. Defaults to the pattern colour. */
  stroke?: ChartColor | "none";
  /** Stripe width in tile units. Defaults to 1. */
  strokeWidth?: number;
  /** `dot` sizes the tile to the dot, `chart` keeps one texture across the chart. Defaults to `dot`. */
  units?: "dot" | "chart";
}

export interface RadialDotBarProps {
  /** Callout labels outside a bin's tip. */
  annotations?: { index: number; label: string; color?: ChartColor }[];
  className?: string;
  /** Ordered dither with the dots as its cells: each dot is lit or left at the `tint` opacity by the Bayer
   * threshold of its row and column, so the ramp (dense at the tips, thinning toward the centre) reads at any dot
   * size. `cell` and `gap` do not apply. Each series draws as two paths, however many dots it has. Wins over `fill`
   * and `patterns`. */
  dither?: boolean | PolarDitherOptions;
  /** Dot diameter as a fraction of the row spacing. Defaults to 0.44. */
  dotSize?: number;
  /** Opacity of the other series while a legend item is hovered. Defaults to 0.2. */
  fadedOpacity?: number;
  /** Paint of the dots instead of their roles, such as `url(#id)` of a `ChartDitherPattern` or `PatternPreset`: one
   * value for every series, or one per series `dataKey`. Replaces `patterns` for those series. */
  fill?: string | Record<string, string>;
  /** Role of the ghost dots. Defaults to `foreground`. */
  ghostColor?: ChartColor;
  /** Comparison value drawn as ghost dots in future bins. */
  ghostDataKey?: string;
  /** Ghost dot diameter as a fraction of the row spacing. Defaults to 0.26. */
  ghostDotSize?: number;
  /** Ghost dot opacity. Defaults to 0.22. */
  ghostOpacity?: number;
  /** `grid` keeps dot density even; `columns` lines dots up in radial columns. Defaults to `grid`. */
  layout?: "grid" | "columns";
  /** Value mapped to the outermost row. Defaults to the chart scale, else the largest stack or ghost value. */
  maxValue?: number;
  /** Pattern fills keyed by series `dataKey` (`ghost` for the ghost dots). */
  patterns?: Record<string, ChartPatternPreset | RadialDotPattern>;
  /** Fraction of rows over which `rampFrom` series reach full opacity. Defaults to 0.5. */
  rampExtent?: number;
  /** Concentric rows across the value band. Defaults to 14. */
  rows?: number;
}

interface Dot {
  /** Column across the whole ring (bin and position in the bin), for the dither grid. */
  col: number;
  row: number;
  x: number;
  y: number;
}

/** Every dot as one SVG path of circles, each drawn as two half arcs. */
function dotsPath(dots: Dot[], r: number): string {
  if (r <= 0) {
    return "";
  }
  const rr = +r.toFixed(3);
  const dd = +(r * 2).toFixed(3);
  return dots
    .map(
      (d) =>
        `M${+(d.x - r).toFixed(3)} ${d.y}a${rr} ${rr} 0 1 0 ${dd} 0a${rr} ${rr} 0 1 0 -${dd} 0`,
    )
    .join("");
}

function RadialDotBarImpl({
  ghostDataKey,
  ghostColor = "foreground",
  ghostOpacity = 0.22,
  ghostDotSize = 0.26,
  maxValue,
  rows = 14,
  layout = "grid",
  dotSize = 0.44,
  rampExtent = 0.5,
  annotations,
  fadedOpacity = 0.2,
  patterns,
  dither,
  fill,
  className,
}: RadialDotBarProps) {
  const chart = useRadialChart();
  const {
    data,
    series,
    futureBins,
    innerRadius,
    outerRadius,
    binCount,
    radius,
    layout: ringLayout,
  } = chart;
  const rowCount = Math.max(1, Math.round(rows));
  const rowSpacing = (outerRadius - innerRadius) / rowCount;
  const binSpan =
    binCount > 0 ? Math.abs(chart.binEndAngle(0) - chart.binStartAngle(0)) : 0;

  const fallbackMax = Math.max(chart.stackedMax([ghostDataKey]), 1e-9);
  const scale = React.useMemo(() => {
    if (maxValue !== undefined) {
      return createRadialScale({
        innerRadius,
        maxValue,
        minValue: 0,
        outerRadius,
      });
    }
    return (v: number) => chart.valueScale(v, fallbackMax);
  }, [maxValue, innerRadius, outerRadius, chart, fallbackMax]);
  const rowsFor = (value: number) =>
    value <= 0
      ? 0
      : Math.min(
          rowCount,
          Math.max(1, Math.round((scale(value) - innerRadius) / rowSpacing)),
        );

  // Dots of one bin between two row counts.
  const columnsAt = (row: number) => {
    if (layout === "columns") {
      return Math.max(
        1,
        Math.floor(
          ((innerRadius + rowSpacing / 2) * binSpan * DEG) / rowSpacing,
        ),
      );
    }
    const r = innerRadius + (row + 0.5) * rowSpacing;
    return Math.max(1, Math.floor((r * binSpan * DEG) / rowSpacing));
  };
  const dotsIn = (bin: number, fromRow: number, toRow: number): Dot[] => {
    const out: Dot[] = [];
    const a0 = chart.binStartAngle(bin);
    for (let row = fromRow; row < toRow; row += 1) {
      const r = innerRadius + (row + 0.5) * rowSpacing;
      const cols = columnsAt(row);
      const usable = binSpan * 0.82;
      for (let c = 0; c < cols; c += 1) {
        const angle =
          a0 +
          binSpan * 0.09 +
          (cols === 1 ? usable / 2 : (usable * (c + 0.5)) / cols);
        const p = polarToCartesian(angle, r);
        out.push({ col: bin * cols + c, row, x: p.x, y: p.y });
      }
    }
    return out;
  };

  const resolvePattern = (key: string): RadialDotPattern | undefined => {
    const raw = patterns?.[key];
    if (!raw) {
      return;
    }
    return typeof raw === "string" ? { preset: raw } : raw;
  };
  const dotDiameter = dotSize * rowSpacing;
  const patternDefs: React.ReactNode[] = [];
  const patternFor = (key: string, fallback: ChartColor) => {
    const p = resolvePattern(key);
    if (!p) {
      return null;
    }
    const id = `${chart.chartId}-dots-${key.replace(/[^a-zA-Z0-9_-]/g, "")}`;
    const base = p.scale ?? 1;
    const scaleFactor =
      p.units === "chart"
        ? base
        : base *
          Math.max(
            0.4,
            (key === "ghost" ? ghostDotSize * rowSpacing : dotDiameter) / 8,
          );
    patternDefs.push(
      <ChartPattern
        key={id}
        id={id}
        preset={p.preset ?? "diagonal-up"}
        color={p.color ?? fallback}
        scale={scaleFactor}
        strokeWidth={p.strokeWidth ?? 1}
        tileBackground={p.background}
      />,
    );
    return {
      fill: chartPatternFill(id),
      ringWidth: p.ringWidth ?? 1,
      stroke:
        p.stroke === "none"
          ? undefined
          : chartColorVar(p.stroke ?? p.color ?? fallback),
    };
  };

  const ditherOptions = resolvePolarDither(dither, {
    ...RADIAL_DITHER_DEFAULTS,
    tint: 0.22,
  });
  const seriesLayers = series.map((s) => {
    const custom = typeof fill === "string" ? fill : fill?.[s.dataKey];
    const pattern = custom
      ? { fill: custom, ringWidth: 0, stroke: undefined }
      : patternFor(s.dataKey, s.color);
    const dots: Dot[] = [];
    data.forEach((row, bin) => {
      if (futureBins[bin]) {
        return;
      }
      let below = 0;
      for (const other of series) {
        if (other.dataKey === s.dataKey) {
          break;
        }
        below += Math.max(0, radialNumberAt(row, other.dataKey) ?? 0);
      }
      const v = Math.max(0, radialNumberAt(row, s.dataKey) ?? 0);
      const from = rowsFor(below);
      const to = rowsFor(below + v);
      dots.push(...dotsIn(bin, from, to));
    });
    return { custom, dots, pattern, s };
  });
  const ghostPattern = ghostDataKey ? patternFor("ghost", ghostColor) : null;
  const ghostDots: Dot[] = [];
  if (ghostDataKey) {
    data.forEach((row, bin) => {
      if (!futureBins[bin]) {
        return;
      }
      const v = radialNumberAt(row, ghostDataKey);
      if (v === null) {
        return;
      }
      ghostDots.push(...dotsIn(bin, 0, rowsFor(v)));
    });
  }
  const rampRows = Math.max(1, rampExtent * rowCount);

  return (
    <g
      data-slot="radial-dot-bar"
      className={className}
      clipPath={`url(#${chart.revealClipId})`}
    >
      {patternDefs.length > 0 && <defs>{patternDefs}</defs>}
      {ghostDataKey ? (
        <g data-slot="radial-dot-ghost" opacity={ghostOpacity}>
          {ghostDots.map((d, i) => (
            <circle
              // biome-ignore lint/suspicious/noArrayIndexKey: bins, notches and dots are positional slots; the index is their identity.
              key={i}
              data-mark="ghost-dot"
              cx={d.x}
              cy={d.y}
              r={(ghostDotSize * rowSpacing) / 2}
              fill={ghostPattern?.fill ?? chartColorVar(ghostColor)}
              stroke={ghostPattern?.stroke}
              strokeWidth={ghostPattern ? ghostPattern.ringWidth : undefined}
            />
          ))}
        </g>
      ) : null}
      {seriesLayers.map(({ s, dots, pattern, custom }) => {
        const paint = chartColorVar(s.color, s.index);
        if (ditherOptions) {
          const role = ditherOptions.color ?? s.color;
          const lit: Dot[] = [];
          const unlit: Dot[] = [];
          for (const d of dots) {
            const t = (d.row + 0.5) / rowCount;
            (polarDitherLit(ditherOptions, t, d.col, d.row) ? lit : unlit).push(
              d,
            );
          }
          return (
            <g
              key={s.dataKey}
              data-series={s.dataKey}
              opacity={seriesOpacity(chart, s.dataKey, s.opacity, fadedOpacity)}
            >
              {ditherOptions.tint > 0 ? (
                <path
                  d={dotsPath(unlit, dotDiameter / 2)}
                  data-count={unlit.length}
                  data-mark="dots-dither-off"
                  fill={chartColorAlpha(role, ditherOptions.tint, s.index)}
                />
              ) : null}
              <path
                d={dotsPath(lit, dotDiameter / 2)}
                data-count={lit.length}
                data-mark="dots"
                fill={chartColorVar(role, s.index)}
              />
            </g>
          );
        }
        if (custom) {
          // One shape per series: a pattern fill is painted once, not once per dot.
          return (
            <g
              key={s.dataKey}
              data-series={s.dataKey}
              opacity={seriesOpacity(chart, s.dataKey, s.opacity, fadedOpacity)}
            >
              <path
                data-count={dots.length}
                data-mark="dots"
                d={dotsPath(dots, dotDiameter / 2)}
                fill={custom}
              />
            </g>
          );
        }
        return (
          <g
            key={s.dataKey}
            data-series={s.dataKey}
            opacity={seriesOpacity(chart, s.dataKey, s.opacity, fadedOpacity)}
          >
            {dots.map((d, i) => {
              const ramp =
                s.rampFrom >= 1
                  ? 1
                  : s.rampFrom +
                    (1 - s.rampFrom) * Math.min(1, d.row / rampRows);
              return (
                <circle
                  // biome-ignore lint/suspicious/noArrayIndexKey: bins, notches and dots are positional slots; the index is their identity.
                  key={i}
                  data-mark="dot"
                  cx={d.x}
                  cy={d.y}
                  r={dotDiameter / 2}
                  fill={pattern?.fill ?? paint}
                  fillOpacity={ramp}
                  stroke={pattern?.stroke}
                  strokeWidth={pattern ? pattern.ringWidth : undefined}
                />
              );
            })}
          </g>
        );
      })}
      {annotations?.map((note) => {
        if (note.index < 0 || note.index >= binCount) {
          return null;
        }
        const angle = chart.binAngle(note.index);
        const total = series.reduce(
          (sum, s) =>
            sum + Math.max(0, radialNumberAt(data[note.index], s.dataKey) ?? 0),
          0,
        );
        const tip = polarToCartesian(
          angle,
          Math.min(outerRadius, scale(total)) + 4,
        );
        const end = polarToCartesian(angle, ringLayout.scrubberOuter * radius);
        const paint = note.color
          ? chartColorVar(note.color)
          : chartColorVar("foreground");
        return (
          <g key={`${note.index}-${note.label}`} data-mark="annotation">
            <line
              x1={tip.x}
              y1={tip.y}
              x2={end.x}
              y2={end.y}
              stroke={paint}
              strokeWidth={1}
              strokeOpacity={0.6}
            />
            <text
              x={end.x}
              y={end.y}
              dy={end.y < 0 ? "-0.4em" : "1em"}
              textAnchor={polarTextAnchor(end.x, 1)}
              fill={paint}
              className="font-medium text-xs tabular-nums"
            >
              {note.label}
            </text>
          </g>
        );
      })}
    </g>
  );
}

/** Each bin as a stacked column of dots on concentric rows, innermost series first. */
export const RadialDotBar = withRadialPart(RadialDotBarImpl, "svg");
