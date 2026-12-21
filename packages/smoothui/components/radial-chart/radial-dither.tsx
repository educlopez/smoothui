"use client";

import {
  DEG,
  type PolarDitherArc,
  type PolarDitherDefaults,
  type PolarDitherOptions,
  PolarDitherPattern,
  resolvePolarDither,
} from "@repo/smoothui/components/polar-chart";
import type * as React from "react";
import { useRadialChart } from "./radial-context";

/** Ramp of the radial chart's value layers: dense at the tips, thinning toward the centre. */
export const RADIAL_DITHER_DEFAULTS: PolarDitherDefaults = {
  from: 0.2,
  kind: "radial",
  to: 1,
};

/**
 * One dither pattern per series of a radial layer, sized from the chart's band and arc. Every mark of a series points
 * at the same pattern, so the cost does not grow with the number of bars or dots. Returns the `<pattern>` elements
 * for a `<defs>` and the paint of each series, or `undefined` when the layer has no dither.
 */
export function useRadialDither(
  dither: boolean | PolarDitherOptions | undefined,
  layer: string,
  defaults: PolarDitherDefaults = RADIAL_DITHER_DEFAULTS,
  band?: [number, number],
): {
  defs: React.ReactNode;
  fillFor: (dataKey: string) => string | undefined;
} {
  const chart = useRadialChart();
  const options = resolvePolarDither(dither, defaults);
  if (!options) {
    return { defs: null, fillFor: () => undefined };
  }
  const arc: PolarDitherArc = {
    endAngle: chart.endAngle * DEG,
    innerRadius: band?.[0] ?? chart.innerRadius,
    outerRadius: band?.[1] ?? chart.outerRadius,
    startAngle: chart.startAngle * DEG,
  };
  const idFor = (index: number) => `${chart.chartId}-${layer}-dither-${index}`;
  const byKey = new Map(chart.series.map((s) => [s.dataKey, s.index]));
  return {
    defs: chart.series.map((s) => (
      <PolarDitherPattern
        arc={arc}
        color={s.color}
        id={idFor(s.index)}
        index={s.index}
        key={s.dataKey}
        options={options}
      />
    )),
    fillFor: (dataKey) => {
      const index = byKey.get(dataKey);
      return index === undefined ? undefined : `url(#${idFor(index)})`;
    },
  };
}
