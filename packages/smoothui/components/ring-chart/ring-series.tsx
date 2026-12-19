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
import { useRing } from "./ring-context";

export interface RingProps {
  /** Take part in the chart's reveal. Defaults to true. */
  animate?: boolean;
  className?: string;
  /** Role of the progress arc. Defaults to the datum's `color`, else the palette position. */
  color?: ChartColor;
  /** Fill the progress arc with ordered-dither cells over a faint tint. The ramp comes from the ring: `angular`
   * (default) runs along the arc to the value, sparse at the start and solid at the value; `radial` runs across the
   * ring's width. Wins over `fill` and `pattern`. */
  dither?: boolean | PolarDitherOptions;
  /** Paint of the progress arc instead of its role, such as `url(#id)` of a `ChartDitherPattern` or
   * `PatternPreset`. Replaces `pattern`. */
  fill?: string;
  /** Position of the ring in the chart's data (0 is the outermost). */
  index: number;
  /** Ends of the arc. Defaults to `round`. */
  lineCap?: "round" | "butt";
  /** Pattern drawn in the ring's colour instead of a flat fill. Defaults to the datum's `pattern`. */
  pattern?: ChartPatternPreset;
  /** A soft blurred copy under the arc while it is active. Defaults to false. */
  showGlow?: boolean;
}

/** One ring of a RingChart: a track and the progress arc on it. */
export function Ring({
  index,
  color,
  pattern,
  dither,
  fill: fillProp,
  animate = true,
  showGlow = false,
  lineCap = "round",
  className,
}: RingProps) {
  const ring = useRing();
  const reducedMotion = useReducedMotion() === true;
  const id = useChartId("ring");
  const datum = ring.data[index];
  const geometry = ring.rings[index];
  if (!(datum && geometry)) {
    return null;
  }
  const role = color ?? ring.colorFor(index);
  const preset = pattern ?? datum.pattern;
  const fraction = animate
    ? (ring.drawnProgress[index] ?? 0)
    : (ring.progress[index] ?? 0);
  const sweep = ring.endAngle - ring.startAngle;
  const corner =
    lineCap === "round" ? (geometry.outerRadius - geometry.innerRadius) / 2 : 0;
  const generator = d3Arc<unknown>()
    .innerRadius(geometry.innerRadius)
    .outerRadius(geometry.outerRadius)
    .cornerRadius(corner);
  const track =
    generator.startAngle(ring.startAngle).endAngle(ring.endAngle)(null) ?? "";
  const progressPath =
    fraction > 0
      ? (generator
          .startAngle(ring.startAngle)
          .endAngle(ring.startAngle + sweep * fraction)(null) ?? "")
      : "";
  const isActive = ring.activeIndex === index;
  const dimmed = ring.activeIndex !== null && !isActive;
  const paint = chartColorVar(role, index);
  const ditherOptions = resolvePolarDither(dither, { kind: "angular" });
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
      data-slot="chart-ring"
      data-series={datum.label}
      className={className}
      initial={false}
      animate={{ opacity: dimmed ? 0.4 : 1 }}
      transition={hoverTransition(ring.motion, reducedMotion)}
      onPointerEnter={
        ring.interactive ? () => ring.setActiveIndex(index) : undefined
      }
    >
      <defs>
        {ditherOptions ? (
          <PolarDitherPattern
            arc={{
              // The final value, so the ramp does not slide while the arc draws in.
              endAngle:
                ring.startAngle +
                sweep * Math.max(0.001, ring.progress[index] ?? 0),
              innerRadius: geometry.innerRadius,
              outerRadius: geometry.outerRadius,
              startAngle: ring.startAngle,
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
            <feGaussianBlur stdDeviation={4} />
          </filter>
        ) : null}
      </defs>
      <path data-mark="ring-track" d={track} fill={CHART_CHROME.track} />
      {showGlow && isActive && progressPath ? (
        <path
          d={progressPath}
          fill={paint}
          opacity={0.5}
          filter={`url(#${id}-glow)`}
        />
      ) : null}
      <path
        data-mark="ring"
        data-index={index}
        data-progress={ring.progress[index] ?? 0}
        data-drawn-progress={fraction}
        d={progressPath}
        fill={fill}
      />
    </m.g>
  );
}
