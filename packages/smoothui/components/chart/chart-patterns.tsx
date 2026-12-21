"use client";

import * as React from "react";
import {
  type ChartColor,
  chartColorAlpha,
  chartColorVar,
} from "./chart-colors";

/** The pattern fills a chart can draw instead of a flat colour. */
export const CHART_PATTERN_PRESETS = [
  "diagonal-up",
  "diagonal-down",
  "diagonal-up-sparse",
  "diagonal-down-sparse",
  "cross",
  "horizontal",
  "horizontal-dense",
  "horizontal-dashed",
  "horizontal-dashed-dense",
  "vertical",
  "vertical-dense",
  "vertical-dashed",
  "grid",
  "grid-dashed",
  "grid-dotted",
  "dots",
  "dots-sparse",
  "diagonal-dots-up",
  "diagonal-dots-down",
  "diagonal-dots-up-sparse",
  "diagonal-dots-down-sparse",
  "circles",
  "circles-dense",
  "circles-sparse",
  "checkerboard",
  "checkerboard-xs",
  "checkerboard-sm",
  "checkerboard-lg",
  "checkerboard-inset",
  "blocks",
] as const;

export type ChartPatternPreset = (typeof CHART_PATTERN_PRESETS)[number];

type Shape =
  | {
      kind: "line";
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      dash?: string;
    }
  | { kind: "dot"; cx: number; cy: number; r: number; ring?: boolean }
  | { kind: "rect"; x: number; y: number; w: number; h: number };

interface Tile {
  shapes: Shape[];
  size: number;
}

function lines(
  size: number,
  ...segments: [number, number, number, number, string?][]
): Tile {
  return {
    shapes: segments.map(([x1, y1, x2, y2, dash]) => ({
      dash,
      kind: "line",
      x1,
      x2,
      y1,
      y2,
    })),
    size,
  };
}

/** Geometry of each preset in tile units; `scale` multiplies the tile. */
function presetTile(preset: ChartPatternPreset): Tile {
  switch (preset) {
    case "diagonal-up":
      return lines(6, [0, 6, 6, 0], [-1, 1, 1, -1], [5, 7, 7, 5]);
    case "diagonal-down":
      return lines(6, [0, 0, 6, 6], [-1, 5, 1, 7], [5, -1, 7, 1]);
    case "diagonal-up-sparse":
      return lines(10, [0, 10, 10, 0], [-1, 1, 1, -1], [9, 11, 11, 9]);
    case "diagonal-down-sparse":
      return lines(10, [0, 0, 10, 10], [-1, 9, 1, 11], [9, -1, 11, 1]);
    case "cross":
      return lines(8, [0, 0, 8, 8], [0, 8, 8, 0]);
    case "horizontal":
      return lines(6, [0, 3, 6, 3]);
    case "horizontal-dense":
      return lines(3, [0, 1.5, 3, 1.5]);
    case "horizontal-dashed":
      return lines(8, [0, 4, 8, 4, "4 4"]);
    case "horizontal-dashed-dense":
      return lines(4, [0, 2, 4, 2, "2 2"]);
    case "vertical":
      return lines(6, [3, 0, 3, 6]);
    case "vertical-dense":
      return lines(3, [1.5, 0, 1.5, 3]);
    case "vertical-dashed":
      return lines(8, [4, 0, 4, 8, "4 4"]);
    case "grid":
      return lines(8, [0, 0, 8, 0], [0, 0, 0, 8]);
    case "grid-dashed":
      return lines(8, [0, 0, 8, 0, "2 2"], [0, 0, 0, 8, "2 2"]);
    case "grid-dotted":
      return lines(8, [0, 0, 8, 0, "0.5 1.5"], [0, 0, 0, 8, "0.5 1.5"]);
    case "dots":
      return { shapes: [{ cx: 3, cy: 3, kind: "dot", r: 1 }], size: 6 };
    case "dots-sparse":
      return { shapes: [{ cx: 5, cy: 5, kind: "dot", r: 1 }], size: 10 };
    case "diagonal-dots-up":
    case "diagonal-dots-down":
      return {
        shapes: [
          { cx: 2, cy: preset.endsWith("up") ? 6 : 2, kind: "dot", r: 1 },
          { cx: 6, cy: preset.endsWith("up") ? 2 : 6, kind: "dot", r: 1 },
        ],
        size: 8,
      };
    case "diagonal-dots-up-sparse":
    case "diagonal-dots-down-sparse":
      return {
        shapes: [
          { cx: 3, cy: preset.includes("-up") ? 9 : 3, kind: "dot", r: 1 },
          { cx: 9, cy: preset.includes("-up") ? 3 : 9, kind: "dot", r: 1 },
        ],
        size: 12,
      };
    case "circles":
      return {
        shapes: [{ cx: 5, cy: 5, kind: "dot", r: 3, ring: true }],
        size: 10,
      };
    case "circles-dense":
      return {
        shapes: [{ cx: 3, cy: 3, kind: "dot", r: 2, ring: true }],
        size: 6,
      };
    case "circles-sparse":
      return {
        shapes: [{ cx: 7, cy: 7, kind: "dot", r: 3, ring: true }],
        size: 14,
      };
    case "checkerboard":
      return {
        shapes: [
          { h: 4, kind: "rect", w: 4, x: 0, y: 0 },
          { h: 4, kind: "rect", w: 4, x: 4, y: 4 },
        ],
        size: 8,
      };
    case "checkerboard-xs":
      return {
        shapes: [
          { h: 1, kind: "rect", w: 1, x: 0, y: 0 },
          { h: 1, kind: "rect", w: 1, x: 1, y: 1 },
        ],
        size: 2,
      };
    case "checkerboard-sm":
      return {
        shapes: [
          { h: 2, kind: "rect", w: 2, x: 0, y: 0 },
          { h: 2, kind: "rect", w: 2, x: 2, y: 2 },
        ],
        size: 4,
      };
    case "checkerboard-lg":
      return {
        shapes: [
          { h: 8, kind: "rect", w: 8, x: 0, y: 0 },
          { h: 8, kind: "rect", w: 8, x: 8, y: 8 },
        ],
        size: 16,
      };
    case "checkerboard-inset":
      return {
        shapes: [
          { h: 3, kind: "rect", w: 3, x: 0.5, y: 0.5 },
          { h: 3, kind: "rect", w: 3, x: 4.5, y: 4.5 },
        ],
        size: 8,
      };
    case "blocks":
      return { shapes: [{ h: 6, kind: "rect", w: 6, x: 1, y: 1 }], size: 8 };
    default: {
      const unknownPreset: never = preset;
      return unknownPreset;
    }
  }
}

