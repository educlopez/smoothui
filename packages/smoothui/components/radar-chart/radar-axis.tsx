"use client";

import {
  CHART_CHROME,
  type ChartColor,
  chartColorVar,
} from "@repo/smoothui/components/chart";
import { polarPoint } from "@repo/smoothui/components/polar-chart";
import { useRadar } from "./radar-context";

export interface RadarAxisProps {
  className?: string;
  /** Role of the axis lines. Defaults to the border role. */
  stroke?: ChartColor;
}

/** A line from the centre to each metric of a RadarChart; the keyboard's metric is drawn stronger. */
export function RadarAxis({ stroke, className }: RadarAxisProps) {
  const radar = useRadar();
  const paint = stroke ? chartColorVar(stroke) : CHART_CHROME.grid;
  return (
    <g data-slot="chart-radar-axis" className={className}>
      {radar.metrics.map((metric, i) => {
        const end = polarPoint(
          radar.angleFor(i),
          radar.radius * radar.revealProgress,
        );
        const active = radar.activeMetric === i;
        return (
          <line
            key={metric.key}
            data-mark="radar-axis"
            x1={0}
            y1={0}
            x2={end.x}
            y2={end.y}
            stroke={active ? CHART_CHROME.crosshair : paint}
            strokeWidth={1}
          />
        );
      })}
    </g>
  );
}
