"use client";

import {
  categoryLength,
  categoryPixelOf,
  categoryStep,
  FadeMask,
  hasFade,
  isContinuous,
  valueLength,
} from "./chart-annotation-shared";
import {
  type ChartColor,
  chartColorAlpha,
  chartColorVar,
} from "./chart-colors";
import { useChart, withChartRole } from "./chart-context";
import type { ChartXValue } from "./chart-format";
import {
  ChartPattern,
  type ChartPatternPreset,
  chartPatternFill,
  useChartId,
} from "./chart-patterns";

/**
 * @description A shaded region between two categories or two values, with a label, such as a holiday period or a target zone.
 * @whenToUse Marking a range of the plot that changes how its data reads.
 */
export interface ChartReferenceAreaProps {
  className?: string;
  /** Fade fill and edges at the left and right. Defaults to true. */
  fadeEdges?: boolean;
  /** Fade size as a percentage of the plot width per edge (0–45). Defaults to 10. */
  fadeEdgesLength?: number;
  /** Role of the fill. Unset draws a soft comparison wash. */
  fill?: ChartColor;
  /** Fill opacity of a set `fill`. Defaults to 0.12. */
  fillOpacity?: number;
  /** `hidden` clamps the band to the plot when a bound is outside the domain. Defaults to `hidden`. */
  ifOverflow?: "hidden" | "visible";
  /** Role of the bracket marks. Defaults to `stroke`, else the foreground role. */
  markerColor?: ChartColor;
  /** Bracket size in pixels. Defaults to 6. */
  markerSize?: number;
  /** Pattern inside the band instead of the flat fill. Defaults to `none`. */
  pattern?: ChartPatternPreset | "none";
  /** Role of the pattern. Defaults to `fill`, else the comparison role. */
  patternColor?: ChartColor;
  patternScale?: number;
  patternStrokeWidth?: number;
  /** Role painted under the pattern in each tile. */
  patternTileBackground?: ChartColor;
  /** Inward bracket marks at the centre of the edges. Defaults to false. */
  showMarkers?: boolean;
  /** Role of the edge lines. No edges when unset. */
  stroke?: ChartColor;
  /** Dash pattern for `dashed`. Defaults to `"4 4"`. */
  strokeDasharray?: string;
  /** Edge style. Defaults to `solid`. */
  strokeStyle?: "solid" | "dashed";
  /** Edge width. Defaults to 1. */
  strokeWidth?: number;
  /** Start category (a date, number or label; on band scales the whole column). Omit for the plot start. */
  x1?: ChartXValue;
  /** End category. Omit for the plot end. */
  x2?: ChartXValue;
  /** Lower value bound. Omit it to extend the band to the bottom of the plot. */
  y1?: number;
  /** Upper value bound. Omit it to extend the band to the top of the plot. */
  y2?: number;
  /** Value axis. Defaults to `left`. */
  yAxisId?: string;
}

