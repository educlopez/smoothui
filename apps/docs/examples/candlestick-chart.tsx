"use client";

import CandlestickChart, {
  Candlestick,
  useCandlestickTooltipRows,
} from "@repo/smoothui/components/candlestick-chart";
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
import { ShaderReveal } from "@repo/smoothui/components/chart-shader-reveal";
import { useMemo, useState } from "react";
import {
  DemoOptionButton,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";
import { ChartEffectOptions, useChartEffect } from "./shared/chart-effects";

interface CandleRow {
  close: number;
  date: Date;
  high: number;
  low: number;
  open: number;
}

const RANGE_OPTIONS = [
  { label: "1 month", value: "22" },
  { label: "2 months", value: "44" },
] as const;

const STATUS_OPTIONS = [
  { label: "Ready", value: "ready" },
  { label: "Loading", value: "loading" },
  { label: "Empty", value: "empty" },
  { label: "Error", value: "error" },
] as const;

/** A deterministic value in [-1, 1] for a trading day. */
const noise = (day: number, salt: number) =>
  Math.sin(day * 12.9898 + salt * 78.233) * Math.cos(day * 0.37 + salt);

/** Trading days only, so the axis has no weekend gaps. */
const tradingDays = (count: number): Date[] => {
  const days: Date[] = [];
  const cursor = new Date(2026, 8, 1);
  while (days.length < count) {
    const weekday = cursor.getDay();
    if (weekday !== 0 && weekday !== 6) {
      days.push(new Date(cursor));
    }
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
};

const buildRows = (count: number, seed: number): CandleRow[] => {
  let price = 184;
  return tradingDays(count).map((date, day) => {
    const open = price;
    const drift = 0.35 + noise(day, seed) * 3.2;
    const close = Math.max(120, open + drift);
    const high = Math.max(open, close) + Math.abs(noise(day, seed + 3)) * 2.4;
    const low = Math.min(open, close) - Math.abs(noise(day, seed + 5)) * 2.4;
    price = close;
    const round = (value: number) => Math.round(value * 100) / 100;
    return {
      close: round(close),
      date,
      high: round(high),
      low: round(low),
      open: round(open),
    };
  });
};

export const CandlestickChartDemo = () => {
  const [range, setRange] = useState("22");
  const [seed, setSeed] = useState(0);
  const [status, setStatus] = useState<ChartStatus>("ready");
  const data = useMemo(() => buildRows(Number(range), seed), [range, seed]);
  const tooltipRows = useCandlestickTooltipRows();
  const fx = useChartEffect();
  const id = useChartId("candles-demo");
  const bodyFill = (direction: "up" | "down") => {
    if (fx.effect === "dither") {
      return `url(#${id}-dither-${direction === "up" ? 0 : 1})`;
    }
    return fx.effect === "pattern" ? `url(#${id}-${direction})` : undefined;
  };

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <CandlestickChart
          aria-label="Daily share price, September 2026"
          aspectRatio="16 / 9"
          data={data}
          key={fx.key}
          onRetry={() => setStatus("ready")}
          status={status}
          summary="The share price trends upward over the period, with a few sharp down days along the way."
          valueFormat={{
            currency: "USD",
            maximumFractionDigits: 2,
            minimumFractionDigits: 2,
            style: "currency",
          }}
          xFormat={{ day: "numeric", month: "short" }}
        >
          <ChartGrid />
          {fx.effect === "dither" ? (
            <ChartDitherPattern
              cell={2}
              colors={["positive", "negative"]}
              from={0.55}
              id={`${id}-dither`}
              kind="flat"
            />
          ) : null}
          {fx.effect === "pattern" ? (
            <>
              <PatternPreset
                color="positive"
                id={`${id}-up`}
                preset="diagonal-up-dense"
              />
              <PatternPreset
                color="negative"
                id={`${id}-down`}
                preset="diagonal-down-dense"
              />
            </>
          ) : null}
          <Candlestick
            bodyFillNegative={bodyFill("down")}
            bodyFillPositive={bodyFill("up")}
          />
          {fx.effect === "shader" ? (
            <ShaderReveal blend="normal" effect={fx.shader} />
          ) : null}
          <ChartXAxis />
          <ChartYAxis />
          <ChartTooltip rows={tooltipRows} />
        </CandlestickChart>
      </div>
      <DemoOptionsPanel>
        <ChartEffectOptions state={fx} />
        <DemoOptionSelect
          label="Range"
          onValueChange={setRange}
          options={RANGE_OPTIONS}
          value={range}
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

export default CandlestickChartDemo;
