"use client";

import {
  CHART_CHROME,
  type ChartColor,
  chartColorVar,
} from "@repo/smoothui/components/chart";
import { polarPoint } from "@repo/smoothui/components/polar-chart";
import { type RingDatum, useRing } from "./ring-context";

export interface RingLabelsProps {
  className?: string;
  /** Role of the labels when `colorByRing` is off. Defaults to the muted label role. */
  color?: ChartColor;
  /** Paint each label in its ring's role instead of the muted label role. Defaults to false. */
  colorByRing?: boolean;
  /** Font size in pixels. Defaults to the ring width, between 10 and 12. */
  fontSize?: number;
  /** Label text per ring. Defaults to the datum's `label`. */
  format?: (data: RingDatum, index: number) => string;
  /** Distance before each ring's start, in pixels. Defaults to 0.6 × `fontSize`. */
  offset?: number;
}

/**
 * Each ring's label, just before the ring's start angle and aligned with its bar. Best on partial arcs, where the
 * start has open space.
 */
export function RingLabels({
  format,
  colorByRing = false,
  color,
  fontSize,
  offset,
  className,
}: RingLabelsProps) {
  const ring = useRing();
  const size = fontSize ?? Math.min(12, Math.max(10, ring.strokeWidth));
  const gap = offset ?? size * 0.6;
  const theta = ring.startAngle;
  // Direction that leads away from the arc, backwards along its tangent at the start.
  const back = { x: -Math.cos(theta), y: -Math.sin(theta) };
  const horizontal = Math.abs(back.x) >= Math.abs(back.y);
  return (
    <g data-slot="chart-ring-labels" className={className}>
      {ring.data.map((datum, index) => {
        const geometry = ring.rings[index];
        if (!geometry) {
          return null;
        }
        const mid = (geometry.innerRadius + geometry.outerRadius) / 2;
        const base = polarPoint(theta, mid);
        const x = base.x + back.x * gap;
        const y = base.y + back.y * gap;
        const dimmed = ring.activeIndex !== null && ring.activeIndex !== index;
        const visible =
          ring.drawnProgress[index] > 0 || ring.progress[index] === 0
            ? ring.revealProgress
            : 0;
        let fill: string = CHART_CHROME.label;
        if (colorByRing) {
          fill = chartColorVar(ring.colorFor(index), index);
        } else if (color) {
          fill = chartColorVar(color);
        }
        // Vertical starts read bottom to top, extending away from the arc.
        const rotation = horizontal ? 0 : -90;
        const forward = horizontal ? back.x > 0 : back.y <= 0;
        const anchor = forward ? "start" : "end";
        return (
          <text
            key={datum.label}
            data-mark="ring-label"
            x={x}
            y={y}
            fontSize={size}
            fill={fill}
            textAnchor={anchor}
            dominantBaseline="middle"
            opacity={(dimmed ? 0.4 : 1) * visible}
            transform={rotation ? `rotate(${rotation} ${x} ${y})` : undefined}
          >
            {format ? format(datum, index) : datum.label}
          </text>
        );
      })}
    </g>
  );
}
