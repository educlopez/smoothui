"use client";

import { BarXAxis, BarYAxis } from "@repo/smoothui/components/bar-chart";
import BoxPlotChart, {
  useBoxPlotTooltipRows,
} from "@repo/smoothui/components/box-plot-chart";
import {
  ChartGrid,
  type ChartStatus,
  ChartTooltip,
  PatternPreset,
  useChartId,
} from "@repo/smoothui/components/chart";
import { ShaderReveal } from "@repo/smoothui/components/chart-shader-reveal";
import { useMemo, useState } from "react";
import {
  DemoOptionButton,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";
import { ChartEffectOptions, useChartEffect } from "./shared/chart-effects";

type Whisker = "iqr" | "minmax";

interface ServiceRow {
  name: string;
  values: number[];
}

/** Typical latency and spread per service, in milliseconds. */
const SERVICES = [
  { median: 82, name: "Auth", spread: 18 },
  { median: 140, name: "Search", spread: 46 },
  { median: 64, name: "Catalog", spread: 12 },
  { median: 210, name: "Checkout", spread: 58 },
  { median: 118, name: "Payments", spread: 30 },
];
const SAMPLES = 40;

const WHISKER_OPTIONS = [
  { label: "1.5 × IQR", value: "iqr" },
  { label: "Min to max", value: "minmax" },
] as const;

const STATUS_OPTIONS = [
  { label: "Ready", value: "ready" },
  { label: "Loading", value: "loading" },
  { label: "Empty", value: "empty" },
  { label: "Error", value: "error" },
] as const;

/** A deterministic value in [-1, 1] for a sample, so every render draws the same boxes. */
const noise = (service: number, sample: number, seed: number) =>
  Math.sin(service * 12.9898 + sample * 78.233 + seed * 3.17) *
  Math.cos(sample * 0.71 + seed);

const buildRows = (seed: number): ServiceRow[] =>
  SERVICES.map((service, index) => ({
    name: service.name,
    values: Array.from({ length: SAMPLES }, (_, sample) => {
      const tail = sample % 13 === 0 ? service.spread * 2.4 : 0;
      return Math.max(
        8,
        Math.round(
          service.median + noise(index, sample, seed) * service.spread + tail,
        ),
      );
    }),
  }));

export const BoxPlotChartDemo = () => {
  const [whisker, setWhisker] = useState<Whisker>("iqr");
  const [seed, setSeed] = useState(0);
  const [status, setStatus] = useState<ChartStatus>("ready");
  const data = useMemo(() => buildRows(seed), [seed]);
  const tooltipRows = useBoxPlotTooltipRows();
  const fx = useChartEffect();
  const id = useChartId("box-plot-demo");

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <BoxPlotChart
          aria-label="Response time per service, last hour"
          aspectRatio="16 / 9"
          data={data}
          dither={fx.effect === "dither" ? { cell: 2, gap: 1 } : undefined}
          fill={fx.effect === "pattern" ? `url(#${id}-pattern)` : undefined}
          key={fx.key}
          onRetry={() => setStatus("ready")}
          status={status}
          summary="Checkout is the slowest service and spreads the most; Catalog is the fastest and the most consistent."
          valueFormat={{ maximumFractionDigits: 0, unit: "ms" }}
          whisker={whisker === "minmax" ? "minmax" : 1.5}
        >
          <ChartGrid />
          {fx.effect === "pattern" ? (
            <PatternPreset
              color="chart-1"
              id={`${id}-pattern`}
              preset="diagonal-up-dense"
            />
          ) : null}
          {fx.effect === "shader" ? (
            <ShaderReveal blend="normal" effect={fx.shader} />
          ) : null}
          <BarXAxis />
          <BarYAxis />
          <ChartTooltip rows={tooltipRows} />
        </BoxPlotChart>
      </div>
      <DemoOptionsPanel>
        <ChartEffectOptions state={fx} />
        <DemoOptionSelect
          label="Whiskers"
          onValueChange={(value) => setWhisker(value as Whisker)}
          options={WHISKER_OPTIONS}
          value={whisker}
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

export default BoxPlotChartDemo;
