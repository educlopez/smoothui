"use client";

import {
  categoryPixelOf,
  fadeInStyle,
  rowIndexOf,
  useRevealed,
} from "./chart-annotation-shared";
import { CHART_CHROME, type ChartColor, chartColorVar } from "./chart-colors";
import { useChart, withChartRole } from "./chart-context";
import type { ChartXValue } from "./chart-format";

export type ChartCalloutDirection =
  | "up-left"
  | "up-right"
  | "down-left"
  | "down-right"
  | "up"
  | "down"
  | "left"
  | "right";

/**
 * @description A label pinned to one point of the chart with a leader line, for a note that explains a peak or an event.
 * @whenToUse One or two annotations the reader must not miss. More than that belongs in a list beside the chart.
 */
export interface ChartCalloutProps {
  className?: string;
  /** Role of the marker, leader and label. Defaults to `foreground`. */
  color?: ChartColor;
  /** Series to read the value from at `x`. Defaults to the chart's first series when `y` is omitted. */
  dataKey?: string;
  /** Where the label sits relative to the point. Defaults to `up-left`. */
  direction?: ChartCalloutDirection;
  /** Fill the marker instead of drawing it hollow. Defaults to false. */
  filled?: boolean;
  /** Mirror horizontally when the label would leave the plot. Defaults to true. */
  flip?: boolean;
  /** Label size in pixels. Defaults to 12. */
  fontSize?: number;
  /** Label text. */
  label: string;
  /** Role of the label. Defaults to `color`. */
  labelColor?: ChartColor;
  /** Leader length in pixels. Defaults to 28. */
  length?: number;
  /** Shape on the point. Defaults to `square`. */
  marker?: "square" | "circle" | "diamond" | "none";
  /** Marker size in pixels. Defaults to 7. */
  markerSize?: number;
  /** Horizontal run after a diagonal leader, in pixels. Defaults to 0. */
  shelf?: number;
  /** Dash pattern of the leader. */
  strokeDasharray?: string;
  /** Category of the point: a date on time axes, the label on a bar chart. */
  x: ChartXValue;
  /** Value of the point. Omit it to read it from `dataKey` (or the first series) at `x`. */
  y?: number;
  /** Value axis. Defaults to `left`. */
  yAxisId?: string;
}

const VECTORS: Record<ChartCalloutDirection, [number, number]> = {
  down: [0, 1],
  "down-left": [-1, 1],
  "down-right": [1, 1],
  left: [-1, 0],
  right: [1, 0],
  up: [0, -1],
  "up-left": [-1, -1],
  "up-right": [1, -1],
};

const CHAR_WIDTH = 0.6;
const LABEL_GAP = 4;

function ChartCalloutImpl({
  x,
  y,
  dataKey,
  yAxisId = "left",
  label,
  direction = "up-left",
  flip = true,
  length = 28,
  shelf = 0,
  marker = "square",
  markerSize = 7,
  filled = false,
  color = "foreground",
  labelColor,
  fontSize = 12,
  strokeDasharray,
  className,
}: ChartCalloutProps) {
  const chart = useChart();
  const revealed = useRevealed(chart);
  const index = rowIndexOf(chart, x);
  let value = y;
  // Without `y` or `dataKey` the callout reads the first series, so `x` and `label` alone are enough.
  const key = dataKey ?? chart.series[0]?.key;
  if (value === undefined && key && index !== -1) {
    const series = chart.seriesFor(key);
    const edge =
      chart.stacked && series?.stackable ? chart.stackOf(key, index) : null;
    value = edge ? edge[1] : (chart.valueOf(key, index) ?? undefined);
  }
  if (value === undefined || chart.orientation !== "vertical") {
    return null;
  }
  const px = index === -1 ? categoryPixelOf(chart, x) : chart.categoryAt(index);
  const py = chart.valueScale(yAxisId)(value);
  if (!(Number.isFinite(px) && Number.isFinite(py))) {
    return null;
  }

  const [baseDx, dy] = VECTORS[direction];
  let dx = baseDx;
  const diagonal = dx !== 0 && dy !== 0;
  const unit = diagonal ? length / Math.SQRT2 : length;
  const labelWidth = label.length * fontSize * CHAR_WIDTH;
  const reach = (sign: number) =>
    px + sign * (unit + shelf + LABEL_GAP + labelWidth);
  if (flip && dx !== 0) {
    const end = reach(dx);
    if (end < 0 || end > chart.innerWidth) {
      dx = -dx;
    }
  }
  const elbow = { x: px + dx * unit, y: py + dy * unit };
  const end = diagonal ? { x: elbow.x + dx * shelf, y: elbow.y } : elbow;
  const leader =
    diagonal && shelf > 0
      ? `M${px},${py} L${elbow.x},${elbow.y} L${end.x},${end.y}`
      : `M${px},${py} L${end.x},${end.y}`;
  let anchor: "end" | "start" | "middle" = "middle";
  if (dx < 0) {
    anchor = "end";
  } else if (dx > 0) {
    anchor = "start";
  }
  const textX = end.x + dx * LABEL_GAP;
  let textY = end.y + fontSize / 3;
  if (dy < 0) {
    textY = end.y - LABEL_GAP;
  } else if (dy > 0) {
    textY = end.y + fontSize + LABEL_GAP / 2;
  }
  const paint = chartColorVar(color);
  const markerFill = filled ? paint : CHART_CHROME.surface;
  const h = markerSize / 2;

  return (
    <g
      data-slot="callout"
      className={className}
      pointerEvents="none"
      style={{ ...fadeInStyle(chart, revealed) }}
    >
      <path
        data-slot="callout-leader"
        d={leader}
        fill="none"
        stroke={paint}
        strokeWidth={1}
        strokeDasharray={strokeDasharray}
      />
      {marker === "square" && (
        <rect
          data-slot="callout-marker"
          x={px - h}
          y={py - h}
          width={markerSize}
          height={markerSize}
          fill={markerFill}
          stroke={paint}
          strokeWidth={1.5}
        />
      )}
      {marker === "circle" && (
        <circle
          data-slot="callout-marker"
          cx={px}
          cy={py}
          r={h}
          fill={markerFill}
          stroke={paint}
          strokeWidth={1.5}
        />
      )}
      {marker === "diamond" && (
        <path
          data-slot="callout-marker"
          d={`M${px},${py - h} L${px + h},${py} L${px},${py + h} L${px - h},${py} Z`}
          fill={markerFill}
          stroke={paint}
          strokeWidth={1.5}
        />
      )}
      <text
        data-slot="callout-label"
        x={textX}
        y={textY}
        textAnchor={anchor}
        fontSize={fontSize}
        fill={chartColorVar(labelColor ?? color)}
        className="font-medium font-sans tabular-nums"
      >
        {label}
      </text>
    </g>
  );
}

/**
 * A label pinned to one data point by a leader line, with a marker on the point: a launch, a record, the latest
 * figure. Leave room with `margin.top` for upward callouts.
 */
export const ChartCallout = withChartRole(ChartCalloutImpl, {});
