"use client";

import {
  type ChartStatus,
  PatternPreset,
  useChartId,
} from "@repo/smoothui/components/chart";
import { ChartDitherPattern } from "@repo/smoothui/components/chart-dither-pattern";
import { ShaderReveal } from "@repo/smoothui/components/chart-shader-reveal";
import GanttChart, {
  GanttAxis,
  GanttBars,
  GanttDeadline,
  GanttDependencies,
  GanttGrid,
  GanttHeader,
  GanttLabel,
  GanttLabelDescription,
  GanttLabels,
  GanttScaleToggle,
  GanttToday,
  GanttTooltip,
  GanttWeekends,
} from "@repo/smoothui/components/gantt-chart";
import { Check } from "lucide-react";
import { type ReactNode, useState } from "react";
import { DemoOptionSelect, DemoOptionsPanel } from "./demo-options";
import { ChartEffectOptions, useChartEffect } from "./shared/chart-effects";

/** The demo is pinned to one day, so the plan and its poster never drift. */
const TODAY = new Date(2026, 2, 16);

/** A local date `offset` days from the pinned today. */
const day = (offset: number) =>
  new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + offset);

interface Task {
  dependencies?: string[];
  end: Date;
  id: string;
  name: string;
  owner: string;
  progress?: number;
  start: Date;
}

const PLAN: Task[] = [
  {
    end: day(-1),
    id: "brief",
    name: "Project brief",
    owner: "Product",
    progress: 1,
    start: day(-6),
  },
  {
    dependencies: ["brief"],
    end: day(5),
    id: "research",
    name: "User research",
    owner: "Research",
    progress: 0.6,
    start: day(-2),
  },
  {
    dependencies: ["brief"],
    end: day(8),
    id: "api",
    name: "API contract",
    owner: "Engineering",
    progress: 0.3,
    start: day(3),
  },
  {
    dependencies: ["research"],
    end: day(10),
    id: "flows",
    name: "Flows and wireframes",
    owner: "Design",
    progress: 0.1,
    start: day(4),
  },
  {
    dependencies: ["flows", "api"],
    end: day(22),
    id: "build",
    name: "Build first release",
    owner: "Engineering",
    start: day(10),
  },
  {
    dependencies: ["build"],
    end: day(25),
    id: "qa",
    name: "Quality pass",
    owner: "Quality",
    start: day(20),
  },
];

/** Row height the chart uses by default: the dither ramp runs down one row. */
const ROW_HEIGHT = 44;

const STATUS_OPTIONS = [
  { label: "Ready", value: "ready" },
  { label: "Loading", value: "loading" },
  { label: "Empty", value: "empty" },
  { label: "Error", value: "error" },
] as const;

export const GanttChartDemo = () => {
  const [status, setStatus] = useState<ChartStatus>("ready");
  const fx = useChartEffect();
  const id = useChartId("gantt-demo");
  let barFill: string | undefined;
  let effectDefs: ReactNode;
  if (fx.effect === "dither") {
    barFill = `url(#${id}-dither)`;
    effectDefs = (
      <ChartDitherPattern
        cell={2}
        from={1}
        height={ROW_HEIGHT}
        id={`${id}-dither`}
        kind="linear"
        to={0.2}
      />
    );
  } else if (fx.effect === "pattern") {
    barFill = `url(#${id}-pattern)`;
    effectDefs = <PatternPreset id={`${id}-pattern`} preset="diagonal-up" />;
  }

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,30rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-4xl">
        <GanttChart
          aria-label="Release plan"
          data={PLAN}
          defaultScale="week"
          defs={effectDefs}
          key={fx.key}
          onRetry={() => setStatus("ready")}
          status={status}
          summary="Six tasks over four weeks, from the brief to the quality pass before the April 10 launch."
          today={TODAY}
        >
          <GanttHeader>
            <GanttScaleToggle />
          </GanttHeader>
          <GanttLabels<Task> title="Task" width={200}>
            {(row) => (
              <>
                <GanttLabel>{row.name}</GanttLabel>
                <GanttLabelDescription>{row.datum.owner}</GanttLabelDescription>
              </>
            )}
          </GanttLabels>
          <GanttAxis position="top" />
          <GanttToday />
          <GanttWeekends />
          <GanttGrid />
          <GanttDeadline date={day(25)} label="Launch" />
          <GanttDependencies />
          <GanttBars<Task>
            fill={barFill}
            segmentLabel={(_, row) =>
              row.progress === 1 ? (
                <Check aria-hidden="true" className="size-3.5" />
              ) : undefined
            }
            startLabel={false}
          />
          <GanttAxis position="bottom" />
          <GanttTooltip />
          {fx.effect === "shader" ? (
            <ShaderReveal blend="normal" effect={fx.shader} />
          ) : null}
        </GanttChart>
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

export default GanttChartDemo;
