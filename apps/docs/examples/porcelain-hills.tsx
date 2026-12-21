"use client";
import PorcelainHills from "@repo/smoothui/components/porcelain-hills";
import { useState } from "react";
import {
  DemoOptionButton,
  DemoOptionRange,
  DemoOptionsPanel,
} from "./demo-options";

export const fullCanvas = true;
export default function PorcelainHillsDemo() {
  const [amount, setAmount] = useState(0.68);
  const [paused, setPaused] = useState(false);
  const [grain, setGrain] = useState(0.3);
  const [speed, setSpeed] = useState(1);
  return (
    <div className="relative w-full">
      <PorcelainHills
        relief={amount}
        className="in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl"
        grain={grain}
        paused={paused}
        speed={speed}
      />
      <DemoOptionsPanel>
        <DemoOptionRange
          label="Relief"
          min={0.05}
          max={1}
          step={0.01}
          value={amount}
          onChange={(event) => setAmount(event.currentTarget.valueAsNumber)}
        />
        <DemoOptionRange
          label="Grain"
          min={0}
          max={1}
          step={0.01}
          value={grain}
          onChange={(event) => setGrain(event.currentTarget.valueAsNumber)}
        />
        <DemoOptionRange
          label="Speed"
          min={0.1}
          max={2}
          step={0.1}
          value={speed}
          onChange={(event) => setSpeed(event.currentTarget.valueAsNumber)}
        />
        <DemoOptionButton onClick={() => setPaused(!paused)}>
          {paused ? "Resume" : "Pause"}
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