/**
 * @description An SVG pattern in a chart role (lines, dots, crosses, waves) for fills that must read without colour.
 * @whenToUse Telling series apart in print or greyscale, or marking a forecast or partial period.
 */
export interface ChartPatternProps extends Omit<
  React.ComponentProps<"pattern">,
  "color" | "id"
> {
  /** Role of the pattern's lines and dots. Defaults to `chart-1`. */
  color?: ChartColor;
  /** Id the fill points to: `fill={`url(#${id})`}`. Pair it with `chartPatternFill(id)`. */
  id: string;
  /** Opacity of the pattern, not of the tile background. Defaults to 1. */
  opacity?: number;
  /** Preset to draw. Defaults to `diagonal-up`. */
  preset?: ChartPatternPreset;
  /** Tile size multiplier; line width scales with it. Defaults to 1. */
  scale?: number;
  /** Line width for line presets, in tile units. Defaults to 1. */
  strokeWidth?: number;
  /** Role painted under the pattern in each tile. Wins over `tint`. */
  tileBackground?: ChartColor;
  /** Opacity of a wash of the pattern's own role under each tile, for a fill that reads as that hue in light and
   * dark mode. Defaults to 0: an overlay on a solid fill needs none. */
  tint?: number;
}

/**
 * An SVG pattern definition. Render it inside a chart (it goes into the chart's `<defs>` position).
 */
export function ChartPattern({
  id,
  preset = "diagonal-up",
  color = "chart-1",
  scale = 1,
  strokeWidth = 1,
  opacity = 1,
  tileBackground,
  tint = 0,
  ...props
}: ChartPatternProps) {
  const tile = presetTile(preset);
  const size = tile.size * scale;
  const paint = chartColorVar(color);
  let tileFill: string | null = null;
  if (tileBackground) {
    tileFill = chartColorVar(tileBackground);
  } else if (tint > 0) {
    tileFill = chartColorAlpha(color, tint);
  }
  return (
    <pattern
      {...props}
      id={id}
      data-slot="chart-pattern"
      width={size}
      height={size}
      patternUnits="userSpaceOnUse"
    >
      {tileFill ? <rect width={size} height={size} fill={tileFill} /> : null}
      <g opacity={opacity} transform={`scale(${scale})`}>
        {tile.shapes.map((shape, i) => {
          if (shape.kind === "line") {
            return (
              <line
                // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no identity of their own.
                key={i}
                x1={shape.x1}
                y1={shape.y1}
                x2={shape.x2}
                y2={shape.y2}
                stroke={paint}
                strokeWidth={strokeWidth}
                strokeDasharray={shape.dash}
                strokeLinecap="square"
              />
            );
          }
          if (shape.kind === "dot") {
            return shape.ring ? (
              <circle
                // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no identity of their own.
                key={i}
                cx={shape.cx}
                cy={shape.cy}
                r={shape.r}
                fill="none"
                stroke={paint}
                strokeWidth={strokeWidth}
              />
            ) : (
              <circle
                // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no identity of their own.
                key={i}
                cx={shape.cx}
                cy={shape.cy}
                r={shape.r * strokeWidth}
                fill={paint}
              />
            );
          }
          return (
            <rect
              // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no identity of their own.
              key={i}
              x={shape.x}
              y={shape.y}
              width={shape.w}
              height={shape.h}
              fill={paint}
            />
          );
        })}
      </g>
    </pattern>
  );
}

/** The `fill` value that points to a pattern id. */
export function chartPatternFill(id: string): string {
  return `url(#${id})`;
}

/** A stable, CSS-safe id prefix for the defs of one chart instance. */
export function useChartId(prefix = "chart"): string {
  const raw = React.useId();
  return `${prefix}-${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;
}
