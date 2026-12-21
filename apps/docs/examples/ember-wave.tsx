"use client";

import EmberWave from "@repo/smoothui/components/ember-wave";
import { useState } from "react";
import {
  DemoOptionButton,
  DemoOptionRange,
  DemoOptionsPanel,
} from "./demo-options";

export const fullCanvas = true;

export default function EmberWaveDemo() {
  const [density, setDensity] = useState(1);
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState(1);
  return (
    <div className="relative w-full">
      <EmberWave
        className="in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl"
        density={density}
        paused={paused}
        speed={speed}
      />
      <DemoOptionsPanel>
        <DemoOptionRange
          label="Density"
          min={0}
          max={2}
          step={0.05}
          value={density}
          onChange={(event) => setDensity(event.currentTarget.valueAsNumber)}
        />
        <DemoOptionRange
          label="Speed"
          min={0.1}
          max={3}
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
