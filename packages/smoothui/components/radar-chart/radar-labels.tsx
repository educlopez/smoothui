"use client";

import {
  CHART_CHROME,
  estimateLabelWidth,
} from "@repo/smoothui/components/chart";
import {
  polarPoint,
  polarTextAnchor,
} from "@repo/smoothui/components/polar-chart";
import { useRadar } from "./radar-context";

export interface RadarLabelsProps {
  className?: string;
  /** Font size in pixels. Defaults to 11. */
  fontSize?: number;
  /** Hovering a label makes its metric active, as the keyboard does. Defaults to false. */
  interactive?: boolean;
  /** Distance from the outermost level, in pixels. Defaults to 24. */
  offset?: number;
}

/** Each metric's label around a RadarChart. */
export function RadarLabels({
  offset = 24,
  fontSize = 11,
  interactive = false,
  className,
}: RadarLabelsProps) {
  const radar = useRadar();
  return (
    <g
      data-slot="chart-radar-labels"
      className={className}
      opacity={radar.revealProgress}
    >
      {radar.metrics.map((metric, i) => {
        const angle = radar.angleFor(i);
        const p = polarPoint(angle, radar.radius + offset);
        const sin = Math.sin(angle);
        const anchor = polarTextAnchor(sin, 0.2);
        const halfWidth = (radar.width ?? Number.POSITIVE_INFINITY) / 2;
        const labelWidth = estimateLabelWidth(metric.label, fontSize) + 4;
        const edge = Math.max(0, halfWidth - labelWidth);
        const x =
          anchor === "middle"
            ? p.x
            : Math.sign(p.x) * Math.min(Math.abs(p.x), edge);
        const active = radar.activeMetric === i;
        return (
          <text
            key={metric.key}
            data-mark="radar-label"
            x={x}
            y={p.y}
            textAnchor={anchor}
            dominantBaseline="middle"
            fontSize={fontSize}
            fontWeight={active ? 600 : undefined}
            fill={active ? CHART_CHROME.foreground : CHART_CHROME.label}
            onPointerEnter={
              interactive && radar.interactive
                ? () => radar.setActiveMetric(i)
                : undefined
            }
            onPointerLeave={
              interactive && radar.interactive
                ? () => radar.setActiveMetric(null)
                : undefined
            }
          >
            {metric.label}
          </text>
        );
      })}
    </g>
  );
}
