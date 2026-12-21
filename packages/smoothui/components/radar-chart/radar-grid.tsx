"use client";

import {
  CHART_CHROME,
  type ChartColor,
  chartColorVar,
} from "@repo/smoothui/components/chart";
import { polarPoint } from "@repo/smoothui/components/polar-chart";
import { useRadar } from "./radar-context";

export interface RadarGridProps {
  className?: string;
  /** `circle` draws rings, `polygon` a web with a corner on each axis. Defaults to `circle`. */
  shape?: "circle" | "polygon";
  /** Value labels on each level, along the first axis. Defaults to true. */
  showLabels?: boolean;
  /** Role of the grid lines. Defaults to the border role. */
  stroke?: ChartColor;
}

/** The concentric levels of a RadarChart, with their values. */
export function RadarGrid({
  showLabels = true,
  shape = "circle",
  stroke,
  className,
}: RadarGridProps) {
  const radar = useRadar();
  if (radar.radius <= 0) {
    return null;
  }
  const paint = stroke ? chartColorVar(stroke) : CHART_CHROME.grid;
  const scale = radar.revealProgress;
  const levels = Array.from(
    { length: radar.levels },
    (_, i) => (i + 1) / radar.levels,
  );
  return (
    <g data-slot="chart-radar-grid" className={className}>
      {levels.map((fraction) => {
        const r = radar.radius * fraction * scale;
        if (shape === "polygon" && radar.metrics.length >= 3) {
          const points = radar.metrics
            .map((_, i) => {
              const p = polarPoint(radar.angleFor(i), r);
              return `${p.x},${p.y}`;
            })
            .join(" ");
          return (
            <polygon
              key={fraction}
              data-mark="radar-level"
              points={points}
              fill="none"
              stroke={paint}
              strokeWidth={1}
            />
          );
        }
        return (
          <circle
            key={fraction}
            data-mark="radar-level"
            r={r}
            fill="none"
            stroke={paint}
            strokeWidth={1}
            strokeDasharray={fraction < 1 ? "4 4" : undefined}
          />
        );
      })}
      {showLabels
        ? levels.map((fraction) => (
            <text
              key={`label-${fraction}`}
              x={4}
              y={-radar.radius * fraction * scale}
              dominantBaseline="middle"
              fontSize={10}
              className="tabular-nums"
              fill={CHART_CHROME.label}
              opacity={scale}
            >
              {radar.format.tick(radar.maxValue * fraction)}
            </text>
          ))
        : null}
    </g>
  );
}
