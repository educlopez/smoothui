"use client";

import type * as React from "react";
import {
  type ChartColor,
  chartColorAlpha,
  chartColorVar,
} from "./chart-colors";

/**
 * The pattern catalogue every chart shares, after bklit's `PatternPreset`: lines, grids, dots, circles and tiles.
 * Draw one with `<PatternPreset id preset />` among a chart's children (or inside any `<defs>`), then point a fill at
 * it: `fill="url(#id)"`. Every mark that paints a fill takes one through its `fill` or `pattern` prop.
 */
export const PATTERN_PRESETS = [
  "vertical",
  "vertical-dense",
  "vertical-sparse",
  "horizontal",
  "horizontal-dense",
  "horizontal-sparse",
  "diagonal-up",
  "diagonal-up-dense",
  "diagonal-up-sparse",
  "diagonal-down",
  "diagonal-down-dense",
  "diagonal-down-sparse",
  "grid",
  "dashed",
  "dotted",
  "dots",
  "diagonal-dots",
  "circles",
  "blocks",
  "checkerboard-xs",
  "checkerboard-sm",
  "checkerboard",
  "checkerboard-lg",
  "checkerboard-inset",
] as const;

export type PatternPresetName = (typeof PATTERN_PRESETS)[number];

/** Families of the catalogue, for pickers and docs. */
export const PATTERN_PRESET_GROUPS: Record<
  "lines" | "grids" | "dots" | "tiles",
  readonly PatternPresetName[]
> = {
  dots: ["dots", "diagonal-dots", "circles"],
  grids: ["grid", "dashed", "dotted"],
  lines: PATTERN_PRESETS.filter(
    (p) =>
      p.startsWith("vertical") ||
      p.startsWith("horizontal") ||
      p.startsWith("diagonal-up") ||
      p.startsWith("diagonal-down"),
  ),
  tiles: [
    "blocks",
    "checkerboard-xs",
    "checkerboard-sm",
    "checkerboard",
    "checkerboard-lg",
    "checkerboard-inset",
  ],
};

type PresetShape =
  | {
      dash?: string;
      kind: "line";
      x1: number;
      x2: number;
      y1: number;
      y2: number;
    }
  | { cx: number; cy: number; kind: "dot"; r: number; ring?: boolean }
  | { h: number; kind: "rect"; w: number; x: number; y: number };

interface PresetTile {
  shapes: PresetShape[];
  size: number;
}

const DENSITY_SIZE = { "": 6, dense: 4, sparse: 10 } as const;

function densityOf(preset: string): keyof typeof DENSITY_SIZE {
  if (preset.endsWith("-dense")) {
    return "dense";
  }
  return preset.endsWith("-sparse") ? "sparse" : "";
}

function line(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  dash?: string,
): PresetShape {
  return { dash, kind: "line", x1, x2, y1, y2 };
}

function square(size: number, inset = 0): PresetTile {
  const half = size / 2;
  return {
    shapes: [
      {
        h: half - inset * 2,
        kind: "rect",
        w: half - inset * 2,
        x: inset,
        y: inset,
      },
      {
        h: half - inset * 2,
        kind: "rect",
        w: half - inset * 2,
        x: half + inset,
        y: half + inset,
      },
    ],
    size,
  };
}