function ChartReferenceAreaImpl({
  y1,
  y2,
  x1,
  x2,
  yAxisId = "left",
  fill,
  fillOpacity = 0.12,
  pattern = "none",
  patternColor,
  patternScale,
  patternStrokeWidth,
  patternTileBackground,
  stroke,
  strokeWidth = 1,
  strokeStyle = "solid",
  strokeDasharray = "4 4",
  fadeEdges = true,
  fadeEdgesLength = 10,
  showMarkers = false,
  markerColor,
  markerSize = 6,
  ifOverflow = "hidden",
  className,
}: ChartReferenceAreaProps) {
  const chart = useChart();
  const id = useChartId("reference-area");
  const scale = chart.valueScale(yAxisId);
  const vLen = valueLength(chart);
  const cLen = categoryLength(chart);
  const vertical = chart.orientation === "vertical";

  // Value span, in pixels along the value axis (top/left first).
  const lowValue = y1 === undefined ? undefined : Math.min(y1, y2 ?? y1);
  const highValue = y2 === undefined ? undefined : Math.max(y2, y1 ?? y2);
  // On a vertical chart the value axis grows upwards (pixel 0 at the top).
  const valueEdge = (value: number | undefined, fallback: "low" | "high") => {
    if (value === undefined) {
      const atBottom = fallback === "low" ? vertical : !vertical;
      return atBottom ? vLen : 0;
    }
    return scale(value);
  };
  let vA = valueEdge(lowValue, "low");
  let vB = valueEdge(highValue, "high");
  if (vA > vB) {
    [vA, vB] = [vB, vA];
  }

  // Category span.
  const step = categoryStep(chart);
  const half = isContinuous(chart) ? 0 : step / 2;
  let cA = x1 === undefined ? 0 : categoryPixelOf(chart, x1) - half;
  let cB = x2 === undefined ? cLen : categoryPixelOf(chart, x2) + half;
  if (cA > cB) {
    [cA, cB] = [cB, cA];
  }

  if (ifOverflow === "hidden") {
    vA = Math.max(0, vA);
    vB = Math.min(vLen, vB);
    cA = Math.max(0, cA);
    cB = Math.min(cLen, cB);
  }
  if (![vA, vB, cA, cB].every(Number.isFinite) || vB <= vA || cB <= cA) {
    return null;
  }

  const rect = vertical
    ? { height: vB - vA, width: cB - cA, x: cA, y: vA }
    : { height: cB - cA, width: vB - vA, x: vA, y: cA };
  const fadeSize = fadeEdges
    ? Math.min(45, Math.max(0, fadeEdgesLength)) / 100
    : 0;
  const fade = { end: fadeSize, start: fadeSize };
  const usePattern = pattern !== "none";
  const flatFill = fill
    ? chartColorAlpha(fill, fillOpacity)
    : chartColorAlpha("comparison", 0.08);
  const edgePaint = stroke ? chartColorVar(stroke) : undefined;
  const dash = strokeStyle === "dashed" ? strokeDasharray : undefined;
  const bracketPaint = chartColorVar(markerColor ?? stroke ?? "foreground");

  // Edges run along the category axis at both value bounds.
  const edges = vertical
    ? [
        { x1: rect.x, x2: rect.x + rect.width, y1: rect.y, y2: rect.y },
        {
          x1: rect.x,
          x2: rect.x + rect.width,
          y1: rect.y + rect.height,
          y2: rect.y + rect.height,
        },
      ]
    : [
        { x1: rect.x, x2: rect.x, y1: rect.y, y2: rect.y + rect.height },
        {
          x1: rect.x + rect.width,
          x2: rect.x + rect.width,
          y1: rect.y,
          y2: rect.y + rect.height,
        },
      ];

  const s = markerSize;
  const brackets = vertical
    ? (() => {
        const cx = rect.x + rect.width / 2;
        return [
          `M${cx - s},${rect.y} L${cx},${rect.y + s} L${cx + s},${rect.y}`,
          `M${cx - s},${rect.y + rect.height} L${cx},${rect.y + rect.height - s} L${cx + s},${rect.y + rect.height}`,
        ];
      })()
    : (() => {
        const cy = rect.y + rect.height / 2;
        return [
          `M${rect.x},${cy - s} L${rect.x + s},${cy} L${rect.x},${cy + s}`,
          `M${rect.x + rect.width},${cy - s} L${rect.x + rect.width - s},${cy} L${rect.x + rect.width},${cy + s}`,
        ];
      })();

  return (
    <g
      data-slot="chart-reference-area"
      className={className}
      pointerEvents="none"
    >
      <defs>
        {usePattern && (
          <ChartPattern
            id={`${id}-pattern`}
            preset={pattern}
            color={patternColor ?? fill ?? "comparison"}
            scale={patternScale}
            strokeWidth={patternStrokeWidth}
            tileBackground={patternTileBackground}
          />
        )}
        {hasFade(fade) && (
          <FadeMask
            id={`${id}-fade`}
            x={rect.x}
            y={rect.y - strokeWidth}
            width={rect.width}
            height={rect.height + strokeWidth * 2}
            direction={vertical ? "horizontal" : "vertical"}
            fade={fade}
          />
        )}
      </defs>
      <g mask={hasFade(fade) ? `url(#${id}-fade)` : undefined}>
        <rect
          data-mark="reference-area"
          {...rect}
          fill={usePattern ? chartPatternFill(`${id}-pattern`) : flatFill}
        />
        {edgePaint
          ? edges.map((e, i) => (
              <line
                // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no identity of their own.
                key={i}
                data-mark="reference-area-edge"
                {...e}
                stroke={edgePaint}
                strokeWidth={strokeWidth}
                strokeDasharray={dash}
                shapeRendering="crispEdges"
              />
            ))
          : null}
      </g>
      {showMarkers
        ? brackets.map((d, i) => (
            <path
              // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no identity of their own.
              key={i}
              data-mark="reference-area-marker"
              d={d}
              fill="none"
              stroke={bracketPaint}
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))
        : null}
    </g>
  );
}

/**
 * A shaded band between two values (a target range, a threshold) and, optionally, between two categories. Sits behind
 * the series.
 */
export const ChartReferenceArea = withChartRole(ChartReferenceAreaImpl, {});
