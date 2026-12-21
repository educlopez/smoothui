"use client";

import {
  ChartGrid,
  type ChartStatus,
  ChartTooltip,
  ChartXAxis,
  ChartYAxis,
  PatternPreset,
  useChartId,
} from "@repo/smoothui/components/chart";
import { ChartDitherPattern } from "@repo/smoothui/components/chart-dither-pattern";
import ChartShaderReveal from "@repo/smoothui/components/chart-shader-reveal";
import LineChart from "@repo/smoothui/components/line-chart";
import ProfitLossLine, {
  ProfitLossLegend,
  ProfitLossLegendHoverProvider,
} from "@repo/smoothui/components/profit-loss-line";
import { useMemo, useState } from "react";
import {
  DemoOptionButton,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";
import { ChartEffectOptions, useChartEffect } from "./shared/chart-effects";

interface BalanceRow {
  balance: number;
  date: Date;
}

const WEEKS = 26;

const CURVE_OPTIONS = [
  { label: "Linear", value: "linear" },
  { label: "Smooth", value: "monotone" },
] as const;

const STATUS_OPTIONS = [
  { label: "Ready", value: "ready" },
  { label: "Loading", value: "loading" },
  { label: "Empty", value: "empty" },
  { label: "Error", value: "error" },
] as const;

/** Weekly net result of a store: a loss through the slow season, profit once sales pick up. */
const buildRows = (seed: number): BalanceRow[] =>
  Array.from({ length: WEEKS }, (_, week) => {
    const season = Math.sin((week - 6) / 4.2) * 9200;
    const wobble = Math.sin(week * 1.7 + seed * 2.9) * 2600;
    return {
      balance: Math.round(season + wobble + 800),
      date: new Date(2026, 0, 5 + week * 7),
    };
  });

export const ProfitLossLineDemo = () => {
  const [curve, setCurve] = useState<"linear" | "monotone">("linear");
  const [seed, setSeed] = useState(0);
  const [status, setStatus] = useState<ChartStatus>("ready");
  const data = useMemo(() => buildRows(seed), [seed]);
  const fx = useChartEffect();
  const id = useChartId("pnl-demo");
  const textured = fx.effect === "dither" || fx.effect === "pattern";

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <ProfitLossLegendHoverProvider>
          <LineChart
            aria-label="Weekly net result, first half of 2026"
            aspectRatio="16 / 9"
            data={data}
            key={fx.key}
            onRetry={() => setStatus("ready")}
            status={status}
            summary="The store runs at a loss through the slow season and turns a profit from spring onward."
            valueFormat={{
              compact: true,
              currency: "USD",
              maximumFractionDigits: 0,
              style: "currency",
            }}
            xFormat={{ day: "numeric", month: "short" }}
          >
            <ChartGrid />
            {fx.effect === "dither" ? (
              <>
                <ChartDitherPattern
                  color="positive"
                  direction="down"
                  from={0.85}
                  id={`${id}-profit`}
                  kind="linear"
                  to={0}
                />
                <ChartDitherPattern
                  color="negative"
                  direction="up"
                  from={0.85}
                  id={`${id}-loss`}
                  kind="linear"
                  to={0}
                />
              </>
            ) : null}
            {fx.effect === "pattern" ? (
              <>
                <PatternPreset
                  color="positive"
                  id={`${id}-profit`}
                  opacity={0.6}
                  preset="diagonal-up"
                />
                <PatternPreset
                  color="negative"
                  id={`${id}-loss`}
                  opacity={0.6}
                  preset="diagonal-down"
                />
              </>
            ) : null}
            <ProfitLossLine
              curve={curve}
              dataKey="balance"
              name="Net result"
              negativeFill={textured ? `url(#${id}-loss)` : undefined}
              positiveFill={textured ? `url(#${id}-profit)` : undefined}
            />
            {fx.effect === "shader" ? (
              <ChartShaderReveal blend="normal" effect={fx.shader} />
            ) : null}
            <ChartXAxis />
            <ChartYAxis />
            <ChartTooltip />
            <ProfitLossLegend />
          </LineChart>
        </ProfitLossLegendHoverProvider>
      </div>
      <DemoOptionsPanel>
        <ChartEffectOptions state={fx} />
        <DemoOptionSelect
          label="Curve"
          onValueChange={(value) => setCurve(value as "linear" | "monotone")}
          options={CURVE_OPTIONS}
          value={curve}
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

export default ProfitLossLineDemo;
