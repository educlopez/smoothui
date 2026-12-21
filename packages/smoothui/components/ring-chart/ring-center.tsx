"use client";

import { ChartCenterStat } from "@repo/smoothui/components/chart";
import { withPolarLayer } from "@repo/smoothui/components/polar-chart";
import type * as React from "react";
import { type RingDatum, useRing } from "./ring-context";

export interface RingCenterRenderProps {
  /** The active ring, or undefined at rest. */
  data?: RingDatum;
  isHovered: boolean;
  /** The active ring's label, or `defaultLabel` at rest. */
  label: string;
  /** The active ring's value, or the total at rest. */
  value: number;
}

export interface RingCenterProps {
  /** Custom content, called at rest and for the active ring. */
  children?: (props: RingCenterRenderProps) => React.ReactNode;
  className?: string;
  /** Label at rest. Defaults to `messages.total` ("Total"). */
  defaultLabel?: string;
  /** Shrinks, then compacts, then truncates the value so it never leaves the hole. Defaults to true. */
  fit?: boolean;
  /** Formats the value. Defaults to the chart's formatting in the chart locale. */
  formatValue?: (value: number) => string;
  labelClassName?: string;
  valueClassName?: string;
}

function RingCenterImpl({
  defaultLabel,
  formatValue,
  children,
  className,
  fit = true,
  valueClassName,
  labelClassName,
}: RingCenterProps) {
  const ring = useRing();
  const active =
    ring.activeIndex === null ? undefined : ring.data[ring.activeIndex];
  const value = active ? Number(active.value) || 0 : ring.total;
  const label = active ? active.label : (defaultLabel ?? ring.messages.total);
  const innermost = ring.rings.at(-1);
  const radius = innermost?.innerRadius ?? 0;
  if (radius <= 0) {
    return null;
  }
  return (
    <div
      data-slot="chart-ring-center"
      className="absolute inset-0 flex items-center justify-center"
    >
      <ChartCenterStat
        radius={radius}
        fit={fit}
        value={children ? undefined : (formatValue ?? ring.format.value)(value)}
        compactValue={formatValue ? undefined : ring.format.tick(value)}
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

/** The value in the middle of a RingChart: the active ring, or the total at rest. */
export const RingCenter = withPolarLayer(RingCenterImpl, "overlay");
