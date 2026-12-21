"use client";

import {
  CHART_CHROME,
  type ChartColor,
  ChartPattern,
  type ChartPatternPreset,
  chartColorVar,
  chartPatternFill,
  PATTERN_PRESET_TINT,
  useChartId,
} from "@repo/smoothui/components/chart";
import {
  hoverTransition,
  type PolarDitherOptions,
  PolarDitherPattern,
  resolvePolarDither,
} from "@repo/smoothui/components/polar-chart";
import { arc as d3Arc } from "d3-shape";
import { motion as m, useReducedMotion } from "motion/react";
import { useSunburst } from "./sunburst-context";

export interface SunburstSegmentProps {
  className?: string;
  /** Role of the segment. Defaults to the node's `color`, else the palette position of its branch. */
  color?: ChartColor;
  /** Fill the segment with ordered-dither cells over a faint tint. The ramp spans the whole chart, so rings read as
   * one gradient: `radial` (default) runs from the hub, solid, to the leaves, sparse; `angular` runs around the
   * segment. Wins over `fill` and `pattern`. */
  dither?: boolean | PolarDitherOptions;
  /** Paint of the segment instead of its role, such as `url(#id)` of a `ChartDitherPattern` or `PatternPreset`.
   * Replaces `pattern`. */
  fill?: string;
  /** Fill opacity. Defaults to 1 on the first ring, lighter on each ring further out. */
  fillOpacity?: number;
  /** Position in `buildArcs(data).arcs`. */
  index: number;
  /** Pattern drawn in the segment's colour instead of a flat fill. Defaults to the node's `pattern`. */
  pattern?: ChartPatternPreset;
}

/** One segment of a SunburstChart. Selecting one with children zooms into it. */
/** Opacity of a segment: hidden outside the zoomed branch, faded while another path is hovered. */
function segmentOpacity(visible: boolean, dimmed: boolean): number {
  if (!visible) {
    return 0;
  }
  return dimmed ? 0.25 : 1;
}

function segmentFill(
  fill: string | undefined,
  preset: ChartPatternPreset | undefined,
  id: string,
  paint: string,
): string {
  if (fill) {
    return fill;
  }
  return preset ? chartPatternFill(`${id}-pattern`) : paint;
}

export function SunburstSegment({
  index,
  color,
  pattern,
  dither,
  fill,
  fillOpacity,
  className,
}: SunburstSegmentProps) {
  const sun = useSunburst();
  const reducedMotion = useReducedMotion() === true;
  const id = useChartId("sunburst-segment");
  const arc = sun.arcs[index];
  const geometry = sun.drawn[index];
  if (!(arc && geometry)) {
    return null;
  }
  const role = color ?? sun.colorFor(index);
  const ditherOptions = resolvePolarDither(dither, {
    from: 1,
    kind: "radial",
    to: 0.2,
  });
  const ditherFill = ditherOptions ? `url(#${id}-dither)` : undefined;
  const ownFill = ditherFill ?? fill;
  const preset = ownFill ? undefined : (pattern ?? arc.pattern);
  const paint = chartColorVar(role, arc.branchIndex);
  const opacity =
    fillOpacity ??
    Math.max(0.4, 1 - 0.18 * (Math.max(1, geometry.relativeDepth) - 1));
  const dimmed =
    sun.hoveredIndex !== null && !sun.hoverPath.has(arc.id) && geometry.visible;
  const path =
    geometry.visible && geometry.endAngle > geometry.startAngle
      ? (d3Arc<unknown>()
          .innerRadius(geometry.innerRadius)
          .outerRadius(Math.max(geometry.innerRadius, geometry.outerRadius - 1))
          .padAngle(0.004)
          .padRadius(sun.radius)
          .cornerRadius(2)
          .startAngle(geometry.startAngle)
          .endAngle(geometry.endAngle)(null) ?? "")
      : "";
  const clickable = sun.interactive && arc.hasChildren && geometry.visible;
  return (
    <m.g
      data-slot="chart-sunburst-segment"
      data-series={arc.id}
      className={className}
      initial={false}
      animate={{ opacity: segmentOpacity(geometry.visible, dimmed) }}
      transition={hoverTransition(sun.motion, reducedMotion)}
      onPointerEnter={
        sun.interactive && geometry.visible
          ? () => sun.setHoveredIndex(index)
          : undefined
      }
      onClick={clickable ? () => sun.zoomTo(arc.id) : undefined}
      style={{ ...(clickable ? { cursor: "pointer" } : undefined) }}
    >
      {preset || ditherOptions ? (
        <defs>
          {ditherOptions && geometry.visible ? (
            <PolarDitherPattern
              arc={{
                endAngle: geometry.endAngle,
                innerRadius: sun.ringWidth,
                outerRadius: sun.radius,
                startAngle: geometry.startAngle,
              }}
              color={role}
              id={`${id}-dither`}
              index={arc.branchIndex}
              options={ditherOptions}
            />
          ) : null}
          {preset ? (
            <ChartPattern
              id={`${id}-pattern`}
              preset={preset}
              color={role}
              tint={PATTERN_PRESET_TINT}
            />
          ) : null}
        </defs>
      ) : null}
      <path
        data-mark="sunburst-segment"
        data-index={index}
        data-id={arc.id}
        data-visible={geometry.visible ? "true" : "false"}
        data-drawn-end-angle={geometry.endAngle}
        d={path}
        fill={segmentFill(ownFill, preset, id, paint)}
        fillOpacity={preset || ownFill ? 1 : opacity}
        stroke={CHART_CHROME.surface}
        strokeWidth={1}
      />
    </m.g>
  );
}
