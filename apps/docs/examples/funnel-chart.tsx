"use client";

import {
  type ChartStatus,
  PatternPreset,
  useChartId,
} from "@repo/smoothui/components/chart";
import { ChartDitherPattern } from "@repo/smoothui/components/chart-dither-pattern";
import { ShaderReveal } from "@repo/smoothui/components/chart-shader-reveal";
import FunnelChart, {
  type FunnelStage,
} from "@repo/smoothui/components/funnel-chart";
import { useState } from "react";
import { DemoOptionSelect, DemoOptionsPanel } from "./demo-options";
import { ChartEffectOptions, useChartEffect } from "./shared/chart-effects";

const STAGES: FunnelStage[] = [
  { label: "Visits", value: 48_200 },
  { label: "Signed up", value: 12_640 },
  { label: "Activated", value: 7910 },
  { label: "Started trial", value: 4120 },
  { label: "Paid", value: 1850 },
];

const ORIENTATION_OPTIONS = [
  { label: "Horizontal", value: "horizontal" },
  { label: "Vertical", value: "vertical" },
] as const;

const STATUS_OPTIONS = [
  { label: "Ready", value: "ready" },
  { label: "Loading", value: "loading" },
  { label: "Empty", value: "empty" },
  { label: "Error", value: "error" },
] as const;

export const FunnelChartDemo = () => {
  const [orientation, setOrientation] = useState<"horizontal" | "vertical">(
    "horizontal",
  );
  const [status, setStatus] = useState<ChartStatus>("ready");
  const fx = useChartEffect();
  const id = useChartId("funnel-demo");
  const horizontal = orientation === "horizontal";
  let fill: string | undefined;
  if (fx.effect === "dither") {
    fill = `url(#${id}-dither)`;
  } else if (fx.effect === "pattern") {
    fill = `url(#${id}-pattern)`;
  }

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <FunnelChart
          aria-label="Signup funnel, last 30 days"
          data={STAGES}
          fill={fill}
          key={`${orientation}-${fx.key}`}
          onRetry={() => setStatus("ready")}
          orientation={orientation}
          status={status}
          summary="Of 48,200 visits, 26% signed up and 3.8% became paying customers."
        >
          {fx.effect === "dither" ? (
            <ChartDitherPattern
              direction={horizontal ? "right" : "down"}
              from={1}
              height={504}
              id={`${id}-dither`}
              kind="linear"
              to={0.2}
              width={672}
            />
          ) : null}
          {fx.effect === "pattern" ? (
            <PatternPreset id={`${id}-pattern`} preset="diagonal-up" />
          ) : null}
          {fx.effect === "shader" ? (
            <ShaderReveal blend="normal" effect={fx.shader} />
          ) : null}
        </FunnelChart>
      </div>
      <DemoOptionsPanel>
        <ChartEffectOptions state={fx} />
        <DemoOptionSelect
          label="Orientation"
          onValueChange={(value) =>
            setOrientation(value as "horizontal" | "vertical")
          }
          options={ORIENTATION_OPTIONS}
          value={orientation}
        />
        <DemoOptionSelect
          label="State"
          onValueChange={(value) => setStatus(value as ChartStatus)}
          options={STATUS_OPTIONS}
          value={status}
        />
      </DemoOptionsPanel>
    </div>
  );
};

export default FunnelChartDemo;
