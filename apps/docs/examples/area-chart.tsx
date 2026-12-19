"use client";

import AreaChart, { Area } from "@repo/smoothui/components/area-chart";
import {
  ChartGrid,
  ChartLegend,
  type ChartStatus,
  ChartTooltip,
  ChartXAxis,
  ChartYAxis,
  PatternPreset,
  type PatternPresetName,
  useChartId,
} from "@repo/smoothui/components/chart";
import ChartShaderReveal from "@repo/smoothui/components/chart-shader-reveal";
import { useMemo, useState } from "react";
import {
  DemoOptionButton,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";
import { ChartEffectOptions, useChartEffect } from "./shared/chart-effects";

interface TrafficRow {
  date: Date;
  direct: number;
  organic: number;
  referral: number;
}

const DAYS = 28;
const LAYOUT_OPTIONS = [
  { label: "Stacked", value: "stacked" },
  { label: "Share of 100%", value: "expand" },
  { label: "Overlapping", value: "overlap" },
] as const;
const STATUS_OPTIONS = [
  { label: "Ready", value: "ready" },
  { label: "Loading", value: "loading" },
  { label: "Empty", value: "empty" },
  { label: "Error", value: "error" },
] as const;

const SERIES = [
  { color: "chart-1", key: "organic", name: "Organic" },
  { color: "chart-2", key: "direct", name: "Direct" },
  { color: "chart-3", key: "referral", name: "Referral" },
] as const;
const AREA_PATTERNS: PatternPresetName[] = [
  "diagonal-up",
  "dots",
  "horizontal-dense",
];

type Layout = (typeof LAYOUT_OPTIONS)[number]["value"];

/** Weekday visits dip on weekends; the seed shifts the shape so new data morphs. */
const visits = (day: number, base: number, growth: number, seed: number) => {
  const weekday = new Date(2026, 10, day + 1).getDay();
  const weekend = weekday === 0 || weekday === 6 ? 0.72 : 1;
  const wave = 1 + Math.sin(day * 0.45 + seed * 1.9) * 0.08;
  return Math.round((base + day * growth) * weekend * wave);
};

const buildRows = (seed: number): TrafficRow[] =>
  Array.from({ length: DAYS }, (_, day) => ({
    date: new Date(2026, 10, day + 1),
    direct: visits(day, 1800, 12, seed + 1),
    organic: visits(day, 3200, 46, seed),
    referral: visits(day, 900, 21, seed + 2),
  }));

const formatShare = (value: number) => `${Math.round(value * 100)}%`;

export const AreaChartDemo = () => {
  const [seed, setSeed] = useState(0);
  const [layout, setLayout] = useState<Layout>("stacked");
  const [status, setStatus] = useState<ChartStatus>("ready");
  const data = useMemo(() => buildRows(seed), [seed]);
  const expand = layout === "expand";
  const fx = useChartEffect();
  const id = useChartId("area-demo");

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <AreaChart
          aria-label="Daily visits by channel, November 2026"
          aspectRatio="16 / 9"
          data={data}
          key={fx.key}
          onRetry={() => setStatus("ready")}
          stacked={layout !== "overlap"}
          stackOffset={expand ? "expand" : "none"}
          status={status}
          summary="Organic search brings most visits and grows through the month; every channel dips on weekends."
          valueFormat={{ maximumFractionDigits: 0 }}
        >
          <ChartGrid />
          {fx.effect === "pattern"
            ? SERIES.map((series, index) => (
                <PatternPreset
                  color={series.color}
                  id={`${id}-${series.key}`}
                  key={`pattern-${series.key}`}
                  preset={AREA_PATTERNS[index]}
                />
              ))
            : null}
          {SERIES.map((series) => (
            <Area
              dataKey={series.key}
              dither={fx.effect === "dither"}
              fadeBottom={70}
              fill={
                fx.effect === "pattern"
                  ? `url(#${id}-${series.key})`
                  : undefined
              }
              key={series.key}
              name={series.name}
            />
          ))}
          {fx.effect === "shader" ? (
            <ChartShaderReveal blend="normal" effect={fx.shader} />
          ) : null}
          <ChartXAxis />
          <ChartYAxis formatValue={expand ? formatShare : undefined} />
          <ChartTooltip />
          <ChartLegend />
        </AreaChart>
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

export default AreaChartDemo;
