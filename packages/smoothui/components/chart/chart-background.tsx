"use client";

import {
  FadeMask,
  fadeInStyle,
  hasFade,
  useRevealed,
} from "./chart-annotation-shared";
import type { ChartColor } from "./chart-colors";
import { useChart, withChartRole } from "./chart-context";
import {
  ChartPattern,
  type ChartPatternPreset,
  chartPatternFill,
  useChartId,
} from "./chart-patterns";

/**
 * @description A decorative layer behind the plot: a gradient, a dotted field or a soft glow in a chart role, painted at rest under reduced motion.
 * @whenToUse A chart on a landing, demo or report cover. Leave it out of working dashboards.
 */
export interface ChartBackgroundProps {
  className?: string;
  /** Role of the pattern. Unset draws the comparison role at hairline strength, like the grid. */
  color?: ChartColor;
  /** Fade the pattern at the left and right edges. Defaults to true. */
  fadeHorizontal?: boolean;
  /** Horizontal fade as a percentage of the plot width per edge (0–45). Defaults to 10. */
  fadeHorizontalLength?: number;
  /** Fade the pattern at the top and bottom edges. Defaults to true. */
  fadeVertical?: boolean;
  /** Vertical fade as a percentage of the plot height per edge (0–45). Defaults to 10. */
  fadeVerticalLength?: number;
  /** Opacity of the pattern. Defaults to 1. */
  opacity?: number;
  /** Pattern of the plot fill; `none` draws nothing. Defaults to `diagonal-up`. */
  pattern?: ChartPatternPreset | "none";
  /** Tile size multiplier. Defaults to 1. */
  scale?: number;
  /** Apply the pattern to the plot. Defaults to true. */
  showFill?: boolean;
  /** Line width for line presets. Defaults to 1. */
  strokeWidth?: number;
  /** Role painted under the pattern in each tile. */
  tileBackground?: ChartColor;
}

/** Strength of the unset colour, so the default reads as quietly as the grid. */
const DEFAULT_STRENGTH = 0.35;

function ChartBackgroundImpl({
  pattern = "diagonal-up",
  color,
  scale = 1,
  strokeWidth = 1,
  tileBackground,
  showFill = true,
  opacity = 1,
  fadeHorizontal = true,
  fadeVertical = true,
  fadeHorizontalLength = 10,
  fadeVerticalLength = 10,
  className,
}: ChartBackgroundProps) {
  const chart = useChart();
  const id = useChartId("background");
  const revealed = useRevealed(chart);
  if (
    pattern === "none" ||
    !showFill ||
    chart.innerWidth <= 0 ||
    chart.innerHeight <= 0
  ) {
    return null;
  }
  const { innerWidth: w, innerHeight: h } = chart;
  const clamp = (n: number) => Math.min(45, Math.max(0, n)) / 100;
  const hFade = {
    end: fadeHorizontal ? clamp(fadeHorizontalLength) : 0,
    start: fadeHorizontal ? clamp(fadeHorizontalLength) : 0,
  };
  const vFade = {
    end: fadeVertical ? clamp(fadeVerticalLength) : 0,
    start: fadeVertical ? clamp(fadeVerticalLength) : 0,
  };

  return (
    <g
      data-slot="chart-background"
      className={className}
      pointerEvents="none"
      style={{ ...fadeInStyle(chart, revealed) }}
    >
      <defs>
        <ChartPattern
          id={`${id}-pattern`}
          preset={pattern}
          color={color ?? "comparison"}
          scale={scale}
          strokeWidth={strokeWidth}
          opacity={color ? opacity : opacity * DEFAULT_STRENGTH}
          tileBackground={tileBackground}
        />
        {hasFade(hFade) && (
          <FadeMask
            id={`${id}-h`}
            x={0}
            y={0}
            width={w}
            height={h}
            direction="horizontal"
            fade={hFade}
          />
        )}
        {hasFade(vFade) && (
          <FadeMask
            id={`${id}-v`}
            x={0}
            y={0}
            width={w}
            height={h}
            direction="vertical"
            fade={vFade}
          />
        )}
      </defs>
      <g mask={hasFade(hFade) ? `url(#${id}-h)` : undefined}>
        <g mask={hasFade(vFade) ? `url(#${id}-v)` : undefined}>
          <rect
            data-mark="background"
            x={0}
            y={0}
            width={w}
            height={h}
            fill={chartPatternFill(`${id}-pattern`)}
          />
        </g>
      </g>
    </g>
  );
}

/**
 * A pattern texture over the plot area instead of grid lines. Sits behind the series, outside the reveal, and fades in
 * once the series have appeared.
 */
export const ChartBackground = withChartRole(ChartBackgroundImpl, {});
