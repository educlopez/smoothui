"use client";

import {
  type ChartStatus,
  PatternPreset,
  type PatternPresetName,
  useChartId,
} from "@repo/smoothui/components/chart";
import { ChartDitherPattern } from "@repo/smoothui/components/chart-dither-pattern";
import { ShaderReveal } from "@repo/smoothui/components/chart-shader-reveal";
import HeatmapChart, {
  buildHeatmapCalendar,
  HeatmapCells,
  HeatmapLegend,
  type HeatmapLevelStyles,
  HeatmapTooltip,
  HeatmapXAxis,
  HeatmapYAxis,
} from "@repo/smoothui/components/heatmap-chart";
import { useMemo, useState } from "react";
import { DemoOptionSelect, DemoOptionsPanel } from "./demo-options";
import { ChartEffectOptions, useChartEffect } from "./shared/chart-effects";

const DAYS = 52 * 7;
const YEAR_START = new Date(2026, 0, 4);

/** Deterministic deploys per day: quiet weekends, a busy spring and a slow August. */
const deploysOn = (index: number, seed: number) => {
  const date = new Date(
    YEAR_START.getFullYear(),
    YEAR_START.getMonth(),
    YEAR_START.getDate() + index,
  );
  const weekend = date.getDay() === 0 || date.getDay() === 6;
  const season = 1 + 0.6 * Math.sin(((date.getMonth() + 1) / 12) * Math.PI);
  const slow = date.getMonth() === 7 ? 0.3 : 1;
  const noise =
    Math.abs(Math.sin(index * 12.9898 + seed * 78.233) * 43_758.5453) % 1;
  const base = weekend ? noise * 1.4 : noise * 7 * season * slow;
  return { date, value: base < 0.6 ? 0 : Math.round(base) };
};

/** Activity levels besides the empty one (the chart default). */
const LEVELS = [1, 2, 3, 4] as const;
/** One preset per level, denser as activity grows. */
const LEVEL_PATTERNS: PatternPresetName[] = [
  "diagonal-up-sparse",
  "diagonal-up",
  "diagonal-up-dense",
  "checkerboard-xs",
];

const STATUS_OPTIONS = [
  { label: "Ready", value: "ready" },
  { label: "Loading", value: "loading" },
  { label: "Empty", value: "empty" },
  { label: "Error", value: "error" },
] as const;

const WEEK_START_OPTIONS = [
  { label: "Sunday", value: "0" },
  { label: "Monday", value: "1" },
] as const;

export const HeatmapChartDemo = () => {
  const [status, setStatus] = useState<ChartStatus>("ready");
  const [weekStart, setWeekStart] = useState<0 | 1>(1);
  const data = useMemo(
    () =>
      buildHeatmapCalendar(
        Array.from({ length: DAYS }, (_, i) => deploysOn(i, 3)),
        { weekStartDay: weekStart },
      ),
    [weekStart],
  );
  const fx = useChartEffect();
  const id = useChartId("heatmap-demo");
  let levelStyles: HeatmapLevelStyles | undefined;
  if (fx.effect === "dither" || fx.effect === "pattern") {
    const kind = fx.effect;
    levelStyles = [
      {},
      ...LEVELS.map((level) => ({ fill: `url(#${id}-${kind}-${level})` })),
    ];
  }

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-3xl">
        <HeatmapChart
          aria-label="Deploys per day, 2026"
          data={data}
          key={fx.key}
          levelStyles={levelStyles}
          onRetry={() => setStatus("ready")}
          status={status}
          summary="Deploys peak in spring and drop in August; weekends stay quiet."
          weekStartDay={weekStart}
        >
          <HeatmapXAxis />
          <HeatmapYAxis labelFormat="initial" />
          {fx.effect === "dither"
            ? LEVELS.map((level) => (
                <ChartDitherPattern
                  cell={2}
                  from={level / LEVELS.length}
                  id={`${id}-dither-${level}`}
                  key={level}
                  kind="flat"
                  matrix={4}
                />
              ))
            : null}
          {fx.effect === "pattern"
            ? LEVELS.map((level) => (
                <PatternPreset
                  id={`${id}-pattern-${level}`}
                  key={level}
                  preset={LEVEL_PATTERNS[level - 1]}
                />
              ))
            : null}
          <HeatmapCells />
          <HeatmapTooltip />
          <HeatmapLegend />
          {fx.effect === "shader" ? (
            <ShaderReveal blend="normal" effect={fx.shader} />
          ) : null}
        </HeatmapChart>
      </div>
      <DemoOptionsPanel>
        <ChartEffectOptions state={fx} />
        <DemoOptionSelect
          label="Week starts"
          onValueChange={(value) => setWeekStart(value === "1" ? 1 : 0)}
          options={WEEK_START_OPTIONS}
          value={String(weekStart)}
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

export default HeatmapChartDemo;
