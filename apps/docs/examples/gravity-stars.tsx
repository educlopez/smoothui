"use client";
import GravityStars from "@repo/smoothui/components/gravity-stars";
import { useState } from "react";
import {
  DemoOptionButton,
  DemoOptionRange,
  DemoOptionsPanel,
} from "./demo-options";

export const fullCanvas = true;
export default function GravityStarsDemo() {
  const [connect, setConnect] = useState(false);
  const [count, setCount] = useState(380);
  const [gravity, setGravity] = useState(1.4);
  const [paused, setPaused] = useState(false);
  return (
    <div className="relative w-full">
      <GravityStars
        className="in-[#poster-root]:mx-auto in-[#poster-root]:aspect-[4/3] h-dvh in-[#poster-root]:h-auto w-full in-[#poster-root]:max-w-2xl rounded-none bg-smooth-1000 dark:bg-smooth-50"
        nebula
        color="var(--color-on-brand)"
        connect={connect}
        count={count}
        gravity={gravity}
        starSize={1.25}
        connectDistance={58}
        twinkle={0.84}
        paused={paused}
      />
      <DemoOptionsPanel>
        <DemoOptionRange
          label="Stars"
          value={count}
          min={80}
          max={600}
          step={10}
          onChange={(event) => setCount(event.currentTarget.valueAsNumber)}
        />
        <DemoOptionRange
          label="Gravity"
          value={gravity}
          min={0}
          max={3}
          step={0.1}
          onChange={(event) => setGravity(event.currentTarget.valueAsNumber)}
        />
        <DemoOptionButton onClick={() => setConnect(!connect)}>
          {connect ? "Hide links" : "Show links"}
        </DemoOptionButton>
        <DemoOptionButton onClick={() => setPaused(!paused)}>
          {paused ? "Resume" : "Pause"}
        </DemoOptionButton>
      </DemoOptionsPanel>
    </div>
  );
}
