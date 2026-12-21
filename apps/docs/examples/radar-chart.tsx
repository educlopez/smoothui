"use client";

import {
  type ChartStatus,
  PatternPreset,
  useChartId,
} from "@repo/smoothui/components/chart";
import { ShaderReveal } from "@repo/smoothui/components/chart-shader-reveal";
import RadarChart, {
  RadarArea,
  RadarAxis,
  RadarGrid,
  RadarLabels,
} from "@repo/smoothui/components/radar-chart";
import { useState } from "react";
import { DemoOptionSelect, DemoOptionsPanel } from "./demo-options";
import { ChartEffectOptions, useChartEffect } from "./shared/chart-effects";

const METRICS = [
  { key: "quality", label: "Quality" },
  { key: "delivery", label: "On-time delivery" },
  { key: "cost", label: "Cost" },
  { key: "service", label: "Service" },
  { key: "compliance", label: "Compliance" },
  { key: "risk", label: "Low risk" },
];

const SUPPLIERS = [
  {
    label: "Northwind",
    values: {
      compliance: 92,
      cost: 64,
      delivery: 72,
      quality: 88,
      risk: 70,
      service: 81,
    },
  },
  {
    label: "Contoso",
    values: {
      compliance: 74,
      cost: 85,
      delivery: 90,
      quality: 70,
      risk: 58,
      service: 62,
    },
  },
];

const GRID_OPTIONS = [
  { label: "Circles", value: "circle" },
  { label: "Polygons", value: "polygon" },
] as const;
type GridShape = (typeof GRID_OPTIONS)[number]["value"];

const STATUS_OPTIONS = [
  { label: "Ready", value: "ready" },
  { label: "Loading", value: "loading" },
  { label: "Empty", value: "empty" },
  { label: "Error", value: "error" },
] as const;

export const RadarChartDemo = () => {
  const [shape, setShape] = useState<GridShape>("polygon");
  const [status, setStatus] = useState<ChartStatus>("ready");
  const fx = useChartEffect();
  const id = useChartId("radar-demo");
  const areaFill = (index: number) =>
    fx.effect === "pattern" ? `url(#${id}-pattern-${index})` : undefined;
  const dither = fx.effect === "dither";

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <RadarChart
          aria-label="Supplier scorecard, Northwind against Contoso"
          data={SUPPLIERS}
          key={fx.key}
          levels={4}
          metrics={METRICS}
          onRetry={() => setStatus("ready")}
          status={status}
          summary="Northwind leads on quality and compliance; Contoso leads on delivery and cost."
        >
          <RadarGrid shape={shape} showLabels={false} />
          <RadarAxis />
          <RadarLabels />
          {fx.effect === "pattern" ? (
            <>
              <PatternPreset
                color="chart-1"
                id={`${id}-pattern-0`}
                opacity={0.7}
                preset="diagonal-up"
              />
              <PatternPreset
                color="comparison"
                id={`${id}-pattern-1`}
                opacity={0.7}
                preset="dots"
              />
            </>
          ) : null}
          <RadarArea
            color="comparison"
            dither={dither}
            fill={areaFill(1)}
            index={1}
            showPoints={false}
          />
          <RadarArea dither={dither} fill={areaFill(0)} index={0} />
          {fx.effect === "shader" ? (
            <ShaderReveal blend="normal" effect={fx.shader} />
          ) : null}
        </RadarChart>
      </div>
      <DemoOptionsPanel>
        <ChartEffectOptions state={fx} />
        <DemoOptionSelect
          label="Grid"
          onValueChange={(value) => setShape(value as GridShape)}
          options={GRID_OPTIONS}
          value={shape}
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

export default RadarChartDemo;