/** Geometry of a preset in tile units; `scale` multiplies the tile. */
export function patternPresetTile(preset: PatternPresetName): PresetTile {
  const size = DENSITY_SIZE[densityOf(preset)];
  const half = size / 2;
  if (preset.startsWith("vertical")) {
    return { shapes: [line(half, 0, half, size)], size };
  }
  if (preset.startsWith("horizontal")) {
    return { shapes: [line(0, half, size, half)], size };
  }
  if (preset.startsWith("diagonal-up")) {
    // The corner stubs keep the stripes continuous across tiles.
    return {
      shapes: [
        line(0, size, size, 0),
        line(-1, 1, 1, -1),
        line(size - 1, size + 1, size + 1, size - 1),
      ],
      size,
    };
  }
  if (preset.startsWith("diagonal-down")) {
    return {
      shapes: [
        line(0, 0, size, size),
        line(-1, size - 1, 1, size + 1),
        line(size - 1, -1, size + 1, 1),
      ],
      size,
    };
  }
  switch (preset) {
    case "grid":
      return { shapes: [line(0, 0, 8, 0), line(0, 0, 0, 8)], size: 8 };
    case "dashed":
      return {
        shapes: [line(0, 0, 8, 0, "3 2"), line(0, 0, 0, 8, "3 2")],
        size: 8,
      };
    case "dotted":
      return {
        shapes: [line(0, 0, 8, 0, "1 1.67"), line(0, 0, 0, 8, "1 1.67")],
        size: 8,
      };
    case "dots":
      return { shapes: [{ cx: 3, cy: 3, kind: "dot", r: 1 }], size: 6 };
    case "diagonal-dots":
      return {
        shapes: [
          { cx: 2, cy: 2, kind: "dot", r: 1 },
          { cx: 6, cy: 6, kind: "dot", r: 1 },
        ],
        size: 8,
      };
    case "circles":
      return {
        shapes: [{ cx: 5, cy: 5, kind: "dot", r: 3, ring: true }],
        size: 10,
      };
    case "blocks":
      return { shapes: [{ h: 6, kind: "rect", w: 6, x: 1, y: 1 }], size: 8 };
    case "checkerboard-xs":
      return square(2);
    case "checkerboard-sm":
      return square(4);
    case "checkerboard":
      return square(8);
    case "checkerboard-lg":
      return square(16);
    case "checkerboard-inset":
      return square(8, 0.5);
    default:
      return { shapes: [line(0, size, size, 0)], size };
  }
}

/** Look of a preset, shared by `PatternPreset`, `PatternTile` and `renderPatternPreset`. */
export interface PatternPresetOptions {
  /** Role of the lines, dots and tiles. Defaults to `chart-1`. */
  color?: ChartColor;
  /** Opacity of the pattern, not of the tile background. Defaults to 1. */
  opacity?: number;
  /** Tile size multiplier; line width scales with it. Defaults to 1. */
  scale?: number;
  /** Line width of line presets and ring width of `circles`, in tile units. Defaults to 1. */
  strokeWidth?: number;
  /** Role painted under the pattern in each tile. Wins over `tint`. */
  tileBackground?: ChartColor;
  /**
   * Opacity of a wash of the pattern's own role under each tile, so the fill reads as that series' hue in light and
   * dark mode alike. 0 leaves the tile transparent. Defaults to 0.2.
   */
  tint?: number;
}

/** Default wash under a preset: enough hue to read on a dark canvas without getting loud on a light one. */
export const PATTERN_PRESET_TINT = 0.2;

function PresetShapes({
  shapes,
  paint,
  strokeWidth,
}: {
  shapes: PresetShape[];
  paint: string;
  strokeWidth: number;
}) {
  return (
    <>
      {shapes.map((shape, i) => {
        if (shape.kind === "line") {
          return (
            <line
              // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no identity of their own.
              key={i}
              stroke={paint}
              strokeDasharray={shape.dash}
              strokeLinecap="square"
              strokeWidth={strokeWidth}
              x1={shape.x1}
              x2={shape.x2}
              y1={shape.y1}
              y2={shape.y2}
            />
          );
        }
        if (shape.kind === "dot") {
          return (
            <circle
              cx={shape.cx}
              cy={shape.cy}
              fill={shape.ring ? "none" : paint}
              // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no identity of their own.
              key={i}
              r={shape.ring ? shape.r : shape.r * strokeWidth}
              stroke={shape.ring ? paint : undefined}
              strokeWidth={shape.ring ? strokeWidth : undefined}
            />
          );
        }
        return (
          <rect
            fill={paint}
            height={shape.h}
            // biome-ignore lint/suspicious/noArrayIndexKey: positional marks with no identity of their own.
            key={i}
            width={shape.w}
            x={shape.x}
            y={shape.y}
          />
        );
      })}
    </>
  );
}

