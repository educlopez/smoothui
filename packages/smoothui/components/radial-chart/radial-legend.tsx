"use client";

import { chartColorVar } from "@repo/smoothui/components/chart";
import { useRadialMessages } from "@repo/smoothui/components/polar-chart";
import { cn } from "@repo/smoothui-utils";
import type * as React from "react";
import { useRadialChart, withRadialPart } from "./radial-context";

export interface RadialLegendProps extends React.ComponentProps<"ul"> {
  /** Formats the per-series totals. Defaults to the chart's value format. */
  formatValue?: (value: number) => string;
  /** Show the totals; turn off when sums mean nothing (temperatures, percentages). Defaults to true. */
  showValues?: boolean;
}

function RadialLegendImpl({
  formatValue,
  showValues = true,
  className,
  ...props
}: RadialLegendProps) {
  const chart = useRadialChart();
  const messages = useRadialMessages();
  const write = formatValue ?? chart.format.value;
  return (
    <ul
      aria-label={messages.legend}
      {...props}
      data-slot="radial-legend"
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs",
        className,
      )}
      onPointerLeave={() => chart.setHoveredSeries(null)}
    >
      {chart.series.map((s) => (
        <li
          key={s.dataKey}
          data-legend-item={s.dataKey}
          className="flex items-center gap-1.5"
          onPointerEnter={() => chart.setHoveredSeries(s.dataKey)}
        >
          <span
            aria-hidden="true"
            className="size-2 shrink-0 rounded-full"
            style={{ background: chartColorVar(s.color, s.index) }}
          />
          <span className="text-muted-foreground">{s.label}</span>
          {showValues ? (
            <span
              className={cn(
                "font-medium tabular-nums",
                !s.emphasize && "text-foreground",
              )}
              style={{
                color: s.emphasize
                  ? chartColorVar(s.color, s.index)
                  : undefined,
              }}
            >
              {write(chart.totals[s.dataKey] ?? 0)}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** Dot, muted label and total per series, below the chart. Hovering an item dims the other series. */
export const RadialLegend = withRadialPart(RadialLegendImpl, "legend");
