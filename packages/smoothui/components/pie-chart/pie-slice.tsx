"use client";

import {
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
  polarPoint,
  resolvePolarDither,
} from "@repo/smoothui/components/polar-chart";
import { arc as d3Arc } from "d3-shape";
import { motion as m, useReducedMotion } from "motion/react";
import { usePie } from "./pie-context";

export interface PieSliceProps {
  /** Take part in the chart's reveal. Defaults to true. */
  animate?: boolean;
  className?: string;
  /** Role of the slice. Defaults to the datum's `color`, else the palette position. */
  color?: ChartColor;
  /** Fill the slice with ordered-dither cells over a faint tint. The ramp comes from the chart: `radial` (default)
   * runs from the inner to the outer radius, dense at the hole; `angular` runs along the slice. Wins over `fill`
   * and `pattern`. */
  dither?: boolean | PolarDitherOptions;
  /** Paint of the slice instead of its role, such as `url(#id)` of a `ChartDitherPattern` or `PatternPreset`.
   * Replaces `pattern`. */
  fill?: string;
  /** `translate` moves the active slice out, `grow` widens it, `none` keeps it still. Defaults to `translate`. */
  hoverEffect?: "translate" | "grow" | "none";
  /** Distance of the hover effect in pixels. Defaults to the chart's `hoverOffset`. */
  hoverOffset?: number;
  /** Position of the slice in the chart's data, after grouping (the "Other" slice is the last one). */
  index: number;
  /** Pattern drawn in the slice's colour instead of a flat fill. Defaults to the datum's `pattern`. */
  pattern?: ChartPatternPreset;
  /** A soft blurred copy under the slice while it is active. Defaults to false. */
  showGlow?: boolean;
}

/** One slice of a PieChart. */
export function PieSlice({
  index,
  color,
  pattern,
  dither,
  fill: fillProp,
  animate = true,
  showGlow = false,
  hoverEffect = "translate",
  hoverOffset,
  className,
}: PieSliceProps) {
  const pie = usePie();
  const reducedMotion = useReducedMotion() === true;
  const id = useChartId("pie-slice");
  const datum = pie.data[index];
  const target = pie.arcs[index];
  const drawnArc = pie.drawn[index];
  if (!(datum && target && drawnArc)) {
    return null;
  }
  const geometry = animate ? drawnArc : target;
  const role = color ?? pie.colorFor(index);
  const preset = pattern ?? datum.pattern;
  const offset = hoverOffset ?? pie.hoverOffset;
  const isActive = pie.activeIndex === index;
  const dimmed = pie.activeIndex !== null && !isActive;
  const outer = pie.radius + (isActive && hoverEffect === "grow" ? offset : 0);
  const path =
    d3Arc<unknown>()
      .innerRadius(pie.innerRadius)
      .outerRadius(outer)
      .cornerRadius(pie.cornerRadius)
      .padAngle(pie.padAngle)
      .startAngle(geometry.startAngle)
      .endAngle(geometry.endAngle)(null) ?? "";
  const mid = (target.startAngle + target.endAngle) / 2;
  const shift =
    isActive && hoverEffect === "translate"
      ? polarPoint(mid, offset)
      : { x: 0, y: 0 };
  const paint = chartColorVar(role, index);
  const ditherOptions = resolvePolarDither(dither, { kind: "radial" });
  const patterned = !(ditherOptions || fillProp) && preset !== undefined;
  let fill = paint;
  if (ditherOptions) {
    fill = `url(#${id}-dither)`;
  } else if (fillProp) {
    fill = fillProp;
  } else if (preset) {
    fill = chartPatternFill(`${id}-pattern`);
  }

  return (
    <m.g
      data-slot="chart-pie-slice"
      data-series={datum.label}
      className={className}
      initial={false}
      animate={{ opacity: dimmed ? 0.4 : 1, x: shift.x, y: shift.y }}
      transition={hoverTransition(pie.motion, reducedMotion)}
      onPointerEnter={
        pie.interactive ? () => pie.setActiveIndex(index) : undefined
      }
    >
      <defs>
        {ditherOptions ? (
          <PolarDitherPattern
            arc={{
              endAngle: target.endAngle,
              innerRadius: pie.innerRadius,
              outerRadius: pie.radius,
              startAngle: target.startAngle,
            }}
            color={role}
            id={`${id}-dither`}
            index={index}
            options={ditherOptions}
          />
        ) : null}
        {patterned && preset ? (
          <ChartPattern
            id={`${id}-pattern`}
            preset={preset}
            color={role}
            tint={PATTERN_PRESET_TINT}
          />
        ) : null}
        {showGlow ? (
          <filter
            id={`${id}-glow`}
            x="-50%"
            y="-50%"
            width="200%"
            height="200%"
          >
            <feGaussianBlur stdDeviation={6} />
          </filter>
        ) : null}
      </defs>
      {showGlow && isActive ? (
        <path d={path} fill={paint} opacity={0.5} filter={`url(#${id}-glow)`} />
      ) : null}
      <path
        data-mark="pie-slice"
        data-index={index}
        data-start-angle={target.startAngle}
        data-end-angle={target.endAngle}
        data-drawn-end-angle={geometry.endAngle}
        d={path}
        fill={fill}
        stroke={patterned ? paint : undefined}
        strokeWidth={patterned ? 1 : undefined}
      />
    </m.g>
  );
}
