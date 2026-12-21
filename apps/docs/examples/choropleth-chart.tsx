"use client";

import {
  type ChartStatus,
  PatternPreset,
  type PatternPresetName,
  useChartId,
} from "@repo/smoothui/components/chart";
import { ChartDitherPattern } from "@repo/smoothui/components/chart-dither-pattern";
import { ShaderReveal } from "@repo/smoothui/components/chart-shader-reveal";
import ChoroplethChart, {
  ChoroplethFeature,
  type ChoroplethFeatureData,
  ChoroplethGraticule,
  ChoroplethMarker,
  ChoroplethTooltip,
} from "@repo/smoothui/components/choropleth-chart";
import { useState } from "react";
import { DemoOptionSelect, DemoOptionsPanel } from "./demo-options";
import { ChartEffectOptions, useChartEffect } from "./shared/chart-effects";
import { WORLD_COUNTRIES } from "./shared/world-countries";

/** Monthly active accounts per country (sample figures). */
const ACTIVE_ACCOUNTS: Record<string, number> = {
  Argentina: 6300,
  Australia: 7600,
  Brazil: 21_800,
  Canada: 9100,
  Egypt: 3900,
  France: 13_900,
  Germany: 17_200,
  India: 26_500,
  Indonesia: 8800,
  Japan: 14_300,
  Kenya: 2600,
  Mexico: 12_400,
  Nigeria: 4800,
  Poland: 5400,
  "South Africa": 5200,
  Spain: 15_600,
  Turkey: 7100,
  "United States of America": 48_200,
  Vietnam: 4100,
};

const accountsOf = (feature: ChoroplethFeatureData) =>
  ACTIVE_ACCOUNTS[String(feature.properties?.name ?? "")] ?? null;

const MAX_ACCOUNTS = Math.max(...Object.values(ACTIVE_ACCOUNTS));

/** Density of the dither at each value step: the busiest countries read as solid colour. */
const DITHER_LEVELS = [0.22, 0.4, 0.58, 0.78, 1];

/** Line presets from sparse to dense, one per value step. */
const PATTERN_LEVELS: PatternPresetName[] = [
  "diagonal-up-sparse",
  "diagonal-up",
  "diagonal-up-dense",
  "checkerboard-sm",
];

/** The value step of a country, on a square-root scale so the smaller markets still spread out. */
const levelOf = (feature: ChoroplethFeatureData, steps: number) => {
  const value = accountsOf(feature);
  if (value === null) {
    return null;
  }
  return Math.min(
    steps - 1,
    Math.floor(Math.sqrt(value / MAX_ACCOUNTS) * steps),
  );
};

const STATUS_OPTIONS = [
  { label: "Ready", value: "ready" },
  { label: "Loading", value: "loading" },
  { label: "Empty", value: "empty" },
  { label: "Error", value: "error" },
] as const;

export const ChoroplethChartDemo = () => {
  const [status, setStatus] = useState<ChartStatus>("ready");
  const fx = useChartEffect();
  const id = useChartId("choropleth-demo");
  const featureFill = (feature: ChoroplethFeatureData) => {
    if (fx.effect === "dither") {
      const level = levelOf(feature, DITHER_LEVELS.length);
      return level === null ? undefined : `url(#${id}-dither-${level})`;
    }
    const level = levelOf(feature, PATTERN_LEVELS.length);
    return level === null ? undefined : `url(#${id}-pattern-${level})`;
  };

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-3xl">
        <ChoroplethChart
          aria-label="Active accounts by country"
          clickToZoom
          data={WORLD_COUNTRIES}
          getFeatureValue={accountsOf}
          key={fx.key}
          onRetry={() => setStatus("ready")}
          status={status}
          summary="The United States, India and Brazil have the most active accounts."
        >
          {fx.effect === "dither"
            ? DITHER_LEVELS.map((density, level) => (
                <ChartDitherPattern
                  cell={2}
                  from={density}
                  id={`${id}-dither-${level}`}
                  key={density}
                  kind="flat"
                />
              ))
            : null}
          {fx.effect === "pattern"
            ? PATTERN_LEVELS.map((preset, level) => (
                <PatternPreset
                  id={`${id}-pattern-${level}`}
                  key={preset}
                  preset={preset}
                  strokeWidth={0.75}
                />
              ))
            : null}
          <ChoroplethGraticule />
          <ChoroplethFeature
            getFeatureFill={
              fx.effect === "dither" || fx.effect === "pattern"
                ? featureFill
                : undefined
            }
          />
          {fx.effect === "shader" ? (
            <ShaderReveal blend="normal" effect={fx.shader} />
          ) : null}
          <ChoroplethMarker
            coordinates={[-3.7, 40.4]}
            label="Madrid office"
            pulse="always"
          />
          <ChoroplethTooltip valueLabel="Active accounts" />
        </ChoroplethChart>
      </div>
      <DemoOptionsPanel>
        <ChartEffectOptions state={fx} />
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

export default ChoroplethChartDemo;
