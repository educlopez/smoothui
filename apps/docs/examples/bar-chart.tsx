"use client";

import BarChart, {
  Bar,
  BarLollipop,
  BarXAxis,
  BarYAxis,
} from "@repo/smoothui/components/bar-chart";
import {
  ChartGrid,
  ChartLegend,
  type ChartStatus,
  ChartTooltip,
  PatternPreset,
  useChartId,
} from "@repo/smoothui/components/chart";
import { ChartDitherPattern } from "@repo/smoothui/components/chart-dither-pattern";
import { ShaderReveal } from "@repo/smoothui/components/chart-shader-reveal";
import { useMemo, useState } from "react";
import {
  DemoOptionButton,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";
import { ChartEffectOptions, useChartEffect } from "./shared/chart-effects";

type Layout = "grouped" | "stacked" | "horizontal" | "lollipop";

interface RegionRow {
  name: string;
  newBusiness: number;
  renewals: number;
}

const REGIONS = [
  { name: "North America", newBusiness: 182_000, renewals: 241_000 },
  { name: "Europe", newBusiness: 149_000, renewals: 198_000 },
  { name: "Latin America", newBusiness: 71_000, renewals: 64_000 },
  { name: "Asia Pacific", newBusiness: 128_000, renewals: 117_000 },
  { name: "Middle East", newBusiness: 46_000, renewals: 39_000 },
];

const LAYOUT_OPTIONS = [
  { label: "Grouped", value: "grouped" },
  { label: "Stacked", value: "stacked" },
  { label: "Horizontal", value: "horizontal" },
  { label: "Lollipop", value: "lollipop" },
] as const;

const STATUS_OPTIONS = [
  { label: "Ready", value: "ready" },
  { label: "Loading", value: "loading" },
  { label: "Empty", value: "empty" },
  { label: "Error", value: "error" },
] as const;

/** A deterministic wobble so the same quarter always looks the same. */
const wobble = (index: number, seed: number) =>
  1 + Math.sin((index + 1) * 2.1 + seed * 1.9) * 0.14;

const buildRows = (seed: number): RegionRow[] =>
  REGIONS.map((region, index) => ({
    name: region.name,
    newBusiness: Math.round(region.newBusiness * wobble(index, seed)),
    renewals: Math.round(region.renewals * wobble(index + 3, seed)),
  }));

export const BarChartDemo = () => {
  const [layout, setLayout] = useState<Layout>("grouped");
  const [seed, setSeed] = useState(0);
  const [status, setStatus] = useState<ChartStatus>("ready");
  const data = useMemo(() => buildRows(seed), [seed]);
  const horizontal = layout === "horizontal";
  const fx = useChartEffect();
  const id = useChartId("bar-demo");
  const dither = fx.effect === "dither";
  const patternFill = (index: number) =>
    fx.effect === "pattern" ? `url(#${id}-pattern-${index})` : undefined;
  const lollipopFill = () => {
    if (fx.effect === "dither") {
      return `url(#${id}-dither)`;
    }
    return patternFill(0);
  };

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <BarChart
          aria-label="Bookings by region, third quarter"
          aspectRatio="16 / 9"
          data={data}
          key={fx.key}
          onRetry={() => setStatus("ready")}
          orientation={horizontal ? "horizontal" : "vertical"}
          stackGap={layout === "stacked" ? 2 : 0}
          stacked={layout === "stacked"}
          status={status}
          summary="North America books the most, with renewals ahead of new business. Latin America and Asia Pacific win more new business than they renew."
          valueFormat={{
            compact: true,
            currency: "USD",
            maximumFractionDigits: 0,
            style: "currency",
          }}
        >
          <ChartGrid />
          {fx.effect === "pattern" ? (
            <>
              <PatternPreset
                color="chart-1"
                id={`${id}-pattern-0`}
                preset="diagonal-up"
              />
              <PatternPreset
                color="chart-2"
                id={`${id}-pattern-1`}
                preset="dots"
              />
            </>
          ) : null}
          {fx.effect === "dither" && layout === "lollipop" ? (
            <ChartDitherPattern
              cell={2}
              color="chart-1"
              from={0.6}
              id={`${id}-dither`}
              kind="flat"
            />
          ) : null}
          {layout === "lollipop" ? (
            <BarLollipop
              dataKey="renewals"
              fill={lollipopFill()}
              name="Renewals"
            />
          ) : (
            <>
              <Bar
                dataKey="renewals"
                dither={dither}
                fill={patternFill(0)}
                name="Renewals"
              />
              <Bar
                dataKey="newBusiness"
                dither={dither}
                fill={patternFill(1)}
                name="New business"
              />
            </>
          )}
          {fx.effect === "shader" ? (
            <ShaderReveal blend="normal" effect={fx.shader} />
          ) : null}
          <BarXAxis />
          <BarYAxis />
          <ChartTooltip />
          <ChartLegend />
        </BarChart>
      </div>
      <DemoOptionsPanel>
        <ChartEffectOptions state={fx} />
        <DemoOptionSelect
          label="Layout"
          onValueChange={(value) => setLayout(value as Layout)}
          options={LAYOUT_OPTIONS}
          value={layout}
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

export default BarChartDemo;
