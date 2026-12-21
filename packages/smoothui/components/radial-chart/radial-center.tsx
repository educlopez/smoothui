"use client";

import {
  ChartCenterStat,
  type FormatNumberOptions,
  formatNumber,
} from "@repo/smoothui/components/chart";
import {
  radialNumberAt,
  useRadialMessages,
} from "@repo/smoothui/components/polar-chart";
import type * as React from "react";
import { useRadialChart, withRadialPart } from "./radial-context";

/** What a RadialCenter render function receives. */
export interface RadialCenterState {
  datum: Record<string, unknown> | null;
  /** The hovered bin, or null at rest. */
  index: number | null;
  /** True when the hovered bin is a future bin. */
  isFuture: boolean;
  /** The hovered bin's label, or null at rest. */
  label: string | null;
  /** Per-series totals over present bins. */
  totals: Record<string, number>;
  /** The hovered bin's per-series values (0 for missing), or an empty object at rest. */
  values: Record<string, number>;
}

export interface RadialCenterProps extends Omit<
  React.ComponentProps<"div">,
  "children" | "prefix"
> {
  /** Full control over the content. */
  children?: (state: RadialCenterState) => React.ReactNode;
  /** Label under the value at rest. Defaults to `messages.total` ("Total"). */
  defaultLabel?: string;
  /** Shrinks, then compacts, then truncates the value so it never leaves the hole. Defaults to true. */
  fit?: boolean;
  /** `format-number` options for the value, in the chart locale. Defaults to the chart's value format. */
  formatOptions?: FormatNumberOptions;
  labelClassName?: string;
  /** Text before the value. */
  prefix?: string;
  /** Text after the value. */
  suffix?: string;
  valueClassName?: string;
}

function RadialCenterImpl({
  defaultLabel,
  formatOptions,
  prefix,
  suffix,
  className,
  valueClassName,
  labelClassName,
  children,
  fit = true,
  ...props
}: RadialCenterProps) {
  const chart = useRadialChart();
  const messages = useRadialMessages();
  const index = chart.hoveredIndex;
  const datum = index === null ? null : (chart.data[index] ?? null);
  const values: Record<string, number> = {};
  if (datum) {
    for (const s of chart.series) {
      values[s.dataKey] = radialNumberAt(datum, s.dataKey) ?? 0;
    }
  }
  const state: RadialCenterState = {
    datum,
    index,
    isFuture: index === null ? false : Boolean(chart.futureBins[index]),
    label: index === null ? null : chart.binLabel(index),
    totals: chart.totals,
    values,
  };
  const sum = Object.values(datum ? values : chart.totals).reduce(
    (a, b) => a + b,
    0,
  );
  const text = formatOptions
    ? formatNumber(sum, formatOptions, chart.format.locale)
    : chart.format.value(sum);
  const compact = formatOptions
    ? formatNumber(
        sum,
        { ...formatOptions, compact: true },
        chart.format.locale,
      )
    : chart.format.tick(sum);
  const affix = (s: string) => `${prefix ?? ""}${s}${suffix ?? ""}`;

  return (
    <ChartCenterStat
      {...props}
      data-slot="radial-center"
      radius={chart.centerRadius}
      fit={fit}
      value={children ? undefined : affix(text)}
      compactValue={children ? undefined : affix(compact)}
      label={
        children ? undefined : (state.label ?? defaultLabel ?? messages.total)
      }
      className={className}
      valueClassName={valueClassName}
      labelClassName={labelClassName}
    >
      {children ? children(state) : null}
    </ChartCenterStat>
  );
}

/** The statistic in the hole: the sum of the totals at rest, the hovered bin's sum while hovering. */
export const RadialCenter = withRadialPart(RadialCenterImpl, "center");
