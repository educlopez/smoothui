"use client";

import {
  ChartCenterStat,
  type FormatNumberOptions,
  formatNumber,
} from "@repo/smoothui/components/chart";
import { withPolarLayer } from "@repo/smoothui/components/polar-chart";
import type * as React from "react";
import { type PieDatum, usePie } from "./pie-context";

export interface PieCenterRenderProps {
  /** The active slice, or undefined at rest. */
  data?: PieDatum;
  isHovered: boolean;
  /** The active slice's label, or `defaultLabel` at rest. */
  label: string;
  /** The active slice's value, or the total at rest. */
  value: number;
}

export interface PieCenterProps {
  /** Custom content, called at rest and for the active slice. */
  children?: (props: PieCenterRenderProps) => React.ReactNode;
  className?: string;
  /** Label at rest. Defaults to `messages.total` ("Total"). */
  defaultLabel?: string;
  /** Shrinks, then compacts, then truncates the value so it never leaves the hole. Defaults to true. */
  fit?: boolean;
  labelClassName?: string;
  /** Text before the value. */
  prefix?: string;
  /** Text after the value. */
  suffix?: string;
  valueClassName?: string;
  /** `percent` shows the active slice's share of the total (100 % at rest). Defaults to `value`. */
  valueDisplay?: "value" | "percent";
  /** `format-number` options for the value, in the chart locale. Defaults to the chart's formatting. */
  valueFormat?: FormatNumberOptions;
}

function PieCenterImpl({
  defaultLabel,
  valueFormat,
  prefix,
  suffix,
  valueDisplay = "value",
  children,
  className,
  fit = true,
  valueClassName,
  labelClassName,
}: PieCenterProps) {
  const pie = usePie();
  if (pie.innerRadius <= 0) {
    return null;
  }
  const active =
    pie.activeIndex === null ? undefined : pie.data[pie.activeIndex];
  const value = active ? Math.max(0, Number(active.value) || 0) : pie.total;
  const label = active ? active.label : (defaultLabel ?? pie.messages.total);
  let text = pie.format.value(value);
  let compact: string | undefined = pie.format.tick(value);
  if (valueDisplay === "percent") {
    text = formatNumber(
      pie.total > 0 ? (value / pie.total) * 100 : 0,
      { style: "percent", ...valueFormat },
      pie.format.locale,
    );
    compact = undefined;
  } else if (valueFormat) {
    text = formatNumber(value, valueFormat, pie.format.locale);
    compact = formatNumber(
      value,
      { ...valueFormat, compact: true },
      pie.format.locale,
    );
  }
  const affix = (s: string) => `${prefix ?? ""}${s}${suffix ?? ""}`;
  return (
    <div
      data-slot="chart-pie-center"
      className="absolute inset-0 flex items-center justify-center"
    >
      <ChartCenterStat
        radius={pie.innerRadius}
        fit={fit}
        value={children ? undefined : affix(text)}
        compactValue={compact === undefined ? undefined : affix(compact)}
        label={children ? undefined : label}
        className={className}
        valueClassName={valueClassName}
        labelClassName={labelClassName}
      >
        {children
          ? children({ data: active, isHovered: Boolean(active), label, value })
          : null}
      </ChartCenterStat>
    </div>
  );
}

/** The value in the middle of a donut: the active slice, or the total at rest. Needs `innerRadius` above 0. */
export const PieCenter = withPolarLayer(PieCenterImpl, "overlay");