/**
 * An SVG `<pattern>` element for a preset, to drop into any `<defs>` or a part's `renderPattern` callback:
 * `renderPatternPreset("dots", id, { color: "chart-2" })`.
 */
export function renderPatternPreset(
  preset: PatternPresetName,
  id: string,
  {
    color = "chart-1",
    opacity = 1,
    scale = 1,
    strokeWidth = 1,
    tileBackground,
    tint = PATTERN_PRESET_TINT,
  }: PatternPresetOptions = {},
): React.ReactElement {
  const tile = patternPresetTile(preset);
  const size = tile.size * scale;
  let tileFill: string | null = null;
  if (tileBackground) {
    tileFill = chartColorVar(tileBackground);
  } else if (tint > 0) {
    tileFill = chartColorAlpha(color, tint);
  }
  return (
    <pattern
      data-preset={preset}
      data-slot="chart-pattern-preset"
      height={size}
      id={id}
      key={id}
      patternUnits="userSpaceOnUse"
      width={size}
    >
      {tileFill ? <rect fill={tileFill} height={size} width={size} /> : null}
      <g opacity={opacity} transform={`scale(${scale})`}>
        <PresetShapes
          paint={chartColorVar(color)}
          shapes={tile.shapes}
          strokeWidth={strokeWidth}
        />
      </g>
    </pattern>
  );
}

export interface PatternPresetProps extends PatternPresetOptions {
  /** Id the fill points to: `fill="url(#id)"`. Pattern ids are global to the page; build them with `useId()`. */
  id: string;
  /** Preset to draw. Defaults to `diagonal-up`. */
  preset?: PatternPresetName;
}

/**
 * A preset pattern definition in a chart role. Put it among a chart's children (or in any `<defs>`) and point a fill
 * at its id. Decorative: keep labels, a legend or a tooltip for the values.
 */
export function PatternPreset({
  id,
  preset = "diagonal-up",
  ...options
}: PatternPresetProps) {
  return renderPatternPreset(preset, id, options);
}

export interface PatternTileProps
  extends
    PatternPresetOptions,
    Omit<
      React.ComponentProps<"svg">,
      "color" | "children" | "opacity" | "scale" | "strokeWidth" | "role"
    > {
  /** Name of the swatch, such as the series it stands for. Unset makes it decorative (hidden). */
  label?: string;
  /** Preset to show. Defaults to `diagonal-up`. */
  preset?: PatternPresetName;
  /** Side of the swatch in pixels. Defaults to 24. */
  size?: number;
}

/**
 * A square swatch of a preset, for legends, pickers and docs. Decorative unless you give it a `label`.
 */
export function PatternTile({
  preset = "diagonal-up",
  size = 24,
  label,
  color,
  opacity,
  scale,
  strokeWidth,
  tileBackground,
  tint,
  className,
  ...props
}: PatternTileProps) {
  const id = `pattern-tile-${preset}-${color ?? "chart-1"}-${scale ?? 1}-${strokeWidth ?? 1}-${tileBackground ?? tint ?? "t"}`;
  const defs = (
    <defs>
      {renderPatternPreset(preset, id, {
        color,
        opacity,
        scale,
        strokeWidth,
        tileBackground,
        tint,
      })}
    </defs>
  );
  const swatch = <rect fill={`url(#${id})`} height={size} width={size} />;
  if (label) {
    return (
      <svg
        {...props}
        className={className}
        data-slot="chart-pattern-tile"
        height={size}
        role="img"
        viewBox={`0 0 ${size} ${size}`}
        width={size}
      >
        <title>{label}</title>
        {defs}
        {swatch}
      </svg>
    );
  }
  return (
    <svg
      {...props}
      aria-hidden="true"
      className={className}
      data-slot="chart-pattern-tile"
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      width={size}
    >
      {defs}
      {swatch}
    </svg>
  );
}
