"use client";

import {
  CHART_CHROME,
  type ChartColor,
  chartColorVar,
  formatNumber,
} from "@repo/smoothui/components/chart";
import {
  polarPoint,
  polarTextAnchor,
} from "@repo/smoothui/components/polar-chart";
import { useRing } from "./ring-context";

export interface RingGridProps {
  className?: string;
  /** Tick label size in pixels. Defaults to 11. */
  fontSize?: number;
  /** Role of the tick labels. Defaults to the muted label role. */
  labelColor?: ChartColor;
  /** Gap between spoke end and label, in pixels. Defaults to 4. */
  labelOffset?: number;
  /** Tick labels outside the arc. Defaults to true. */
  showLabels?: boolean;
  /** Spokes across the rings. Defaults to true. */
  showSpokes?: boolean;
  /** Role of the spokes. Defaults to the border role. */
  stroke?: ChartColor;
  /** Spoke opacity. Defaults to 1 (the border role is already faint). */
  strokeOpacity?: number;
  /** Tick label of a fraction. Defaults to a percentage in the chart locale. */
  tickFormat?: (fraction: number) => string;
  /** Spoke overhang past the outermost ring, in pixels. Defaults to 4. */
  tickLength?: number;
  /** Number of equal intervals, or explicit fractions such as `[0, 0.5, 1]`. Defaults to 4. */
  ticks?: number | number[];
}

/** Spokes across the rings at progress intervals, with tick labels outside the arc. Place it before the rings. */
export function RingGrid({
  ticks = 4,
  tickFormat,
  showSpokes = true,
  showLabels = true,
  stroke,
  strokeOpacity = 1,
  tickLength = 4,
  labelColor,
  fontSize = 11,
  labelOffset = 4,
  className,
}: RingGridProps) {
  const ring = useRing();
  const outer = ring.rings[0]?.outerRadius ?? 0;
  const inner = ring.rings.at(-1)?.innerRadius ?? 0;
  if (outer <= 0) {
    return null;
  }
  const fractions = Array.isArray(ticks)
    ? ticks
    : Array.from(
        { length: Math.max(1, Math.floor(ticks)) + 1 },
        (_, i) => i / Math.max(1, Math.floor(ticks)),
      );
  const sweep = ring.endAngle - ring.startAngle;
  const fullCircle = Math.abs(Math.abs(sweep) - 2 * Math.PI) < 1e-6;
  const visible = fullCircle
    ? fractions.filter((f) => f < 1 - 1e-9)
    : fractions;
  const label =
    tickFormat ??
    ((f: number) =>
      formatNumber(
        f * 100,
        { maximumFractionDigits: 0, style: "percent" },
        ring.format.locale,
      ));
  const progress = ring.revealProgress;
  return (
    <g data-slot="chart-ring-grid" className={className} opacity={progress}>
      {visible.map((fraction) => {
        const angle = ring.startAngle + sweep * fraction;
        const a = polarPoint(angle, inner);
        const b = polarPoint(angle, outer + tickLength);
        const t = polarPoint(
          angle,
          outer + tickLength + labelOffset + fontSize * 0.6,
        );
        const sin = Math.sin(angle);
        const anchor = polarTextAnchor(sin, 0.3);
        return (
          <g key={fraction} data-mark="ring-grid-tick">
            {showSpokes ? (
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={stroke ? chartColorVar(stroke) : CHART_CHROME.grid}
                strokeOpacity={strokeOpacity}
                strokeWidth={1}
              />
            ) : null}
            {showLabels ? (
              <text
                x={t.x}
                y={t.y}
                textAnchor={anchor}
                dominantBaseline="middle"
                fontSize={fontSize}
                className="tabular-nums"
                fill={
                  labelColor ? chartColorVar(labelColor) : CHART_CHROME.label
                }
              >
                {label(fraction)}
              </text>
            ) : null}
          </g>
        );
      })}
    </g>
  );
}
