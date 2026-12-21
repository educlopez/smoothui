"use client";

import {
  type ChartStatus,
  PatternPreset,
  type PatternPresetName,
  paletteColor,
  useChartId,
} from "@repo/smoothui/components/chart";
import { ShaderReveal } from "@repo/smoothui/components/chart-shader-reveal";
import RingChart, {
  Ring,
  RingCenter,
  RingGrid,
  RingLabels,
} from "@repo/smoothui/components/ring-chart";
import { useMemo, useState } from "react";
import {
  DemoOptionButton,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";
import { ChartEffectOptions, useChartEffect } from "./shared/chart-effects";

const GOALS = [
  { label: "Orders shipped", maxValue: 2200, value: 1840 },
  { label: "Returns processed", maxValue: 400, value: 310 },
  { label: "Tickets closed", maxValue: 1000, value: 960 },
];

const RING_PATTERNS: PatternPresetName[] = [
  "diagonal-up",
  "dots",
  "horizontal-dense",
];

const ARC_OPTIONS = [
  { label: "Full circle", value: "full" },
  { label: "Three quarters", value: "arc" },
] as const;
type RingArc = (typeof ARC_OPTIONS)[number]["value"];

const STATUS_OPTIONS = [
  { label: "Ready", value: "ready" },
  { label: "Loading", value: "loading" },
  { label: "Empty", value: "empty" },
  { label: "Error", value: "error" },
] as const;

/** This week's progress, nudged deterministically so each refresh reads as a new week. */
const buildGoals = (seed: number) =>
  GOALS.map((goal, index) => ({
    ...goal,
    value: Math.round(
      Math.min(
        goal.maxValue,
        goal.value * (1 + Math.sin((index + 2) * 1.3 + seed * 2.1) * 0.15),
      ),
    ),
  }));

export const RingChartDemo = () => {
  const [seed, setSeed] = useState(0);
  const [arc, setArc] = useState<RingArc>("full");
  const [status, setStatus] = useState<ChartStatus>("ready");
  const data = useMemo(() => buildGoals(seed), [seed]);
  const full = arc === "full";
  const startAngle = full ? 0 : -Math.PI;
  const endAngle = full ? 2 * Math.PI : Math.PI / 2;
  const fx = useChartEffect();
  const id = useChartId("ring-demo");
  const ringFill = (index: number) =>
    fx.effect === "pattern" ? `url(#${id}-pattern-${index})` : undefined;

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-xs">
        <RingChart
          aria-label="Weekly fulfilment goals"
          data={data}
          endAngle={endAngle}
          key={fx.key}
          onRetry={() => setStatus("ready")}
          startAngle={startAngle}
          status={status}
          summary="Tickets closed is nearly at goal; orders shipped and returns processed are past three quarters."
        >
          {full ? null : <RingGrid />}
          {fx.effect === "pattern"
            ? data.map((goal, index) => (
                <PatternPreset
                  color={paletteColor(index)}
                  id={`${id}-pattern-${index}`}
                  key={`pattern-${goal.label}`}
                  preset={RING_PATTERNS[index % RING_PATTERNS.length]}
                />
              ))
            : null}
          {data.map((goal, index) => (
            <Ring
              dither={fx.effect === "dither"}
              fill={ringFill(index)}
              index={index}
              key={goal.label}
            />
          ))}
          {fx.effect === "shader" ? (
            <ShaderReveal blend="normal" effect={fx.shader} />
          ) : null}
          {full ? (
            <RingCenter defaultLabel="Completed" />
          ) : (
            <RingLabels colorByRing />
          )}
        </RingChart>
      </div>
      <DemoOptionsPanel>
        <ChartEffectOptions state={fx} />
        <DemoOptionSelect
          label="Arc"
          onValueChange={(value) => setArc(value as RingArc)}
          options={ARC_OPTIONS}
          value={arc}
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

export default RingChartDemo;
