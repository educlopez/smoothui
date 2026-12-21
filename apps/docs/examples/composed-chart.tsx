"use client";

import {
  ChartGrid,
  ChartLegend,
  type ChartStatus,
  ChartTooltip,
  ChartXAxis,
  ChartYAxis,
  PatternPreset,
  useChartId,
} from "@repo/smoothui/components/chart";
import { ChartDitherPattern } from "@repo/smoothui/components/chart-dither-pattern";
import ChartShaderReveal from "@repo/smoothui/components/chart-shader-reveal";
import ComposedChart, {
  Area,
  Line,
  SeriesBar,
} from "@repo/smoothui/components/composed-chart";
import { useMemo, useState } from "react";
import {
  DemoOptionButton,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";
import { ChartEffectOptions, useChartEffect } from "./shared/chart-effects";

type Overlay = "line" | "area";

interface OrderRow {
  conversion: number;
  date: Date;
  orders: number;
}

const BASE_ORDERS = [
  1840, 1910, 2230, 2105, 2480, 2620, 2390, 2710, 2950, 3120, 3480, 3910,
];
const BASE_CONVERSION = [
  2.1, 2.2, 2.6, 2.4, 2.8, 2.9, 2.7, 3.0, 3.2, 3.3, 3.6, 3.9,
];

const OVERLAY_OPTIONS = [
  { label: "Line", value: "line" },
  { label: "Area", value: "area" },
] as const;

const STATUS_OPTIONS = [
  { label: "Ready", value: "ready" },
  { label: "Loading", value: "loading" },
  { label: "Empty", value: "empty" },
  { label: "Error", value: "error" },
] as const;

/** A deterministic wobble so the same year always looks the same. */
const wobble = (month: number, seed: number) =>
  1 + Math.sin((month + 1) * 1.9 + seed * 2.3) * 0.08;

const buildRows = (seed: number): OrderRow[] =>
  BASE_ORDERS.map((orders, month) => ({
    conversion:
      Math.round(BASE_CONVERSION[month] * wobble(month + 5, seed) * 10) / 10,
    date: new Date(2026, month, 1),
    orders: Math.round(orders * wobble(month, seed)),
  }));

export const ComposedChartDemo = () => {
  const [overlay, setOverlay] = useState<Overlay>("line");
  const [seed, setSeed] = useState(0);
  const [status, setStatus] = useState<ChartStatus>("ready");
  const data = useMemo(() => buildRows(seed), [seed]);
  const fx = useChartEffect();
  const id = useChartId("composed-demo");
  let barFill: string | undefined;
  if (fx.effect === "dither") {
    barFill = `url(#${id}-dither)`;
  } else if (fx.effect === "pattern") {
    barFill = `url(#${id}-pattern)`;
  }

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <ComposedChart
          aria-label="Monthly orders and conversion rate, 2026"
          aspectRatio="16 / 9"
          data={data}
          key={fx.key}
          onRetry={() => setStatus("ready")}
          status={status}
          summary="Orders roughly double over the year, and the conversion rate climbs with them from about 2% to almost 4%."
          xFormat={{ month: "short" }}
        >
          <ChartGrid />
          {fx.effect === "dither" ? (
            <ChartDitherPattern
              color="chart-1"
              from={1}
              id={`${id}-dither`}
              kind="linear"
              to={0.15}
            />
          ) : null}
          {fx.effect === "pattern" ? (
            <PatternPreset
              color="chart-1"
              id={`${id}-pattern`}
              preset="diagonal-up-dense"
            />
          ) : null}
          <SeriesBar
            dataKey="orders"
            fill={barFill}
            fillOpacity={0.85}
            name="Orders"
          />
          {overlay === "line" ? (
            <Line
              color="chart-2"
              dataKey="conversion"
              name="Conversion"
              showMarkers
              yAxisId="right"
            />
          ) : (
            <Area
              color="chart-2"
              dataKey="conversion"
              name="Conversion"
              yAxisId="right"
            />
          )}
          {fx.effect === "shader" ? (
            <ChartShaderReveal blend="normal" effect={fx.shader} />
          ) : null}
          <ChartXAxis />
          <ChartYAxis />
          <ChartYAxis formatValue={(value) => `${value}%`} yAxisId="right" />
          <ChartTooltip />
          <ChartLegend />
        </ComposedChart>
      </div>
      <DemoOptionsPanel>
        <ChartEffectOptions state={fx} />
        <DemoOptionSelect
          label="Rate as"
          onValueChange={(value) => setOverlay(value as Overlay)}
          options={OVERLAY_OPTIONS}
          value={overlay}
        />
        <DemoOptionSelect
          label="State"
          onValueChange={(value) => setStatus(value as ChartStatus)}
          options={STATUS_OPTIONS}
          value={status}
        />
        <DemoOptionButton onClick={() => setSeed((value) => value + 1)}>
          New data
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
};

export default ComposedChartDemo;
