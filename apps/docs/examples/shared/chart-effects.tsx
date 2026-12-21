"use client";

import {
  SHADER_REVEAL_EFFECTS,
  type ShaderRevealEffect,
} from "@repo/smoothui/components/chart-shader-reveal";
import { useState } from "react";
import { DemoOptionSelect } from "../demo-options";

/** The effects every chart demo can switch on: bklit's general chart utilities. */
export const CHART_EFFECT_OPTIONS = [
  { label: "None", value: "none" },
  { label: "Dither", value: "dither" },
  { label: "Pattern", value: "pattern" },
  { label: "Shader reveal", value: "shader" },
] as const;

export type ChartEffect = (typeof CHART_EFFECT_OPTIONS)[number]["value"];

const SHADER_OPTIONS = SHADER_REVEAL_EFFECTS.map((effect) => ({
  label: effect.charAt(0).toUpperCase() + effect.slice(1),
  value: effect,
}));

export interface ChartEffectState {
  effect: ChartEffect;
  /** Remount key for the chart root, so a new effect replays the reveal. */
  key: string;
  setEffect: (effect: ChartEffect) => void;
  setShader: (shader: ShaderRevealEffect) => void;
  shader: ShaderRevealEffect;
}

/** State of the Effect and Shader selects. Defaults to no effect, so posters stay as they are. */
export function useChartEffect(): ChartEffectState {
  const [effect, setEffect] = useState<ChartEffect>("none");
  const [shader, setShader] = useState<ShaderRevealEffect>("aurora");
  return {
    effect,
    key: effect === "shader" ? `shader-${shader}` : effect,
    setEffect,
    setShader,
    shader,
  };
}

/** The Effect select, plus the Shader select while the shader reveal is on. Put it in `DemoOptionsPanel`. */
export function ChartEffectOptions({ state }: { state: ChartEffectState }) {
  return (
    <>
      <DemoOptionSelect
        label="Effect"
        onValueChange={(value) => state.setEffect(value as ChartEffect)}
        options={CHART_EFFECT_OPTIONS}
        value={state.effect}
      />
      {state.effect === "shader" ? (
        <DemoOptionSelect
          label="Shader"
          onValueChange={(value) =>
            state.setShader(value as ShaderRevealEffect)
          }
          options={SHADER_OPTIONS}
          value={state.shader}
        />
      ) : null}
    </>
  );
}
