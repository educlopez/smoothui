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
import ScatterChart, { Scatter } from "@repo/smoothui/components/scatter-chart";
import { useMemo, useState } from "react";
import {
  DemoOptionButton,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";
import { ChartEffectOptions, useChartEffect } from "./shared/chart-effects";

type Dimming = "opacity" | "blur";

interface DealRow {
  /** Days from first call to signature. */
  cycle: number;
  enterprise: number | null;
  midMarket: number | null;
}

const DEALS = 28;

const DIMMING_OPTIONS = [
  { label: "Fade", value: "opacity" },
  { label: "Blur", value: "blur" },
] as const;

const STATUS_OPTIONS = [
  { label: "Ready", value: "ready" },
  { label: "Loading", value: "loading" },
  { label: "Empty", value: "empty" },
  { label: "Error", value: "error" },
] as const;

/** A deterministic value in [0, 1) for a deal, so every render draws the same points. */
const unit = (deal: number, salt: number) => {
  const x = Math.sin(deal * 91.17 + salt * 13.31) * 10_000;
  return x - Math.floor(x);
};

/** Bigger deals take longer to close; enterprise deals are bigger and slower. */
const buildRows = (seed: number): DealRow[] =>
  Array.from({ length: DEALS }, (_, deal) => {
    const enterprise = deal % 3 === 0;
    const cycle = Math.round(
      (enterprise ? 60 : 18) + unit(deal, seed) * (enterprise ? 90 : 50),
    );
    const size = Math.round(
      (enterprise ? 38_000 : 6000) +
        cycle * (enterprise ? 520 : 240) * (0.7 + unit(deal, seed + 7) * 0.6),
    );
    return {
      cycle,
      enterprise: enterprise ? size : null,
      midMarket: enterprise ? null : size,
    };
  }).sort((a, b) => a.cycle - b.cycle);

export const ScatterChartDemo = () => {
  const [dimming, setDimming] = useState<Dimming>("opacity");
  const [seed, setSeed] = useState(0);
  const [status, setStatus] = useState<ChartStatus>("ready");
  const data = useMemo(() => buildRows(seed), [seed]);
  const fx = useChartEffect();
  const id = useChartId("scatter-demo");
  const textured = fx.effect === "dither" || fx.effect === "pattern";
  const pointFill = (index: number) => {
    if (fx.effect === "dither") {
      return `url(#${id}-dither-${index})`;
    }
    return fx.effect === "pattern" ? `url(#${id}-pattern-${index})` : undefined;
  };

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <ScatterChart
          aria-label="Deal size against sales cycle length"
          aspectRatio="16 / 9"
          data={data}
          formatX={(value) => `${value} d`}
          key={fx.key}
          onRetry={() => setStatus("ready")}
          status={status}
          summary="Deal size grows with the length of the sales cycle. Enterprise deals are larger and take two to five months; mid-market deals close within two months."
          valueFormat={{
            compact: true,
            currency: "USD",
            maximumFractionDigits: 0,
            style: "currency",
          }}
          xDataKey="cycle"
        >
          <ChartGrid />
          {fx.effect === "dither" ? (
            <ChartDitherPattern
              cell={2}
              colors={["chart-1", "chart-2"]}
              from={0.55}
              id={`${id}-dither`}
              kind="flat"
            />
          ) : null}
          {fx.effect === "pattern" ? (
            <>
              <PatternPreset
                color="chart-1"
                id={`${id}-pattern-0`}
                preset="diagonal-up-dense"
              />
              <PatternPreset
                color="chart-2"
                id={`${id}-pattern-1`}
                preset="checkerboard-xs"
              />
            </>
          ) : null}
          <Scatter
            dataKey="midMarket"
            fill={pointFill(0)}
            inactiveMode={dimming}
            name="Mid-market"
            radius={textured ? 8 : undefined}
            strokeWidth={textured ? 1 : undefined}
          />
          <Scatter
            dataKey="enterprise"
            fill={pointFill(1)}
            inactiveMode={dimming}
            name="Enterprise"
            radius={textured ? 10 : 6}
            strokeWidth={textured ? 1 : undefined}
          />
          {fx.effect === "shader" ? (
            <ChartShaderReveal blend="normal" effect={fx.shader} />
          ) : null}
          <ChartXAxis />
          <ChartYAxis />
          <ChartTooltip />
          <ChartLegend />
        </ScatterChart>
      </div>
      <DemoOptionsPanel>
        <ChartEffectOptions state={fx} />
        <DemoOptionSelect
          label="Others"
          onValueChange={(value) => setDimming(value as Dimming)}
          options={DIMMING_OPTIONS}
          value={dimming}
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

export default ScatterChartDemo;
