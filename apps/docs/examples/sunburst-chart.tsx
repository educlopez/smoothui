"use client";

import {
  type ChartStatus,
  PatternPreset,
  type PatternPresetName,
  paletteColor,
  useChartId,
} from "@repo/smoothui/components/chart";
import { ShaderReveal } from "@repo/smoothui/components/chart-shader-reveal";
import SunburstChart, {
  buildArcs,
  SunburstBreadcrumb,
  SunburstCenter,
  SunburstHint,
  SunburstLabels,
  type SunburstNode,
  SunburstSegment,
} from "@repo/smoothui/components/sunburst-chart";
import { useState } from "react";
import { DemoOptionSelect, DemoOptionsPanel } from "./demo-options";
import { ChartEffectOptions, useChartEffect } from "./shared/chart-effects";

/** Annual revenue in dollars, by line, product and service. */
const REVENUE: SunburstNode = {
  children: [
    {
      children: [
        { name: "Enterprise", value: 198_000 },
        { name: "Pro", value: 145_000 },
        { name: "Starter", value: 62_000 },
      ],
      name: "Product",
    },
    {
      children: [
        {
          children: [
            { name: "Onboarding", value: 70_000 },
            { name: "Audits", value: 90_000 },
          ],
          name: "Consulting",
        },
        { name: "Support", value: 90_000 },
      ],
      name: "Services",
    },
    {
      children: [
        { name: "Resellers", value: 74_000 },
        { name: "Marketplace", value: 38_000 },
      ],
      name: "Partners",
    },
  ],
  name: "Revenue",
};

const { arcs: ARCS } = buildArcs(REVENUE);
const BRANCH_ROLES = (REVENUE.children ?? []).map((_, index) =>
  paletteColor(index),
);
const BRANCH_PATTERNS: PatternPresetName[] = [
  "diagonal-up",
  "dots",
  "horizontal-dense",
];

const STATUS_OPTIONS = [
  { label: "Ready", value: "ready" },
  { label: "Loading", value: "loading" },
  { label: "Empty", value: "empty" },
  { label: "Error", value: "error" },
] as const;

export const SunburstChartDemo = () => {
  const [status, setStatus] = useState<ChartStatus>("ready");
  const fx = useChartEffect();
  const id = useChartId("sunburst-demo");
  const segmentFill = (branch: number) =>
    fx.effect === "pattern" ? `url(#${id}-pattern-${branch})` : undefined;

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,28rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <SunburstChart
          aria-label="Annual revenue by line"
          data={REVENUE}
          key={fx.key}
          onRetry={() => setStatus("ready")}
          status={status}
          summary="Product brings the most revenue, led by Enterprise; Services and Partners follow."
          valueFormat={{
            compact: true,
            currency: "USD",
            style: "currency",
          }}
        >
          <SunburstBreadcrumb />
          {fx.effect === "pattern"
            ? BRANCH_ROLES.map((role, index) => (
                <PatternPreset
                  color={role}
                  id={`${id}-pattern-${index}`}
                  key={role}
                  preset={BRANCH_PATTERNS[index % BRANCH_PATTERNS.length]}
                />
              ))
            : null}
          {ARCS.map((arc) => (
            <SunburstSegment
              dither={fx.effect === "dither"}
              fill={segmentFill(arc.branchIndex)}
              index={arc.arcIndex}
              key={arc.id}
            />
          ))}
          {fx.effect === "shader" ? (
            <ShaderReveal blend="normal" effect={fx.shader} />
          ) : null}
          <SunburstLabels
            plate={fx.effect === "dither" || fx.effect === "pattern"}
          />
          <SunburstCenter />
          <SunburstHint />
        </SunburstChart>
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

export default SunburstChartDemo;
