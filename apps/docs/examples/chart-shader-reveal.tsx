"use client";

import AreaChart, { Area } from "@repo/smoothui/components/area-chart";
import {
  ChartGrid,
  ChartTooltip,
  ChartXAxis,
  ChartYAxis,
} from "@repo/smoothui/components/chart";
import ChartShaderReveal, {
  SHADER_REVEAL_EFFECTS,
  type ShaderRevealEffect,
} from "@repo/smoothui/components/chart-shader-reveal";
import { useState } from "react";
import {
  DemoOptionButton,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";

interface DownloadRow {
  date: Date;
  downloads: number;
}

const WEEKS = 20;
const EFFECT_OPTIONS = SHADER_REVEAL_EFFECTS.map((effect) => ({
  label: effect.charAt(0).toUpperCase() + effect.slice(1),
  value: effect,
}));
const BLEND_OPTIONS = [
  { label: "Normal", value: "normal" },
  { label: "Add light", value: "plus-lighter" },
  { label: "Screen", value: "screen" },
] as const;

const MODE_OPTIONS = [
  { label: "Auto", value: "auto" },
  { label: "Overlay", value: "overlay" },
  { label: "Capture", value: "capture" },
] as const;

type Blend = (typeof BLEND_OPTIONS)[number]["value"];
type Mode = (typeof MODE_OPTIONS)[number]["value"];

/** Weekly package downloads after a launch: a fast climb that settles into steady growth. */
const rows: DownloadRow[] = Array.from({ length: WEEKS }, (_, week) => ({
  date: new Date(2026, 6, 6 + week * 7),
  downloads: Math.round(
    2400 + 21_000 * (1 - Math.exp(-week / 5)) + Math.sin(week * 1.1) * 900,
  ),
}));

export const ChartShaderRevealDemo = () => {
  const [effect, setEffect] = useState<ShaderRevealEffect>("aurora");
  const [blend, setBlend] = useState<Blend>("normal");
  const [mode, setMode] = useState<Mode>("auto");
  const [replay, setReplay] = useState(0);

  return (
    <div className="relative grid min-h-[var(--demo-stage-height,26rem)] w-full place-items-center px-4 py-10">
      <div className="w-full max-w-2xl">
        <AreaChart
          aria-label="Weekly downloads since launch"
          aspectRatio="16 / 9"
          data={rows}
          key={`${effect}-${mode}-${replay}`}
          summary="Downloads climb fast in the first five weeks after launch, then keep growing slowly to about 23,000 a week."
          valueFormat={{ maximumFractionDigits: 0 }}
        >
          <ChartGrid />
          <Area dataKey="downloads" fadeBottom={70} name="Downloads" />
          <ChartShaderReveal blend={blend} effect={effect} mode={mode} />
          <ChartXAxis />
          <ChartYAxis />
          <ChartTooltip />
        </AreaChart>
      </div>
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Effect"
          onValueChange={(value) => setEffect(value as ShaderRevealEffect)}
          options={EFFECT_OPTIONS}
          value={effect}
        />
        <DemoOptionSelect
          label="Blend"
          onValueChange={(value) => setBlend(value as Blend)}
          options={BLEND_OPTIONS}
          value={blend}
        />
        <DemoOptionSelect
          label="Mode"
          onValueChange={(value) => setMode(value as Mode)}
          options={MODE_OPTIONS}
          value={mode}
        />
        <DemoOptionButton onClick={() => setReplay((value) => value + 1)}>
          Replay reveal
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
};

export default ChartShaderRevealDemo;
