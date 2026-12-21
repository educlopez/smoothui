"use client";

import {
  type ChartStatus,
  PatternPreset,
  useChartId,
} from "@repo/smoothui/components/chart";
import { ShaderReveal } from "@repo/smoothui/components/chart-shader-reveal";
import Gauge, { type GaugeZone } from "@repo/smoothui/components/gauge";
import { useState } from "react";
import {
  DemoOptionRange,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";
import { ChartEffectOptions, useChartEffect } from "./shared/chart-effects";

/** Server load bands: comfortable, busy, critical. */
const LOAD_ZONES: GaugeZone[] = [
  { color: "positive", from: 0, to: 60 },
  { color: "chart-3", from: 60, to: 85 },
  { color: "negative", from: 85, to: 100 },
];

/** Lit notches, the solid value arc and the needle: what the shader reveal lights on a gauge. */
const GAUGE_MARKS =
  '[data-mark="notch"][data-lit="true"], [data-mark="solid-fill"], [data-mark="needle"], [data-mark="zone"]';

const STYLE_OPTIONS = [
  { label: "Notches", value: "notches" },
  { label: "Solid with zones", value: "zones" },
  { label: "Needle and ruler", value: "needle" },
] as const;
type GaugeStyle = (typeof STYLE_OPTIONS)[number]["value"];

const STATUS_OPTIONS = [
  { label: "Ready", value: "ready" },
  { label: "Loading", value: "loading" },
  { label: "Empty", value: "empty" },
  { label: "Error", value: "error" },
] as const;

export const GaugeDemo = () => {
  const [value, setValue] = useState(72);
  const [style, setStyle] = useState<GaugeStyle>("notches");
  const [status, setStatus] = useState<ChartStatus>("ready");
  const fx = useChartEffect();
  const id = useChartId("gauge-demo");
  const fill = fx.effect === "pattern" ? `url(#${id}-pattern)` : undefined;
  const dither = fx.effect === "dither";
  const effects = (
    <>
      {fx.effect === "pattern" ? (
        <PatternPreset id={`${id}-pattern`} preset="diagonal-up-dense" />
      ) : null}
      {fx.effect === "shader" ? (
        <ShaderReveal blend="normal" effect={fx.shader} marks={GAUGE_MARKS} />
      ) : null}
    </>
  );

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-xs">
        {style === "notches" ? (
          <Gauge
            aria-label={`Cluster load, ${value}%`}
            centerValue={value}
            defaultLabel="Cluster load"
            dither={dither}
            fill={fill}
            inactiveFillOpacity={0.4}
            key={fx.key}
            onRetry={() => setStatus("ready")}
            status={status}
            suffix="%"
            value={value}
          >
            {effects}
          </Gauge>
        ) : null}
        {style === "zones" ? (
          <Gauge
            arcStyle="solid"
            aria-label={`Cluster load, ${value}%`}
            centerValue={value}
            defaultLabel="Cluster load"
            dither={dither}
            fill={fill}
            key={fx.key}
            onRetry={() => setStatus("ready")}
            status={status}
            suffix="%"
            value={value}
            zoneDisplay="both"
            zones={LOAD_ZONES}
          >
            {effects}
          </Gauge>
        ) : null}
        {style === "needle" ? (
          <Gauge
            arcStyle="solid"
            aria-label={`Cluster load, ${value}%`}
            dither={dither}
            fill={fill}
            key={fx.key}
            needle={{ length: 0.3, tip: "edge", variant: "triangle", width: 8 }}
            onRetry={() => setStatus("ready")}
            ruler={{
              labels: "ends",
              majorEvery: 5,
              position: "outside",
              ticks: 20,
            }}
            status={status}
            value={value}
            zones={LOAD_ZONES}
          >
            {effects}
          </Gauge>
        ) : null}
      </div>
      <DemoOptionsPanel>
        <ChartEffectOptions state={fx} />
        <DemoOptionRange
          label="Value"
          max={100}
          min={0}
          onChange={(event) => setValue(Number(event.target.value))}
          unit="%"
          value={value}
        />
        <DemoOptionSelect
          label="Style"
          onValueChange={(next) => setStyle(next as GaugeStyle)}
          options={STYLE_OPTIONS}
          value={style}
        />
        <DemoOptionSelect
          label="State"
          onValueChange={(next) => setStatus(next as ChartStatus)}
          options={STATUS_OPTIONS}
          value={status}
        />
      </DemoOptionsPanel>
    </div>
  );
};

export default GaugeDemo;
