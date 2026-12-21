"use client";

import { BarXAxis, BarYAxis } from "@repo/smoothui/components/bar-chart";
import {
  ChartGrid,
  type ChartStatus,
  ChartTooltip,
} from "@repo/smoothui/components/chart";
import { ShaderReveal } from "@repo/smoothui/components/chart-shader-reveal";
import WaterfallChart, {
  useWaterfallTooltipRows,
} from "@repo/smoothui/components/waterfall-chart";
import { useMemo, useState } from "react";
import {
  DemoOptionButton,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";
import { ChartEffectOptions, useChartEffect } from "./shared/chart-effects";

interface BridgeRow {
  name: string;
  total?: boolean;
  value?: number;
}

const STEPS: BridgeRow[] = [
  { name: "2025 revenue", total: true, value: 4_200_000 },
  { name: "New customers", value: 1_150_000 },
  { name: "Expansion", value: 640_000 },
  { name: "Price change", value: 310_000 },
  { name: "Churn", value: -820_000 },
  { name: "Downgrades", value: -270_000 },
  { name: "2026 revenue", total: true },
];

const STATUS_OPTIONS = [
  { label: "Ready", value: "ready" },
  { label: "Loading", value: "loading" },
  { label: "Empty", value: "empty" },
  { label: "Error", value: "error" },
] as const;

/** A deterministic wobble so the same scenario always looks the same. */
const wobble = (index: number, seed: number) =>
  1 + Math.sin((index + 1) * 1.3 + seed * 2.7) * 0.22;

const buildRows = (seed: number): BridgeRow[] =>
  STEPS.map((step, index) =>
    step.total || step.value === undefined
      ? step
      : { ...step, value: Math.round(step.value * wobble(index, seed)) },
  );

export const WaterfallChartDemo = () => {
  const [seed, setSeed] = useState(0);
  const [status, setStatus] = useState<ChartStatus>("ready");
  const data = useMemo(() => buildRows(seed), [seed]);
  const tooltipRows = useWaterfallTooltipRows();
  const fx = useChartEffect();

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <WaterfallChart
          aria-label="Revenue bridge from 2025 to 2026"
          aspectRatio="16 / 9"
          data={data}
          dither={fx.effect === "dither" ? { cell: 2, gap: 1 } : undefined}
          key={fx.key}
          onRetry={() => setStatus("ready")}
          pattern={fx.effect === "pattern" ? "diagonal-up" : undefined}
          status={status}
          summary="Revenue grows from 2025 to 2026: new customers and expansion add more than churn and downgrades take away."
          valueFormat={{
            compact: true,
            currency: "USD",
            maximumFractionDigits: 1,
            style: "currency",
          }}
        >
          <ChartGrid />
          <BarXAxis />
          <BarYAxis />
          <ChartTooltip rows={tooltipRows} />
          {fx.effect === "shader" ? (
            <ShaderReveal blend="normal" effect={fx.shader} />
          ) : null}
        </WaterfallChart>
      </div>
      <DemoOptionsPanel>
        <ChartEffectOptions state={fx} />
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

export default WaterfallChartDemo;
