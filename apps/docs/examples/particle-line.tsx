"use client";

import {
  ChartGrid,
  ChartTooltip,
  ChartXAxis,
  ChartYAxis,
} from "@repo/smoothui/components/chart";
import LineChart from "@repo/smoothui/components/line-chart";
import ParticleLine, {
  type ParticleLineEffect,
  type ParticleLineTransitionMode,
} from "@repo/smoothui/components/particle-line";
import { useMemo, useState } from "react";
import {
  DemoOptionButton,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";

interface ArrRow {
  arr: number;
  month: Date;
}

const MONTHS = 12;
const EFFECT_OPTIONS = [
  { label: "Assemble", value: "assemble" },
  { label: "Comet", value: "comet" },
  { label: "Stardust", value: "stardust" },
] as const;
const TRANSITION_OPTIONS = [
  { label: "Shatter", value: "shatter" },
  { label: "Dissolve", value: "dissolve" },
  { label: "Flow", value: "flow" },
  { label: "Vortex", value: "vortex" },
] as const;

/** Annual recurring revenue climbing through the year; the seed reshapes the curve. */
const buildRows = (seed: number): ArrRow[] =>
  Array.from({ length: MONTHS }, (_, month) => {
    const growth = 1.2 + month * (0.21 + (seed % 3) * 0.03);
    const wobble = Math.sin((month + 1) * 1.3 + seed * 2.1) * 0.12;
    return {
      arr: Math.round((growth + wobble) * 1_000_000),
      month: new Date(2026, month, 1),
    };
  });

export const ParticleLineDemo = () => {
  const [seed, setSeed] = useState(0);
  const [replay, setReplay] = useState(0);
  const [effect, setEffect] = useState<ParticleLineEffect>("assemble");
  const [mode, setMode] = useState<ParticleLineTransitionMode>("shatter");
  const data = useMemo(() => buildRows(seed), [seed]);

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <LineChart
          aria-label="Annual recurring revenue, 2026"
          aspectRatio="16 / 9"
          data={data}
          key={`${effect}-${replay}`}
          summary="Annual recurring revenue grows from about 1.2 million dollars in January to over 3.5 million in December."
          valueFormat={{
            compact: true,
            currency: "USD",
            maximumFractionDigits: 1,
            style: "currency",
          }}
          xFormat={{ month: "short" }}
        >
          <ChartGrid />
          <ParticleLine
            colors={["chart-1", "chart-2"]}
            dataKey="arr"
            effect={effect}
            name="ARR"
            transition={{ mode }}
          />
          <ChartXAxis />
          <ChartYAxis />
          <ChartTooltip />
        </LineChart>
      </div>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Reveal"
          onValueChange={(value) => setEffect(value as ParticleLineEffect)}
          options={EFFECT_OPTIONS}
          value={effect}
        />
        <DemoOptionSelect
          label="Transition"
          onValueChange={(value) =>
            setMode(value as ParticleLineTransitionMode)
          }
          options={TRANSITION_OPTIONS}
          value={mode}
        />
        <DemoOptionButton onClick={() => setSeed((value) => value + 1)}>
          New data
        </DemoOptionButton>
        <DemoOptionButton onClick={() => setReplay((value) => value + 1)}>
          Replay reveal
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
};

export default ParticleLineDemo;
