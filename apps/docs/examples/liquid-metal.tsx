"use client";
import LiquidMetal, {
  type LiquidMetalVariant,
} from "@repo/smoothui/components/liquid-metal";
import { useState } from "react";
import {
  DemoOptionButton,
  DemoOptionRange,
  DemoOptionSelect,
  DemoOptionsPanel,
} from "./demo-options";

const finishes = ["chrome", "gold", "mercury", "oil"] as const;
export const fullCanvas = true;
export default function LiquidMetalDemo() {
  const [variant, setVariant] = useState<LiquidMetalVariant>("chrome");
  const [distortion, setDistortion] = useState(1.05);
  const [paused, setPaused] = useState(false);
  return (
    <div className="relative w-full">
      <LiquidMetal
        className="in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl rounded-none"
        variant={variant}
        distortion={distortion}
        paused={paused}
      />
      <DemoOptionsPanel>
        <DemoOptionSelect
          label="Finish"
          value={variant}
          options={finishes.map((value) => ({ label: value, value }))}
          onValueChange={(selectedValue) =>
            setVariant(
              finishes.find((name) => name === selectedValue) ?? "chrome",
            )
          }
        />
        <DemoOptionRange
          label="Distortion"
          min={0}
          max={2}
          step={0.05}
          value={distortion}
          onChange={(event) => setDistortion(event.currentTarget.valueAsNumber)}
        />
        <DemoOptionButton onClick={() => setPaused(!paused)}>
          {paused ? "Resume" : "Pause"}
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
